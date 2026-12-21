# Creative Platform

[![Checks](https://github.com/Madhavi3010/creative-platform/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Madhavi3010/creative-platform/actions/workflows/checks.yml)

Internal sample workflow for six roles. Angular 22, .NET 10 LTS, Dapper and PostgreSQL. Development build. Keep real data and secrets outside this repository.

## Fresh development setup

Install PostgreSQL 18, Node 24 LTS (24.15 or later in the 24.x series), npm 11 and .NET SDK 10. From the repository root run these commands in order on a fresh server. Skip setup.sql if the roles and databases already exist.

```sh
psql -v ON_ERROR_STOP=1 -U postgres -d postgres -f db/setup/setup.sql
psql -v ON_ERROR_STOP=1 -U creative_owner -d creative_dev -f db/migrations/001.sql -f db/migrations/002.sql -f db/migrations/003.sql -f db/migrations/004.sql -f db/migrations/005.sql -f db/migrations/006.sql -f db/migrations/007.sql -f db/migrations/008.sql -f db/migrations/009.sql -f db/migrations/010.sql -f db/migrations/011.sql -f db/migrations/012.sql
psql -v ON_ERROR_STOP=1 -U creative_owner -d creative_dev -f db/seed/demo.sql -f db/tests/evaluator.sql -f db/tests/workflow_test.sql
dotnet build backend/Creative.Api
```

Create each of the six accounts separately. Pipe a unique password of at least 12 characters from a local secret manager into `dotnet backend/Creative.Api/bin/Debug/net10.0/Creative.Api.dll hash`. Copy the resulting hash into the last prompt of `psql -v ON_ERROR_STOP=1 -U creative_owner -d creative_dev -f db/setup/user.sql`. Never commit passwords or hashes.

Set local environment variables ConnectionStrings__Creative (Host=localhost;Database=creative_dev;Username=creative_app;Password=your-private-value) and Jwt__Key (at least 32 random bytes encoded in base64). Run `dotnet run --project backend/Creative.Api`. In another terminal run `cd frontend`, `npm ci`, then `npm start`. Open http://localhost:4200. The API listens on localhost port 5080.

## Walkthrough

1. Sales creates a project. The fresh seed has customer and application ID 1. Type 1 selects Collection and 2 selects Matching.
2. Admin assigns a manager, evaluator, shipper and a perfumer for Matching. Save allocation and separately approve on the project page. Reallocation clears approval.
3. The assigned evaluator starts the project. For Matching, the perfumer creates a formula totaling 100%, finalizes with a unique code and sends it. The evaluator can request corrections with feedback. Create a fresh draft with a new code for corrections. Select approved formulas or finished Collection entries.
4. Enter the quote manually or apply a markup to weighted ingredient cost. Review prices, submit each item, then release the project to shipping.
5. Shipper requests a sample. Sampler records quantity made. Shipper prints the four basic browser templates and records dispatch. Sales enters final selling prices and item feedback after shipping, then closes the project.

## Scope and checks

Regulatory and SDS store notes or references. There is no automated regulatory determination or file storage. Pricing assumes common units and currency, with no tax or overhead. Reports, inventory, application management and maintenance still need detailed requirements. Before internal use, validate record visibility (including cross-team project lists and sampler pricing), print layouts, authentication, HTTPS and backups. No live deployment is configured.

Run the rollback test only against a seeded development database. It covers both project flows, premature opening and closure. Use separate accounts for browser acceptance testing.

## Workspace update

Existing installations with 001 and 002 already applied should back up first and apply 003.sql and 004.sql as creative_owner. Rebuild the API and run npm ci in frontend. Bootstrap the first Admin via db/setup/user.sql. Administrators can then use Maintenance → User to create accounts. There is no public registration.

User Security and Function Security share a per-user customer permission editor. Admin has full access. Grant Customer plus the relevant Edit, Delete and Export actions. Excel export controls the UI action; users with customer read access already receive the data. Sales can still select active customer details on requests. Customer locations and contacts are saved in the customer profile. Legacy contacts are copied once during migration. Customer deletions retain linked records as inactive.

Notes are visible to every signed-in user. Favourites are personal. Pending counts include New and Open projects. Order amounts use minimum target price without unit conversion. Attachments currently store only filenames. Planned masters are disabled. Window position and raw material filter preferences are stored for future screens.

## Sales workspace

On an existing installation through migration 003, apply db/migrations/004.sql once as creative_owner before upgrading the API. Single-role Sales accounts open the five-module home. Multi-role users retain the combined dashboard. Pending counts cover all New and Open projects. Submitted and Cancelled are additional lookup filters for submissions and abandoned projects. This does not change the stored project status. The inbox uses per-user read and archive flags. Existing workflow events supply sender information when a matching event exists. Other messages display System. The standalone review file contains synthetic records and separate demo authentication. Never use those credentials for production.

## Sales feedback update

After migration 004 apply 005.sql once before upgrading the API. Existing prices are preserved. New submissions start without a selling price. A positive selling price is required for Won. Rework keeps the project open without automatic reassignment. Win and Loss require all items to be shipped and decided. Abandonment remains an early exit.

### Customer Service actions

After 005, apply db/migrations/006.sql as creative_owner. Sales sample requests are routed to the assigned shipper. Acknowledgement means receipt of instructions only. The shipper still raises the production request in the existing workflow. Repeat requests preserve previous shipment records. The four request flags are manual tracking fields. No external documents or emails are sent.

After migration 006 apply 007.sql to restrict Sales grid updates to the submission name, quote and request statuses. Oil uses the original ORF list. Shipping follows dispatch. Feedback updates are restricted to shipped items.

### Sales inline editing

Apply 008.sql after 007.sql. Sales can amend New and Open project details. Changing an Open project's workflow type or manager is blocked. New edits reset approval. Closed projects stay locked. Pending maps to the existing None database status. Sales can explicitly change shipping status for submitted items without creating or deleting a courier record. Drop retains the item and is not a client result. The current Win/Loss rule still requires shipped, decided items.

## Administrator handoff

For existing databases through 008 apply 009.sql as creative_owner before upgrading the API. Admin opens Project Manager, selects a New project and clicks Update. In Resource Allocation choose the manager, evaluator and shipper. Matching also requires a perfumer. Cost is an optional nonnegative amount in rupees. Save resets approval. Approve separately. Only the assigned evaluator can start the project. Admin home includes links to planned modules that remain disabled.

### Evaluator
Apply migration 010 after 009 before upgrading the API. Open Evaluation, select an approved New project, start it and choose Collection. Save decisions, then submit each finalized item under its client-facing name. Submit Project releases all items together. Rework blocks release until resolved. The project stays Open. Sales records the actual selling price separately. Optional formulas.catalogue JSON keys are code, type, creator, olfactory, application, price (number), currency and allergens. Missing prices require manual entry. Matching uses the existing perfumer review flow.

### Local demo from Git
From frontend run npm ci and npm run demo. Open http://localhost:4300 and use evaluator, rakesh or admin with password demo. This separate Angular configuration uses sample data only. The rose-oil example is a demo copy. Projects and assignments persist in local storage for this browser and origin. Use synthetic data only. Refresh requires signing in again. The demo cannot import unsaved projects from earlier offline files. Use npm start for the normal API-backed application.

### Shipping and sampling
Apply 011.sql after 010. The demo includes shipper and sampler (password demo). Use Coastal Linen or submit a project assigned to Dev. Request a sample, then sign in as sampler to enter the actual quantity, select Closed and save. As shipper review Details, print the appropriate letter and dispatch using a docket number, courier, date and Closed status. Sales sees Shipped. Demo data is browser-local. Shipping letters use the customer master address and require review before business use.

## Automated checks

Pull requests and pushes to main run the PostgreSQL 18 SQL suite, the .NET Release build and xUnit tests, and the Angular production build, Vitest tests and demo build. The demo workflow runs only after all three checks succeed on main. To redeploy manually, run Checks on main.

Run `dotnet test backend/Creative.Api.Tests -c Release` at the repository root. In frontend run `npm ci`, `npm run build -- --configuration production`, `npm test` and `npm run build -- --configuration demo`. Use the fresh development setup above for database tests.
