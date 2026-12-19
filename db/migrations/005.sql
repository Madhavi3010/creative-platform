begin;
alter table submissions alter column selling drop not null;
alter table submissions drop constraint submissions_result_check;
alter table submissions add constraint submissions_result_check check(result in ('Pending','Won','Rework','Lost'));
create or replace function advance(pid bigint, actor bigint, op text, d jsonb) returns void language plpgsql as $$
declare
 p projects; matching boolean; who text; target bigint:=nullif(d->>'id','')::bigint;
 f formulas; s submissions; cost numeric; q numeric;
begin
 select * into strict p from projects where id=pid for update;
 select requires_perfumer into matching from project_types where id=p.project_type_id;
 who:=case when op='approve' then 'Admin' when op in ('draft','finalize','send') then 'Perfumer'
 when op in ('accept','correct','select','submit','release') then 'Evaluator'
 when op in ('request','dispatch') then 'Shipper' when op='make' then 'Sampler'
 when op in ('result','close') then 'Sales' end;
 if p.status='Closed' or not exists(select from user_roles u join roles r on r.id=u.role_id where user_id=actor and r.name=who)
 or (who in ('Evaluator','Perfumer','Shipper') and not exists(select from project_resources where project_id=pid and user_id=actor and role=who)) then raise exception 'Role or project access denied'; end if;
 if op='approve' then
  update projects set approved=true where id=pid and status='New' and project_manager_id is not null and exists(select from project_resources where project_id=pid and role='Shipper') and exists(select from project_resources where project_id=pid and role='Evaluator') and (not matching or exists(select from project_resources where project_id=pid and role='Perfumer'));
 elsif op='close' then
  if d->>'outcome' in ('Win','Loss') and
   (not exists(select from submissions where project_id=pid and status='Submitted')
    or exists(select from submissions where project_id=pid and
      (status<>'Submitted' or shipping<>'Shipped' or result not in ('Won','Lost'))))
  then raise exception 'Finish shipping and record Won or Lost for every item first'; end if;
  update projects set status='Closed',outcome=d->>'outcome' where id=pid;
 elsif p.status<>'Open' then raise exception 'Start project first';
 elsif op='draft' and matching then
  insert into formulas(project_id,name,cost_book_id,regulatory,sds) values(pid,nullif(trim(d->>'name'),''),(d->>'book')::int,d->>'regulatory',d->>'sds') returning id into target;
  insert into formula_items select target,(j->>'ingredient')::int,(j->>'percent')::numeric from jsonb_array_elements(d->'items') j;
 elsif op='finalize' and matching then
  update formulas set status='Finalized',final_code=nullif(trim(d->>'code'),'') where id=target and project_id=pid and status='Draft' and trim(d->>'code')<>'';
 elsif op='send' and matching then
  update formulas set status='Sent',comment=d->>'comment' where id=target and project_id=pid and status='Finalized';
 elsif op in ('accept','correct') and matching then
  update formulas set review=case when op='accept' then 'Approved' else 'Correction' end,feedback=d->>'feedback' where id=target and project_id=pid and status='Sent' and review='Pending' and (op='accept' or trim(d->>'feedback')<>'');
 elsif op='select' then
  select * into strict f from formulas where id=target and ((matching and project_id=pid and status='Sent' and review='Approved') or (not matching and project_id is null and status='Finalized'));
  if d->>'pricing'='Cost' then
   select case when count(c.cost)=count(*) then sum(i.percent*c.cost)/100 end into cost from formula_items i left join ingredient_costs c on c.ingredient_id=i.ingredient_id and c.cost_book_id=f.cost_book_id where i.formula_id=target;
   q:=round(cost*(1+(d->>'quoteMarkup')::numeric/100),2);

  elsif d->>'pricing'='Manual' then q:=(d->>'quote')::numeric;
  else raise exception 'Choose pricing'; end if;
  insert into submissions(project_id,formula_id,name,quote,selling,pricing) values(pid,target,trim(d->>'name'),q,null,d->>'pricing');
 elsif op='release' then
  update submissions set shipping='Requested' where project_id=pid and status='Submitted' and shipping='None' and not exists(select from submissions where project_id=pid and status='Draft');
 else
  select * into strict s from submissions where id=target and project_id=pid;
  if op='submit' then update submissions set status='Submitted' where id=target and status='Draft';
  elsif op='request' and s.shipping='Requested' then
   insert into sample_requests(submission_id,quantity,unit,notes,print_code,print_name) values(target,(d->>'quantity')::numeric,nullif(trim(d->>'unit'),''),d->>'notes',(d->>'printCode')::boolean,(d->>'printName')::boolean);
  elsif op='make' then
   update sample_requests set made=(d->>'made')::numeric,status='Closed' where submission_id=target and status='Open';
  elsif op='dispatch' and exists(select from sample_requests where submission_id=target and status='Closed') then
   insert into shipments(submission_id,docket,courier,dispatch_date,status) values(target,d->>'docket',d->>'courier',(d->>'date')::date,'Closed');
   update submissions set shipping='Shipped' where id=target and shipping='Requested';
  elsif op='result' then
   if d->>'result'='Won' and coalesce((d->>'selling')::numeric,0)<=0 then
    raise exception 'Enter the final selling price for a won item';
   end if;
   update submissions set result=d->>'result',selling=(d->>'selling')::numeric,
    feedback=d->>'feedback' where id=target and shipping='Shipped' and status='Submitted'
    and d->>'result' in ('Pending','Won','Lost','Rework');
  else raise exception 'Check current step'; end if;
 end if;
 if not found then raise exception 'Check status, allocation and required fields'; end if;
 insert into project_events(project_id,event_type,actor_user_id,details) values(pid,op,actor,target::text);
 insert into messages(user_id,subject,body)
 select distinct u.user_id,p.name,'Project #'||pid||' • '||op from user_roles u join roles r on r.id=u.role_id where u.user_id<>actor and (r.name in ('Sales','Admin') or (r.name='Sampler' and op='request') or exists(select from project_resources where project_id=pid and user_id=u.user_id));
end $$;
commit;
