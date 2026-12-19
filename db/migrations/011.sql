begin;
alter table sample_requests
 add column requested_at timestamptz default now(),
 add column requested_by bigint references users,
 add column print_project boolean default false,
 add column sort_by text default 'Ingredient Code' check(sort_by in ('Ingredient Code','Ingredient Name')),
 add column direction text default 'Ascending' check(direction in ('Ascending','Descending'));

create function shipping_queue(actor bigint, sampling boolean) returns jsonb language sql stable as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'pid',p.id,'project',p.name,'customer',c.name,'customerCode',c.code,
 'address',concat_ws(', ',c.profile->>'Address',c.profile->>'Address 2',c.profile->>'City',c.profile->>'State',c.profile->>'Zip',c.profile->>'Country'),
 'currency',p.request_data->>'Currency','application',a.name,
 'id',s.id,'name',s.name,'shipping',s.shipping,'product',f.name,'code',f.final_code,'formula',coalesce(f.catalogue->>'code',f.id::text),
 'quote',case when not sampling then s.quote end,'comments',s.comments,'dosage',s.recommended_dosage,
 'requested',case when sampling then sr.requested_at else ev.created_at end,
 'sender',case when sampling then u.display_name else ev.display_name end,
 'sample',sr,'shipment',sh,'sales',ss
 ) order by s.id desc),'[]'::jsonb)
 from submissions s join projects p on p.id=s.project_id join customers c on c.id=p.customer_id
 join applications a on a.id=p.application_id join formulas f on f.id=s.formula_id
 left join sample_requests sr on sr.submission_id=s.id left join users u on u.id=sr.requested_by
 left join shipments sh on sh.submission_id=s.id
 left join lateral (select * from sales_samples where submission_id=s.id order by id desc limit 1) ss on true
 left join lateral (select e.created_at,b.display_name from project_events e join users b on b.id=e.actor_user_id
 where e.project_id=p.id and e.event_type='release' order by e.id desc limit 1) ev on true
 where s.status='Submitted' and s.shipping in ('Requested','Shipped')
 and (p.status='Open' or sh.status='Closed')
 and exists(select from user_roles ur join roles r on r.id=ur.role_id where ur.user_id=actor and r.name=case when sampling then 'Sampler' else 'Shipper' end)
 and case when sampling then sr.id is not null else exists(select from project_resources pr where pr.project_id=p.id and pr.role='Shipper' and pr.user_id=actor) end
$$;

create function shipping_action(pid bigint,actor bigint,op text,d jsonb) returns void language plpgsql as $$
declare sid bigint:=(d->>'id')::bigint;
begin
 perform 1 from projects p join submissions s on s.project_id=p.id
 where p.id=pid and s.id=sid and p.status='Open' and s.status='Submitted' and s.shipping='Requested' for update of p,s;
 if not found then raise exception 'Refresh the queue. An open shipping request is required'; end if;
 if op='request' then
  if coalesce(d->>'unit','') not in ('g','ml','kg','L') or jsonb_typeof(d->'quantity') is distinct from 'number'
  then raise exception 'Enter a quantity and unit'; end if;
  if d->>'requestId' is not null then perform service_action(pid,actor,'acknowledge',d); end if;
 elsif op='make' then
  if jsonb_typeof(d->'made') is distinct from 'number' then raise exception 'Enter the quantity made'; end if;
 elsif op='dispatch' then
  if coalesce(trim(d->>'docket'),'')='' or coalesce(trim(d->>'courier'),'')='' or nullif(d->>'date','') is null
   then raise exception 'Enter docket, courier and date'; end if;
 else raise exception 'Unknown shipping action'; end if;
 perform advance(pid,actor,op,d);
 if op='request' then
  update sample_requests set requested_by=actor,print_project=coalesce((d->>'printProject')::boolean,false),
   sort_by=coalesce(d->>'sortBy','Ingredient Code'),direction=coalesce(d->>'direction','Ascending') where submission_id=sid;
 end if;
end $$;
commit;
