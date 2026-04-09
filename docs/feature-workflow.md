# Feature Branch Workflow

This is the daily workflow for all contributors.

## 1) Start from Latest `main`

```bash
git checkout main
git pull origin main
```

## 2) Create a Branch

```bash
git checkout -b feature/2026-04-08-short-slug
```

Allowed prefixes:

- `feature/`
- `fix/`
- `chore/`

## 3) Build in Small Commits

```bash
git add <files>
git commit -m "feat(scope): clear change description"
```

## 4) Push and Open PR

```bash
git push -u origin <branch-name>
```

Then open a PR to `main` with the required template.

## 5) Pass Review + Checks

- Get at least 1 approval.
- Ensure required checks are green.
- Resolve all review conversations.

## 6) Keep Branch Updated

If your branch is behind:

```bash
git checkout main
git pull origin main
git checkout <branch-name>
git merge main
```

## 7) Merge

Merge through GitHub PR UI after all gates pass.
Do not push or merge directly to `main`.

