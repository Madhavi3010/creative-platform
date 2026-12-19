begin;
do $$
declare a bigint; p bigint; f bigint; s bigint; flow int;
begin
 insert into users(username,display_name,password_hash) values ('__test','Test','disabled') returning id into a;
 insert into user_roles select a,id from roles;
flow:=1;
 insert into projects(name,project_manager_id,customer_id,project_type_id,application_id,dosage,volume) values ('Trial',a,1,flow,1,1,1) returning id into p;
 begin
 update projects set status='Open' where id=p;
 raise exception 'Unexpected open' using errcode='XX000';
 exception when raise_exception then null; end;
 insert into project_resources select p,a,name from roles where name in ('Evaluator','Shipper') or (name='Perfumer' and flow=2);
 perform advance(p,a,'approve','{}');
 update projects set status='Open' where id=p;
 perform evaluation_action(p,a,'evaluate','{"rows":[{"formula_id":1,"price":99,"dosage":10,"decision":"Finalize"}]}');
 begin
 perform evaluation_action(p,a,'submit-project','{}');
 raise exception 'Early release' using errcode='XX000';
 exception when raise_exception then null; end;
 select id into strict f from evaluations where project_id=p;
 perform evaluation_action(p,a,'submit-item',jsonb_build_object('id',f,'name','Product'));
 perform evaluation_action(p,a,'submit-project','{}');
 if not exists(select from submissions where project_id=p and status='Submitted' and shipping='Requested' and selling is null and quote=99)
 or (select status from projects where id=p)<>'Open' then raise exception 'Incorrect release'; end if;
end $$;
rollback;
