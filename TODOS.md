# TODOS

## Plan Eng Review

### Roll Out Remaining Pro Modules After Pilot Gates

**What:** Enable remaining Pro modules (Cross-Venue Mover, Correlated Markets full mode, Fill Rate, Position Sizing, News Context, AI Copilot) only after pilot quality gates pass.

**Why:** Prevents overloading pilot scope while preserving planned feature breadth.

**Context:** Pilot is intentionally phased with a strict core set; deferred modules must be promoted only after recommendation quality, freshness, and false-positive thresholds are met.

**Effort:** M
**Priority:** P1
**Depends on:** Pilot eval thresholds (precision@5, false-positive ceiling), data freshness SLOs

### Finalize User Trust Score Specification

**What:** Define exact normalization math, measurement window, and minimum sample size for `user_trust_score`.

**Why:** Removes ambiguity in module-enable decisions and weekly performance reviews.

**Context:** Current design has formula shape but not enough precision for consistent implementation and gating behavior.

**Effort:** S
**Priority:** P1
**Depends on:** Weekly eval instrumentation and survey capture

### Complete Interaction State Matrix for All Pilot-Critical Pro Modules

**What:** Add loading/empty/error/success + teaser-blur states for all pilot-critical Pro modules.

**Why:** Prevents silent UX failures and inconsistent entitlement behavior.

**Context:** Reviewer concern remained for Position Context, Win Rate, and ROI flow states; this should be locked before implementation starts.

**Effort:** S
**Priority:** P1
**Depends on:** Entitlement policy module, shared error taxonomy

## Completed

## Plan Design Review

### Create DESIGN.md From Locked Plan Baseline

**What:** Create a canonical `DESIGN.md` containing the locked typography, spacing, radius, color-role, and component-primitives baseline from the approved plan.

**Why:** Prevents visual drift across contributors and phases by centralizing design tokens and component vocabulary.

**Context:** Plan-design-review locked baseline decisions in the design doc, but the repo has no standalone DESIGN.md yet.

**Effort:** S
**Priority:** P1
**Depends on:** None

### Generate and Approve Screen Mockups When Designer Binary Is Available

**What:** Generate visual mockups for Free and Pro screens and record approved references in `~/.gstack/projects/.../designs/`.

**Why:** Reduces implementation ambiguity and catches visual slop before frontend coding.

**Context:** Current review ran text-only because `DESIGN_NOT_AVAILABLE`; mockup pass is deferred until tool setup is complete.

**Effort:** M
**Priority:** P1
**Depends on:** gstack design binary setup

