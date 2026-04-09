# Dharma — Pro Screen Ownership

## Scope
Owns **Screen 2 (Pro): Edge Dashboard**.

## Mandatory References (Read Before Coding)
- `dharmatejasamudrala-unknown-design-20260408-215939.md` is the source of truth for product and design decisions.
- `ARCHITECTURE.md` is the source of truth for module boundaries, APIs, and data flow.
- Follow frontend implementation guidance from the `frontend-design` skill quality bar.
- Use `shadcn/ui` component patterns for new UI work unless a strong reason is documented.

## Primary Responsibilities
- Position Context Panel
- Win Rate by Category
- ROI Curve
- Best Venue Comparator (fee/rule aware)
- Recommendation safety gate behavior on Pro views
- Confidence-based recommendation presentation

## Phase 1 (Pilot Core)
- Build Pro core modules:
  - Position Context
  - Win Rate by Category
  - ROI Curve
  - Best Venue Comparator
- Integrate degraded-mode handling (show analytics-safe fallback when recommendation gate is closed)
- Add tests for:
  - confidence thresholds (0.79/0.80/0.89/0.90)
  - recommendation gating open/closed
  - comparator success/error/low-confidence states

## Phase 2 (Expansion)
- Cross-Venue Mover Alert
- Correlated Markets Panel
- Fill Rate & Execution Quality
- Position Sizing Heuristics
- News Context Panel
- AI Edge Copilot Q&A

## Interface Contracts (must align with architecture)
- Uses APIs:
  - `GET /api/edge/context`
  - `GET /api/edge/win-rate`
  - `GET /api/edge/roi`
  - `GET /api/edge/comparator`
- Must respect mapping confidence policy:
  - `>=0.90` eligible
  - `0.80-0.89` candidate-only
  - `<0.80` hidden

## Definition of Done
- Pro core modules functional with state coverage: loading/empty/error/success/partial
- Playwright flow for Pro decision loop passes
- No recommendation shown when safety gate is closed

## Engineering Workflow Rules (Mandatory)
- For **every new feature/fix/chore**, create a new branch. Never work directly on `main`.
- Branch naming:
  - `feature/<ticket-or-date>-<short-slug>`
  - `fix/<ticket-or-date>-<short-slug>`
  - `chore/<ticket-or-date>-<short-slug>`
- Open one PR per branch to `main`. Do not push directly to `main`.
- PR must include:
  - clear problem/scope/risk summary
  - test evidence
  - UI screenshots for UI changes
- Keep PRs focused: one feature area per PR, no unrelated refactors.
- Re-sync with latest `main` before final merge if branch is behind.
- Preserve locked interaction states and confidence/safety rules from the design doc.

## API Contract Rules
- Every new endpoint must define explicit request and response schemas.
- Do not introduce breaking response shape changes without versioning (`/v1` -> `/v2`).
- Standardize error responses: stable error code, human-readable message, and retry hint when applicable.
- Maintain backward compatibility for existing clients until a deprecation window is announced.

## Database Migration Rules
- Every schema migration must include a rollback strategy.
- Use two-step rollout for destructive changes (add/dual-write/backfill/remove), never one-step destructive edits.
- Backfill jobs must be idempotent and resumable.
- Migration PRs must state expected runtime and blast radius.

## Observability Rules
- Log every ingest, mapping, scoring, and recommendation emission with traceable IDs.
- Track required metrics:
  - API latency (p50/p95/p99)
  - error rate by endpoint
  - ingest freshness
  - queue retry/dead-letter counts
- Alerts must map to an explicit owner and response playbook.

## Security Rules
- Enforce authorization checks on every user-scoped data path.
- Keep secrets in environment variables/secrets manager only, never in code or logs.
- Apply row-level data isolation and audit logging for recommendation-related reads/writes.
- Follow data retention policy and minimize stored sensitive fields.

## Performance Budgets
- Dashboard p95 <= 2.0s
- Comparator p95 <= 800ms
- Keep payloads minimal; paginate heavy lists and avoid oversized responses.
- Set explicit query timeouts and bounded retry budgets on external calls.

## Release and Rollout Policy
- Risky features must ship behind feature flags.
- Use staged rollout: internal -> pilot cohort -> broader release.
- Define rollback triggers before release (latency, error-rate, quality-threshold breaches).
- Rollback path must be executable without code hotfix when possible.

## Incident and Postmortem Standard
- Define severity levels (SEV1/SEV2/SEV3) and response expectations.
- Capture incident timeline, root cause, blast radius, and user impact.
- Every SEV1/SEV2 requires a postmortem with concrete prevention actions.
- Prevention items must be tracked as tasks with owners and due dates.
