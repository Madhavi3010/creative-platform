begin;
alter table submissions drop constraint submissions_shipping_check;
alter table submissions add constraint submissions_shipping_check check(shipping in ('None','Requested','Shipped','Drop'));
update submissions set regulatory='Requested' where regulatory='Request';
update submissions set msds='Requested' where msds='Request';
create or replace function service_action(pid bigint,actor bigint,op text,d jsonb) returns void language plpgsql as $$
declare
 sid bigint:=(d->>'id')::bigint; target submissions; recipient bigint; action_role text;
begin
 perform 1 from projects where id=pid and status='Open' for update;
 if not found then raise exception 'An open project is required'; end if;
 select * into strict target from submissions where id=sid and project_id=pid and status='Submitted' for update;
 action_role:=case when op='acknowledge' then 'Shipper' else 'Sales' end;
 if not exists(select from user_roles ur join roles r on r.id=ur.role_id where user_id=actor and name=action_role)
 then raise exception 'Role required'; end if;
 select user_id into recipient from project_resources where role='Shipper' and project_id=pid;
 if op='sales-sample' then
  if recipient is null or target.shipping in ('None','Drop') then raise exception 'Assign a shipper and release the submission first'; end if;
  if exists(select from sales_samples where submission_id=sid and received_at is null) then raise exception 'A sample request is already pending'; end if;
  insert into sales_samples(submission_id,requested_by,quantity,unit,notes,print_code,print_name,print_project,sort_by,direction)
  values(sid,actor,(d->>'quantity')::numeric,d->>'unit',d->>'notes',(d->>'printCode')::boolean,(d->>'printName')::boolean,(d->>'printProject')::boolean,d->>'sortBy',d->>'direction');
  insert into messages(user_id,subject,body) values(recipient,'Sample request · '||target.name,'Project #'||pid||' • sales-sample');
 elsif op='acknowledge' then
  if actor is distinct from recipient then raise exception 'Assigned shipper only'; end if;
  update sales_samples set received_at=now(),received_by=actor where submission_id=sid and id=(d->>'requestId')::bigint and received_at is null;
  if not found then raise exception 'Pending request not found'; end if;
 elsif op='service-details' then
  if (d ? 'oil' and coalesce(d->>'oil','') not in ('','---','N/A','ORF','Requested','Received'))
   or exists(select from jsonb_each_text(d) where key='application_request'
     and value not in ('','---','N/A','Request','Requested','Received'))
   or exists(select from jsonb_each_text(d) where key in ('regulatory','msds') and value not in ('','---','N/A','Requested','Received'))
   or (d ? 'shipping' and coalesce(d->>'shipping','') not in ('Pending','Requested','Shipped','Drop'))
  then raise exception 'Invalid request status'; end if;
  if d ? 'quote' and (d->>'quote' is null or (d->>'quote')::numeric<0)
    then raise exception 'Quote price must be zero or higher'; end if;
  if d ? 'name' and coalesce(trim(d->>'name'),'')='' then raise exception 'Enter the submission name'; end if;
  update submissions set
   shipping=case when d->>'shipping'='Pending' then 'None' else coalesce(d->>'shipping',shipping) end,
   name=coalesce(trim(d->>'name'),name),quote=coalesce((d->>'quote')::numeric,quote),
   oil=coalesce(d->>'oil',oil),application_request=coalesce(d->>'application_request',application_request),
   regulatory=coalesce(d->>'regulatory',regulatory),msds=coalesce(d->>'msds',msds)
  where id=sid;
 else raise exception 'Unsupported action'; end if;
 insert into project_events(project_id,event_type,actor_user_id,details) values(pid,op,actor,case when d ? 'shipping' then
 sid::text||' shipping: '||case when target.shipping='None' then 'Pending' else target.shipping end||' to '||(d->>'shipping')
 else sid::text end);
end $$;
commit;
