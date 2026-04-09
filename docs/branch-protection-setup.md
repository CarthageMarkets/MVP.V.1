# GitHub Branch Protection Setup (`main`)

Use this checklist to enforce the team workflow in GitHub.

## 1. Open Branch Protection Rules

1. Go to `Settings` -> `Branches` in `CarthageMarkets/MVP.V.1`.
2. Click `Add branch protection rule`.
3. Branch name pattern: `main`.

## 2. Enable Required Controls

Turn ON:

- `Require a pull request before merging`
- `Require approvals` -> set to `1`
- `Dismiss stale pull request approvals when new commits are pushed`
- `Require conversation resolution before merging`
- `Require status checks to pass before merging`
- `Do not allow bypassing the above settings` (include admins)

## 3. Status Checks

When CI is available, add required checks (start with):

- `quality-gate`

If check names change, update this rule immediately.

## 4. Restrict Push Access

Configure direct push restrictions on `main`:

- Allow only repo admins for emergency operations, or
- Fully restrict direct pushes if your org policy supports it.

## 5. Recommended Merge Strategy

Repository `Settings` -> `General` -> `Pull Requests`:

- Enable `Squash merge`
- Optionally disable other merge methods to keep history clean

## 6. Validation Test

Run this once after configuration:

1. Attempt direct push to `main` from a non-admin account -> should fail.
2. Open PR without review -> merge should be blocked.
3. Add 1 approval + passing checks -> merge should succeed.
