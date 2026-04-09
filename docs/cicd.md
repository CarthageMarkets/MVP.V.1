# CI/CD Setup

This repo ships with two GitHub Actions workflows:

- `CI` (`.github/workflows/ci.yml`)
- `CD` (`.github/workflows/cd.yml`)

## CI (pull_request + push to main)

`CI` runs the full quality gate:

1. `npm ci`
2. `npm test`
3. `npm run build`
4. `npm run e2e`

## CD (auto-deploy after CI success on main)

`CD` is triggered by successful `CI` runs on `main` and deploys to Vercel.

Required repository secrets:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

If these secrets are missing, deployment is skipped with a workflow warning.

## Recommended Branch Protection

In GitHub branch protection for `main`, add this required status check:

- `quality-gate`
