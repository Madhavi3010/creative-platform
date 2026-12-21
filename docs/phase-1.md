# Phase 1 verification

Baseline on da0d093 before source edits. PostgreSQL 18.7, fresh creative_dev owned by creative_owner, separate creative_app role. Executed migrations 001–012, seed/demo.sql and tests/evaluator.sql and tests/workflow_test.sql with a PostgreSQL client in fail-fast order. All passed.

- SDK 8.0.428 dotnet build backend/Creative.Api passed without warnings. dotnet test exited successfully without discovering tests.
- npm install passed. Angular 17.3.12 ng build passed with a 2.04 MB initial development bundle, also checked with Node 20.19.5. npm audit --omit=dev reported four high and four moderate findings.
- npm test failed with unknown argument watch. The workspace has no Angular test target or test files.

## Upgrade results

- Ran ng update @angular/core@N @angular/cli@N in order for 18, 19, 20, 21 and 22. Built each major, using Node 20.19.5 through Angular 21 and Node 24.24.0 for 22. Corrected migrated column tracking to preserve index-based editing. Retained zone-based change detection and XHR in both entry points.
- Angular 22.3.4, CLI 22.3.2, TypeScript 6.0.3, zone.js 0.15.1. npm ci passed. npm audit --omit=dev --audit-level=high found zero vulnerabilities. Initial bundles from ng build were 2.41 MB development, 616.03 kB production and 634.22 kB Pages demo. Demo storage marker absent from production.
- Chromium smoke checks passed for the five existing demo accounts and Sales feedback dialog. No Perfumer demo account in the baseline.
- ng test still lacks a configured target. npm test exits 1. No tests were skipped by changing scripts. Add the runner with the automated checks.
- SDK 10.0.405 dotnet build passed with no warnings. dotnet test exited 0 with no test project. Development Swagger returned 200. dotnet list backend/Creative.Api package --vulnerable --include-transitive found no known vulnerabilities after pinning Microsoft.Bcl.Cryptography.
- Recreated creative_dev on PostgreSQL 18.7 and repeated migrations 001–012, demo seed and both SQL tests. All passed. No SQL changes.
