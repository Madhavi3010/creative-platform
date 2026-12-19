begin;
alter table formulas add column catalogue jsonb not null default '{}';
create table evaluations(
 id bigserial primary key, project_id bigint references projects not null,
 formula_id bigint references formulas not null, evaluator bigint references users not null,
 decision text not null check(decision in ('Rework','Drop','Finalize')),
 dosage numeric not null check(dosage between 0 and 100),
 price numeric not null check(price>=0), notes text, application text, olfactory text,
 submission_id bigint unique references submissions, unique(project_id,formula_id));
grant select,insert,update on evaluations to creative_app;
grant usage on sequence evaluations_id_seq to creative_app;

create function evaluation_action(pid bigint,actor bigint,op text,d jsonb) returns void language plpgsql as $$
declare e evaluations; sid bigint; j jsonb;
begin
 perform 1 from projects p join project_types t on t.id=p.project_type_id
 where p.id=pid and p.approved and p.status='Open' and not t.requires_perfumer
 and exists(select from project_resources pr join user_roles ur on ur.user_id=pr.user_id
 join roles r on r.id=ur.role_id where pr.project_id=pid and pr.user_id=actor and pr.role='Evaluator' and r.name=pr.role)
 for update of p;
 if not found then raise exception 'Start an approved, assigned collection project first'; end if;
 if exists(select from submissions where project_id=pid and shipping<>'None') then raise exception 'Already released'; end if;
 if op='evaluate' then
  for j in select value from jsonb_array_elements(d->'rows') loop
   insert into evaluations(project_id,formula_id,evaluator,decision,dosage,price,notes,application,olfactory)
   select pid,f.id,actor,j->>'decision',(j->>'dosage')::numeric,(j->>'price')::numeric,j->>'notes',j->>'application',j->>'olfactory'
   from formulas f where f.id=(j->>'formula_id')::bigint and f.project_id is null and f.status='Finalized'
   on conflict(project_id,formula_id) do update set decision=excluded.decision, dosage=excluded.dosage,
   price=excluded.price,notes=excluded.notes,application=excluded.application,olfactory=excluded.olfactory,evaluator=actor
   where evaluations.submission_id is null;
   if not found then raise exception 'Formula unavailable or submitted'; end if;
  end loop;
 elsif op='submit-item' then
  select * into strict e from evaluations where project_id=pid and id=(d->>'id')::bigint and decision='Finalize' and submission_id is null;
  insert into submissions(project_id,formula_id,name,quote,pricing,recommended_dosage,comments,olfactory)
  values(pid,e.formula_id,trim(d->>'name'),e.price,'Manual',e.dosage,d->>'comments',e.olfactory) returning id into sid;
  update evaluations set submission_id=sid where id=e.id;
 elsif op='submit-project' then
  if exists(select from evaluations where project_id=pid and (decision='Rework' or (decision='Finalize' and submission_id is null)))
  or not exists(select from evaluations where project_id=pid and submission_id is not null)
  then raise exception 'Resolve rework and submit every finalized item'; end if;
  for sid in select submission_id from evaluations where project_id=pid and submission_id is not null loop
   perform advance(pid,actor,'submit',jsonb_build_object('id',sid));
  end loop;
  perform advance(pid,actor,'release','{}');
 else raise exception 'Unknown action'; end if;
 insert into project_events(project_id,event_type,actor_user_id,details) values(pid,op,actor,d->>'id');
end $$;
commit;
