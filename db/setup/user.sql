\prompt 'Username ' login
\prompt 'Display name ' display
\prompt 'Role (Sales, Admin, Evaluator, Perfumer, Shipper, Sampler) ' role_name
\prompt 'Identity password hash ' hashed
begin;
insert into users(username,display_name,password_hash) values (:'login',:'display',:'hashed') returning id as uid \gset
insert into user_roles(user_id,role_id) values (:uid,(select id from roles where name=:'role_name'));
commit;
