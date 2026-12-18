create role creative_owner login;
create role creative_app login;
\password creative_owner
\password creative_app
create database creative_dev owner creative_owner;
create database creative owner creative_owner;
