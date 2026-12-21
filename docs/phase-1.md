# Phase 1 verification

Baseline on da0d093 before source edits. PostgreSQL 18.7, fresh creative_dev owned by creative_owner, separate creative_app role. Executed migrations 001–012, seed/demo.sql and tests/evaluator.sql and tests/workflow_test.sql with a PostgreSQL client in fail-fast order. All passed.

- SDK 8.0.428 dotnet build backend/Creative.Api passed without warnings. dotnet test exited successfully without discovering tests.
- npm install passed. Angular 17.3.12 ng build passed with a 2.04 MB initial development bundle, also checked with Node 20.19.5. npm audit --omit=dev reported four high and four moderate findings.
- npm test failed with unknown argument watch. The workspace has no Angular test target or test files.
