# Contributing to MVP.V.1

This repository uses a strict branch and PR workflow.

## Core Rules

- Never push directly to `main`.
- Every change must be made in a feature branch.
- Every branch must be merged through a Pull Request (PR).
- At least one approving review is required before merge.
- Required status checks must pass before merge.

## Branch Naming

Use one of these patterns:

- `feature/<ticket-or-date>-<short-slug>`
- `fix/<ticket-or-date>-<short-slug>`
- `chore/<ticket-or-date>-<short-slug>`

Examples:

- `feature/2026-04-08-edge-dashboard-v1`
- `fix/CM-142-paywall-unlock-loop`
- `chore/2026-04-08-ci-test-workflow`

## Standard Workflow

1. Pull latest `main`.
2. Create a new branch using the naming convention.
3. Commit focused changes with clear commit messages.
4. Push branch to origin.
5. Open PR to `main`.
6. Get review approval and pass all checks.
7. Merge PR.

## Commit Message Guideline

Use clear, scoped commit messages:

- `feat(edge): add candidate match confidence badges`
- `fix(paywall): preserve context after upgrade`
- `docs(workflow): add branch protection setup`

## Pull Request Requirements

- PR description must explain problem, scope, risk, and test evidence.
- UI changes should include screenshots.
- Author must resolve all review comments before merge.

## Merge and History

- Preferred merge method: squash merge.
- Keep PRs small and focused.
- If branch is behind `main`, sync before final merge.

## Forbidden Actions

- Force push to `main`.
- Direct commit to `main`.
- Merging without required review/checks.

