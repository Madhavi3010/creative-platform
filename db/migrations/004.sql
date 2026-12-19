begin;
alter table submissions add column feedback text;
alter table messages add column archived boolean not null default false;
grant update(archived) on messages to creative_app;
create index messages_inbox on messages(user_id,id desc) where not archived;
create index project_events_lookup on project_events(project_id,created_at);
commit;
