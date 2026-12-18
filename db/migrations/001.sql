BEGIN;
create table roles(id serial primary key,name text unique not null);
insert into roles(name) values ('Sales'),('Admin'),('Evaluator'),('Perfumer'),('Shipper'),('Sampler');
create table users(id bigserial primary key,username text unique not null,display_name text not null,password_hash text not null,is_active boolean default true);
create unique index login_lower on users(lower(username));
create table user_roles(user_id bigint references users,role_id int references roles,primary key(user_id,role_id));
create table divisions(id serial primary key,name text unique);
create table applications(id serial primary key,name text unique);
create table cost_books(id serial primary key,name text unique);
create table project_types(id serial primary key,name text unique,requires_perfumer boolean not null);
insert into project_types(name,requires_perfumer) values ('Collection',false),('Matching',true);
create table customers(id serial primary key,name text unique);
create table customer_contacts(id serial primary key,customer_id int references customers,name text,email text);
create table projects(id bigserial primary key,name text not null check(trim(name)<>''),customer_id int not null references customers,project_type_id int not null references project_types,application_id int not null references applications,dosage numeric check(dosage between 0 and 100),volume numeric check(volume>0),project_manager_id bigint references users,description text,status text default 'New' check(status in ('New','Open','Closed')),approved boolean default false,deadline date,outcome text check(outcome in ('Win','Loss','Abandoned')));
create table project_resources(project_id bigint references projects,user_id bigint references users,role text references roles(name),primary key(project_id,role));
create table project_events(id bigserial primary key,project_id bigint references projects,event_type text,actor_user_id bigint references users,details text,created_at timestamptz default now());
create table messages(id bigserial primary key,user_id bigint references users,subject text,body text,created_at timestamptz default now());
create table ingredients(id serial primary key,name text unique);
create table ingredient_costs(ingredient_id int references ingredients,cost_book_id int references cost_books,cost numeric not null check(cost>=0),primary key(ingredient_id,cost_book_id));
create table formulas(id bigserial primary key,project_id bigint references projects,name text not null,cost_book_id int references cost_books,status text default 'Draft' check(status in ('Draft','Finalized','Sent')),final_code text unique,comment text,review text default 'Pending' check(review in ('Pending','Approved','Correction')),feedback text,regulatory text,sds text);
create table formula_items(formula_id bigint references formulas,ingredient_id int references ingredients,percent numeric not null check(percent>0 and percent<=100),primary key(formula_id,ingredient_id));
create table submissions(id bigserial primary key,project_id bigint references projects,formula_id bigint references formulas,name text not null check(trim(name)<>''),quote numeric not null check(quote>=0),selling numeric not null check(selling>=0),pricing text,status text default 'Draft' check(status in ('Draft','Submitted')),shipping text default 'None' check(shipping in ('None','Requested','Shipped')),result text default 'Pending' check(result in ('Pending','Won','Lost')),unique(project_id,name));
create table sample_requests(id bigserial primary key,submission_id bigint unique references submissions,quantity numeric not null check(quantity>0),unit text not null,notes text,print_code boolean,print_name boolean,made numeric,status text default 'Open' check(status in ('Open','Closed')),check(status='Open' or (made is not null and made>0)));
create table shipments(id bigserial primary key,submission_id bigint unique references submissions,docket text,courier text,dispatch_date date,status text default 'Open' check(status in ('Open','Closed')),check(status='Open' or (coalesce(trim(docket),'')<>'' and coalesce(trim(courier),'')<>'' and dispatch_date is not null)));
create function project_guard() returns trigger language plpgsql as $$
begin
 if old.status='Closed' or (old.status='Open' and new.status='New') then raise exception 'Invalid project transition'; end if;
 if new.status='Open' and (not new.approved or not exists(select from project_resources where project_id=new.id and role='Evaluator') or ((select requires_perfumer from project_types where id=new.project_type_id) and not exists(select from project_resources where project_id=new.id and role='Perfumer'))) then raise exception 'Approval and allocation required'; end if;
 if new.status='Closed' and (new.outcome is null or (new.outcome<>'Abandoned' and (old.status='New' or exists(select from submissions where project_id=new.id and status='Submitted' and result='Pending')))) then raise exception 'Complete results or abandon project'; end if;
 return new;
end $$;
create trigger project_check before update on projects for each row execute function project_guard();
create function resource_guard() returns trigger language plpgsql as $$
begin
 if not exists(select from user_roles ur join roles r on r.id=ur.role_id join users u on u.id=ur.user_id where u.id=new.user_id and u.is_active and r.name=new.role) then raise exception 'Invalid allocation'; end if;
 return new;
end $$;
create trigger resource_check before insert or update on project_resources for each row execute function resource_guard();
create function item_guard() returns trigger language plpgsql as $$
begin
 if tg_op<>'INSERT' and (select status from formulas where id=old.formula_id for update)<>'Draft' then raise exception 'Formula locked'; end if;
 if tg_op='DELETE' then return old; end if;
 if (select status from formulas where id=new.formula_id for update)<>'Draft' then raise exception 'Formula locked'; end if;
 return new;
end $$;
create trigger item_check before insert or update or delete on formula_items for each row execute function item_guard();
create function formula_guard() returns trigger language plpgsql as $$
begin
 if old.status<>'Draft' and (to_jsonb(old)-array['status','review','feedback','comment']) is distinct from (to_jsonb(new)-array['status','review','feedback','comment']) then raise exception 'Formula locked'; end if;
 if old.status='Sent' and new.status<>'Sent' or old.status='Finalized' and new.status='Draft' then raise exception 'Cannot reverse status'; end if;
 if new.status='Finalized' and coalesce((select sum(percent) from formula_items where formula_id=new.id),0)<>100 then raise exception 'Total must be 100 percent'; end if;
 if new.status='Sent' and (old.status='Draft' or coalesce(trim(new.final_code),'')='') then raise exception 'Finalize with code first'; end if;
 return new;
end $$;
create trigger formula_check before update on formulas for each row execute function formula_guard();
grant usage on schema public to creative_app;
grant select on all tables in schema public to creative_app;
grant insert,update on projects,project_resources,formulas,formula_items,submissions,sample_requests,shipments,messages to creative_app;
grant insert on project_events to creative_app;
grant usage on all sequences in schema public to creative_app;
COMMIT;
