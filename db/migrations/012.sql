begin;
create function validate_sales_outcome() returns trigger language plpgsql as $$
begin
 if new.status='Closed' and old.status<>'Closed' and new.outcome in ('Win','Loss') then
  if not exists(select from submissions where project_id=new.id and status='Submitted'
     and result=case new.outcome when 'Win' then 'Won' else 'Lost' end)
  then raise exception 'Project outcome must match at least one submitted item'; end if;
 end if;
 return new;
end $$;
create trigger sales_outcome before update of status on projects for each row execute function validate_sales_outcome();
commit;
