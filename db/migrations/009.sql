begin;
alter table projects add column allocation_cost numeric(14,2) check(allocation_cost>=0);
create function check_allocation_approval() returns trigger language plpgsql as $$
begin
 if new.approved and not old.approved then
  if new.status<>'New' or not exists(select 1 from users where id=new.project_manager_id and is_active)
    or exists(select from project_resources pr join users u on u.id=pr.user_id where pr.project_id=new.id and u.is_active is not true)
    or exists(select from project_resources pr join project_types t on t.id=new.project_type_id where pr.project_id=new.id and pr.role='Perfumer' and not t.requires_perfumer)
  then raise exception 'Check project manager and active resources before approval'; end if;
 end if;
 return new;
end $$;
create trigger allocation_approval before update of approved on projects for each row execute function check_allocation_approval();
commit;
