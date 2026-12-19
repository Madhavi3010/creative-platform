begin;
alter table submissions
 add column recommended_dosage numeric check(recommended_dosage between 0 and 100),
 add column comments text, add column olfactory text,
 add column oil text, add column application_request text, add column regulatory text, add column msds text;
create table sales_samples(
 id bigserial primary key, submission_id bigint not null references submissions,
 requested_by bigint not null references users, created_at timestamptz default now(),
 quantity numeric not null check(quantity>0), unit text not null check(unit in ('g','ml','kg','L')),
 notes text,print_code boolean not null,print_name boolean not null,print_project boolean not null,
 sort_by text not null check(sort_by in ('Ingredient Code','Ingredient Name')),
 direction text not null check(direction in ('Ascending','Descending')),
 received_at timestamptz,received_by bigint references users);
create unique index pending_sample on sales_samples(submission_id) where received_at is null;
create table client_feedback(
 id bigserial primary key,submission_id bigint not null references submissions,
 author bigint not null references users,created_at timestamptz default now(),
 selling numeric,result text,feedback text);
grant select,insert on sales_samples,client_feedback to creative_app;
grant update(received_at,received_by) on sales_samples to creative_app;
grant usage on all sequences in schema public to creative_app;

create function service_action(pid bigint,actor bigint,op text,d jsonb) returns void language plpgsql as $$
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
  if recipient is null or target.shipping='None' then raise exception 'Assign a shipper and release the submission first'; end if;
  if exists(select from sales_samples where submission_id=sid and received_at is null) then raise exception 'A sample request is already pending'; end if;
  insert into sales_samples(submission_id,requested_by,quantity,unit,notes,print_code,print_name,print_project,sort_by,direction)
  values(sid,actor,(d->>'quantity')::numeric,d->>'unit',d->>'notes',(d->>'printCode')::boolean,(d->>'printName')::boolean,(d->>'printProject')::boolean,d->>'sortBy',d->>'direction');
  insert into messages(user_id,subject,body) values(recipient,'Sample request · '||target.name,'Project #'||pid||' • sales-sample');
 elsif op='acknowledge' then
  if actor is distinct from recipient then raise exception 'Assigned shipper only'; end if;
  update sales_samples set received_at=now(),received_by=actor where submission_id=sid and id=(d->>'requestId')::bigint and received_at is null;
  if not found then raise exception 'Pending request not found'; end if;
 elsif op='service-details' then
  if exists(select from jsonb_each_text(d) where key in ('oil','application_request','regulatory','msds') and value not in ('','Request','Requested','Received'))
  then raise exception 'Invalid request status'; end if;
  update submissions set recommended_dosage=(d->>'recommended_dosage')::numeric,
   comments=d->>'comments',olfactory=d->>'olfactory',oil=d->>'oil',
   application_request=d->>'application_request',regulatory=d->>'regulatory',msds=d->>'msds' where id=sid;
 else raise exception 'Unsupported action'; end if;
 insert into project_events(project_id,event_type,actor_user_id,details) values(pid,op,actor,sid::text);
end $$;
commit;
