# MVP.V.1 Architecture

## 1) Product Shape (Locked)

Two-screen web app:
- Screen 1 (Free): Portfolio Dashboard / Daily Command Center
- Screen 2 (Pro): Edge Dashboard

Core user: active prediction-market trader using Kalshi + Polymarket.

## 2) Tech Stack (Locked)

- App framework: Next.js (TypeScript)
- Hosting: Vercel
- Database + auth: Supabase (Postgres + Auth)
- Background jobs: Upstash QStash + Vercel Cron
- Ingestion model: API-first with CSV fallback
- Tests: Vitest (unit/integration) + Playwright (E2E)
- Billing: deferred for V1 (entitlement abstraction stays in place)

## 3) High-Level System Architecture

```text
+-----------------------+         +------------------------+
|      Next.js App      |         |      Vercel Cron       |
|  (UI + API Routes)    |         | (scheduled job trigger)|
+-----------+-----------+         +-----------+------------+
            |                                 |
            v                                 v
+-----------------------+         +------------------------+
|  Domain Modules       |<------->|   Upstash QStash      |
| dashboard/ edge/      |         | queue + retries        |
| ingestion/ mapping/   |         +------------------------+
| scoring/ entitlements |
+-----------+-----------+
            |
            v
+-----------------------+         +------------------------+
| Supabase Postgres     |<------->| Supabase Auth          |
| users, positions,     |         | session + user identity|
| markets, mappings,    |         +------------------------+
| recommendations, ...  |
+-----------------------+
```

## 4) Repository Structure (Target)

```text
.
├── app/
│   ├── dashboard/
│   ├── edge/
│   ├── api/
│   │   ├── dashboard/
│   │   ├── edge/
│   │   ├── ingest/
│   │   ├── entitlements/
│   │   └── jobs/
│   └── pricing/ (optional if billing UI added later)
├── modules/
│   ├── dashboard/
│   ├── edge/
│   ├── ingestion/
│   ├── mapping/
│   ├── scoring/
│   ├── entitlements/
│   └── shared/
├── db/
│   └── schema.sql
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── docs/
```

## 5) Module Responsibilities

### modules/dashboard/
- Free screen data composition (positions, P&L, resolution timeline)
- Display-safe output only (no recommendation assertions)

### modules/edge/
- Pro screen composition (context, win-rate, ROI, comparator)
- Uses mapping/scoring outputs with safety gate status

### modules/ingestion/
- Pulls from exchange APIs where possible
- CSV parser fallback path
- Produces normalized market/position records

### modules/mapping/
- Cross-venue event/market matching
- Confidence scoring and threshold classification

### modules/scoring/
- Recommendation and ranking logic
- Safety gate logic (stale or failed data blocks recommendation output)

### modules/entitlements/
- Free/Pro access states
- Teaser/blur/full access policy
- Billing integration adapter point (future)

### modules/shared/
- Common types, error codes, state-copy patterns, utility logic

## 6) API Surface (V1)

### Dashboard APIs
- `GET /api/dashboard/positions`
- `GET /api/dashboard/calendar`
- `GET /api/dashboard/pnl`

### Edge APIs
- `GET /api/edge/context?positionId=...`
- `GET /api/edge/comparator?marketId=...`
- `GET /api/edge/win-rate`
- `GET /api/edge/roi`

### Ingestion APIs
- `POST /api/ingest/sync`
- `POST /api/ingest/csv`

### Entitlement API
- `GET /api/entitlements/status`

### Job APIs (internal)
- `POST /api/jobs/sync`
- `POST /api/jobs/score-refresh`

## 7) Data Model (Supabase/Postgres)

### Core Tables
- `users`
- `accounts`
- `positions`
- `markets`
- `market_mappings`
- `recommendations`
- `recommendation_events`
- `ingestion_runs`
- `entitlements`

### Critical Constraints
- All user-owned tables scoped by `user_id`
- Row-level security (RLS) on user-owned data
- Timestamps on all mutable records for freshness checks

## 8) Locked Decision Rules

### 8.1 Mapping Confidence Policy
- `>= 0.90`: recommendation-eligible
- `0.80 - 0.89`: candidate-only (show as tentative, not strong recommendation)
- `< 0.80`: hidden from recommendation flow

### 8.2 Recommendation Safety Gate
Block recommendation output when any of these are true:
- data freshness SLA violated
- latest ingest run failed
- scorer run failed or stale

When blocked:
- show clear degraded-mode UI copy
- continue showing non-directional analytics where safe

### 8.3 Ingestion Fallback
- API path is primary
- CSV import remains available and first-class when API path fails

## 9) UI/UX Architecture Constraints

- Free hierarchy: status + orientation first
- Pro hierarchy: decision support + explanation first
- Mobile nav locked: `Dashboard | Edge | History | Settings`
- Free teaser unlock must preserve context after upgrade
- Interaction states required for each pilot-critical module:
  - loading / empty / error / success / partial-degraded

## 10) Background Processing

### Schedules
- Periodic ingest sync (cron)
- Periodic scoring refresh (cron)

### Queue/Retry
- Cron -> QStash -> internal job API
- Retries enabled with dead-letter/error logging path

## 11) Security and Compliance Baseline

- Supabase Auth for identity/session
- Strict `user_id` data scoping and RLS
- Audit trail for recommendation emissions/events
- Educational framing only for recommendation copy in V1

## 12) Testing Architecture

### Unit + Integration (Vitest)
Must cover:
- mapping threshold boundaries (`0.79`, `0.80`, `0.89`, `0.90`)
- safety gate open/close behavior
- entitlement transitions (hidden/teaser/full)
- CSV parse + normalization + partial-row failures

### E2E (Playwright)
Must cover:
- Free daily loop on dashboard
- Pro decision loop on edge screen
- Teaser -> unlock continuity
- Degraded mode behavior
- API fail -> CSV fallback flow

### Quality Eval Gates
Weekly checks:
- precision@5
- false-positive rate
- confidence calibration drift

## 13) Performance and Reliability Targets

Pilot targets:
- ingest success >= 95% daily
- data staleness <= 60 minutes
- dashboard p95 load <= 2.0s
- comparator p95 response <= 800ms

Post-pilot tightening:
- ingest success >= 99%
- staleness <= 15 minutes

## 14) Delivery Plan (Phased)

### Phase 0
- Pilot agreement locked with success metrics and payment trigger

### Phase 1 (pilot core)
- Free screen full implementation
- Pro core modules: Position Context, Win Rate, ROI, Best Venue Comparator
- Safety gate + confidence policy + ingestion fallback
- Baseline tests and E2E critical paths

### Phase 2
- Remaining Pro modules behind quality gates
- Scale recommendation quality, reliability, and UX polish

## 15) Team Ownership

- Founder A: Pro/Edge domain + scoring quality
- Founder B: Free/Dashboard domain + UX flow
- Optional 3rd member: shared platform rail
  - data contracts
  - testing rail (unit + e2e + eval)
  - design-system and state-quality guardrails

## 16) Out of Scope (V1)

- Full custom billing engine
- Multi-repo split
- Separate dedicated ML infrastructure service
- Native mobile apps

