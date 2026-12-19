begin;
alter table users add column preferences jsonb not null default '{}';
alter table messages add column read_at timestamptz;
alter table customers
 add column code text generated always as ('CSI'||lpad(id::text,greatest(5,length(id::text)),'0')) stored unique,
 add column active boolean not null default true,
 add column profile jsonb not null default '{}',
 add column created_at timestamptz default now(), add column updated_at timestamptz default now(),
 add column created_by bigint references users, add column updated_by bigint references users;
update customers c set profile=jsonb_build_object('contacts',(select coalesce(jsonb_agg(jsonb_build_object('Name',name,'E-Mail',email)),'[]') from customer_contacts where customer_id=c.id));
alter table projects add column request_data jsonb not null default '{}';
create table notes(id bigserial primary key,author bigint not null references users,subject text,body text not null check(trim(body)<>''),created_at timestamptz default now());
create table function_access(user_id bigint references users,permission text check(permission in ('Customer','Customer.Edit','Customer.Delete','Customer.Export')),primary key(user_id,permission));
grant select,insert on notes to creative_app;
grant select,insert,delete on function_access to creative_app;
grant insert,update,delete on customers to creative_app;
grant insert,update on users to creative_app;
grant insert on user_roles to creative_app;
grant update(read_at) on messages to creative_app;
grant usage on all sequences in schema public to creative_app;
commit;
