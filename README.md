# Creative Platform

Internal sample workflow for six roles. Angular 17, .NET 8, Dapper and PostgreSQL. Development build. Keep real data and secrets outside this repository.

## Fresh development setup

Install PostgreSQL 18, Node 20 and .NET SDK 8. From the repository root run these commands in order on a fresh server. Skip setup.sql if the roles and databases already exist.

```sh
psql -v ON_ERROR_STOP=1 -U postgres -d postgres -f db/setup/setup.sql
psql -v ON_ERROR_STOP=1 -U creative_owner -d creative_dev -f db/migrations/001.sql -f db/migrations/002.sql
psql -v ON_ERROR_STOP=1 -U creative_owner -d creative_dev -f db/seed/demo.sql -f db/tests/workflow_test.sql
dotnet build backend/Creative.Api
```

Create each of the six accounts separately. Pipe a unique password of at least 12 characters from a local secret manager into `dotnet backend/Creative.Api/bin/Debug/net8.0/Creative.Api.dll hash`. Copy the resulting hash into the last prompt of `psql -v ON_ERROR_STOP=1 -U creative_owner -d creative_dev -f db/setup/user.sql`. Never commit passwords or hashes.

Set local environment variables ConnectionStrings__Creative (Host=localhost;Database=creative_dev;Username=creative_app;Password=your-private-value) and Jwt__Key (at least 32 random bytes encoded in base64). Run `dotnet run --project backend/Creative.Api`. In another terminal run `cd frontend`, `npm install`, then `npm start`. Open http://localhost:4200. The API listens on localhost port 5080.

## Walkthrough

1. Sales creates a project. The fresh seed has customer and application ID 1. Type 1 selects Collection and 2 selects Matching.
2. Admin assigns a manager, evaluator, shipper and a perfumer for Matching. Save allocation and separately approve on the project page. Reallocation clears approval.
3. The assigned evaluator starts the project. For Matching, the perfumer creates a formula totaling 100%, finalizes with a unique code and sends it. The evaluator can request corrections with feedback. Create a fresh draft with a new code for corrections. Select approved formulas or finished Collection entries.
4. Enter both prices manually or apply separate percentage markups to weighted ingredient cost. Review prices, submit each item, then release the project to shipping.
5. Shipper requests a sample. Sampler records quantity made. Shipper prints the four basic browser templates and records dispatch. Sales records item outcomes and closes the project.

## Scope and checks

Regulatory and SDS store notes or references. There is no automated regulatory determination or file storage. Pricing assumes common units and currency, with no tax or overhead. Reports, inventory, application management and maintenance still need detailed requirements. Before internal use, validate record visibility (including cross-team project lists and sampler pricing), print layouts, authentication, HTTPS and backups. No live deployment is configured.

Run the rollback test only against a seeded development database. It covers both project flows, premature opening and closure. Use separate accounts for browser acceptance testing.
