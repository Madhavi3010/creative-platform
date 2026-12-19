begin;
do $$
declare a bigint; p bigint; f bigint; s bigint; flow int;
begin
 insert into users(username,display_name,password_hash) values ('__test','Test','disabled') returning id into a;
 insert into user_roles select a,id from roles;
 foreach flow in array array[1,2] loop
 insert into projects(name,project_manager_id,customer_id,project_type_id,application_id,dosage,volume) values ('Trial',a,1,flow,1,1,1) returning id into p;
 begin
 update projects set status='Open' where id=p;
 raise exception 'Unexpected open' using errcode='XX000';
 exception when raise_exception then null; end;
 insert into project_resources select p,a,name from roles where name in ('Evaluator','Shipper') or (name='Perfumer' and flow=2);
 perform advance(p,a,'approve','{}');
 update projects set status='Open' where id=p;
 f:=1;
 if flow=2 then
 perform advance(p,a,'draft','{"name":"Trial","book":1,"items":[{"ingredient":1,"percent":100}]}');
 select id into strict f from formulas where project_id=p;
 perform advance(p,a,'finalize',jsonb_build_object('id',f,'code','T-01'));
 perform advance(p,a,'send',jsonb_build_object('id',f));
 perform advance(p,a,'accept',jsonb_build_object('id',f));
 end if;
 perform advance(p,a,'select',jsonb_build_object('id',f,'name','Example','pricing','Cost','quoteMarkup',10,'saleMarkup',20));
 select id into strict s from submissions where project_id=p;
 perform advance(p,a,'submit',jsonb_build_object('id',s));
 perform advance(p,a,'release','{}');
 if not exists(select from submissions where id=s and selling is null and shipping='Requested') then raise exception 'Unexpected initial price or shipping status'; end if;
 begin
  perform advance(p,a,'result',jsonb_build_object('id',s,'result','Won','selling',90));
  raise exception 'Early feedback accepted' using errcode='XX000';
 exception when raise_exception then null; end;
 perform service_action(p,a,'service-details',jsonb_build_object('id',s,'oil','Requested','msds','Received','recommended_dosage',7.5));
 perform service_action(p,a,'service-details',jsonb_build_object('id',s,'oil','ORF','name','Revised','quote',135,'comments','forbidden','shipping','Shipped'));
 if not exists(select from submissions where id=s and msds='Received' and oil='ORF' and name='Revised' and quote=135 and comments is null and recommended_dosage is null and shipping='Shipped') then raise exception 'Details not saved'; end if;
 perform service_action(p,a,'service-details',jsonb_build_object('id',s,'shipping','Drop'));
 if (select shipping from submissions where id=s)<>'Drop' then raise exception 'Drop failed'; end if;
 perform service_action(p,a,'service-details',jsonb_build_object('id',s,'shipping','Pending'));
 if (select shipping from submissions where id=s)<>'None' then raise exception 'Pending failed'; end if;
 perform service_action(p,a,'service-details',jsonb_build_object('id',s,'shipping','Requested'));
 begin
  perform service_action(p,a,'service-details',jsonb_build_object('id',s,'msds','Request'));
  raise exception 'Invalid MSDS accepted' using errcode='XX000';
 exception when raise_exception then null; end;
 begin
  perform service_action(p,a,'service-details',jsonb_build_object('id',s,'oil','Request'));
  raise exception 'Invalid oil option accepted' using errcode='XX000';
 exception when raise_exception then null; end;
 perform service_action(p,a,'sales-sample',jsonb_build_object('id',s,'quantity',5,'unit','g','printCode',true,'printName',true,'printProject',false,'sortBy','Ingredient Code','direction','Ascending'));
 perform service_action(p,a,'acknowledge',jsonb_build_object('id',s,'requestId',(select id from sales_samples where submission_id=s)));
 if not exists(select from sales_samples where submission_id=s and received_at is not null) then raise exception 'Missing acknowledgement'; end if;
 if jsonb_array_length(shipping_queue(a,false))=0 or shipping_queue(-1,false)<>'[]'::jsonb then raise exception 'Queue assignment failed'; end if;
 perform shipping_action(p,a,'request',jsonb_build_object('id',s,'quantity',3,'unit','g','printProject',true,'direction','Descending'));
 if not exists(select from jsonb_array_elements(shipping_queue(a,true)) x where (x->>'id')::bigint=s and x->'sample'->>'direction'='Descending') then raise exception 'Sampler handoff failed'; end if;
 begin
  perform shipping_action(p,a,'dispatch',jsonb_build_object('id',s,'docket','01','courier','Example','date',current_date));
  raise exception 'Premature dispatch accepted' using errcode='XX000';
 exception when raise_exception then null; end;
 perform shipping_action(p,a,'make',jsonb_build_object('id',s,'made',3));
 perform shipping_action(p,a,'dispatch',jsonb_build_object('id',s,'docket','01','courier','Example','date',current_date));
 if not exists(select from projects where id=p and status='Open') then raise exception 'Project closed on dispatch'; end if;
 perform advance(p,a,'result',jsonb_build_object('id',s,'result','Rework','feedback','Adjust'));
 begin
  perform advance(p,a,'close','{"outcome":"Win"}');
  raise exception 'Rework closed' using errcode='XX000';
 exception when raise_exception then null; end;
 begin
  perform advance(p,a,'result',jsonb_build_object('id',s,'result','Won'));
  raise exception 'Missing selling price accepted' using errcode='XX000';
 exception when raise_exception then null; end;
 perform advance(p,a,'result',jsonb_build_object('id',s,'result','Won','selling',90,'feedback','Approved'));
 if not exists(select from submissions where id=s and selling=90 and feedback='Approved' and quote<>selling) then raise exception 'Feedback not persisted'; end if;
 begin
  perform advance(p,a,'close','{"outcome":"Loss"}');
  raise exception 'Loss accepted with only won items' using errcode='XX000';
 exception when raise_exception then null; end;
 perform advance(p,a,'close','{"outcome":"Win"}');
 if not exists(select from projects where id=p and status='Closed') then raise exception 'Closure failed'; end if;
 end loop;
end $$;
rollback;
