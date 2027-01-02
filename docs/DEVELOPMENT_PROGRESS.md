# Section 4D.1 · private performance pilot · 1 January 2027

[Issue 34](https://github.com/GurtajOthi/GloryXI/issues/34) under #19. Branch feature/performance-pilot from ac29858. [Commands and findings](PERFORMANCE.md). Preserve .private-data/performance and the reviewed roster ef812f009a0c. Active snapshot da62d17c2b0f3ea035a7887fbcfd0d624d3500374746ba01d4254ba50c940f2d. Offline validation and rollback exercised. 125 people, 253 domestic fixtures, 1,496 appearances, one held exposure. 730 new requests, 12,786 remaining at last observation. No additional acquisition needed. Recheck the resumed match, keeper attribution, sparse denominators and rights. Keep #19 and #34 open. Wait for separate 4D.2 authorization.

# 4C.3 · reconciliation and offline fit review

[PR #33](https://github.com/GurtajOthi/GloryXI/pull/33) from feature/squad-reconciliation on 0a41aaf. [Current results and exact recovery commands](SQUAD_RECONCILIATION.md). Current local checkpoint ef812f009a0c, 2,641 identities, 2,593 supported members, 2,286 local fits. Dry run, staging replay and rollback checked. Keep #18, #26, #28, #30 and #32 open. Preserve ignored inputs. No production change. Wait for separate 4D authorization.

# 4C.3 · 1 January 2027 UTC

Issue #32 on feature/squad-reconciliation, base 0a41aaf. Original modern store copied and compared under .private-data/pre-4c3. Run pnpm review:squads to reproduce all baseline counts from SQL and cached files. No discrepancy. Shortage frequencies count formations containing a gap once per role.

# 4C.2 · batch F · 1 January 2027 UTC

[PR #31](https://github.com/GurtajOthi/GloryXI/pull/31) against 414ae01. Run pnpm squads --validate then --report on the existing store. Final local checkpoint 3bc199f01014 supersedes batch estimates below. Repeated offline runs matched. 96 clubs, 2,426 supported memberships, 2,094 local roles, 287/1,056 layouts. No publication. See [evidence and recovery](SQUADS.md). Continue official checks for 239 membership and 332 role holds, audit derived positions and obtain rights. Keep #18, #26, #28 and #30 open. Preserve all caches and review decisions. No 4D without authorization.

# Development progress

## Section 1 · 2026-12-27

- Created public GurtajOthi/PerfectXI on main. GitHub confirmed the verified noreply identity on the initial commit 8ea792d.
- Added the application shell, toolchain and lockfile in b512a4f. Added unit and browser smoke tests and CI in 5bc21ec. [Initial CI](https://github.com/GurtajOthi/PerfectXI/actions/runs/52067064637) passed.
- Published the roadmap, architecture, product requirements and contribution guidance in 18abf0f. All 13 sections have milestones and issues. The owner project has a six-column board.
- Verified frozen install, type generation, strict type checking, lint, format, Vitest, production build and both Chrome viewport tests. Reviewed tracked files and scanned history for common credential patterns. GitHub reported zero secret alerts at the checkpoint.
- [PR #13](https://github.com/GurtajOthi/PerfectXI/pull/13) tracks the merge. [Main CI](https://github.com/GurtajOthi/PerfectXI/actions/workflows/ci.yml?query=branch%3Amain) records the post-merge result. No Section 2 implementation.
- Fixed Vitest module loading in 23c8c22. PR #13 merged as 63c7966. Main CI passed and the production server returned HTTP 200 with all expected text. Section 1 is closed.

## Section 2

Guest reference review complete. Working name changed to GloryXI. Repository and remote remain PerfectXI.

- Added formation geometry, setup controls and storage validation.
- Connected navigation, Road to Glory, pitch preview, settings and help. First Chrome review identified short-screen and goalkeeper spacing issues.
- Second review adjusted the keeper, compressed short screens and kept selected options stable. Playwright passed eight cases including 40 formation and viewport combinations.
- Verified frozen install, typecheck, lint, formatting, eight unit cases and production build on 04f8cbd. [PR #15](https://github.com/GurtajOthi/PerfectXI/pull/15) tracks the standard merge and CI.

## Section 3

- Implemented pure formation definitions, assignment validation, atomic swaps, deterministic matching and versioned recovery. UI integration and browser verification follow.
- Wired eleven layouts to the existing pitch, card display, local recovery and a development-only roster at /?squad=lab. Initial Chrome review caught and corrected collapsed card grid sizing.
- Verified all 176 viewport, formation and fill combinations. Fixed overlap for holding midfielders. Production smoke check confirmed that the lab flag is ignored and executable bundles exclude preview controls.
- Local verification at 570a573 passed frozen installation, strict types, lint, format, 33 unit cases, 20 Playwright cases and production build. Chrome confirmed that the production lab URL exposed no fixture tools. [PR #16](https://github.com/GurtajOthi/PerfectXI/pull/16) tracks delivery to main.

## Section 4A · Modern Mode

- Verified PR #16 and main at e5b6353. Replaced the historical-first roadmap with current squads for Modern. Provider rights and live free-season entitlement remain open.
- Local PostgreSQL migration tested in PGlite. Twelve synthetic integration cases verified constraints, transfers, snapshot history and publication guards.
- Provider contracts and normalization tested with synthetic sources. Storage and review rules documented. Research write-up and final checks pending.
- Counted 96 clubs and 14 promotions. Checked 15 names against five Wikidata queries. No licensed complete roster feed confirmed. See DATA_SOURCES.md and DATA_PROVIDER_COMPARISON.md.
- Checkpoint 452e48e. Frozen install, typecheck, lint, format, 74 Vitest cases including 15 database cases, 20 Playwright Chrome cases and production build passed locally. [PR #23](https://github.com/GurtajOthi/PerfectXI/pull/23) tracks merge and CI. No 4B import.

## Section 4B · 27 December 2026

- Verified main 14f380f. The existing PerfectXI remote resolves to GurtajOthi/GloryXI. No rename or remote edit performed. Rechecked ten pinned fixture files and official promotions. Centralized competitions and updated Modern setup. Asset review tracked in #24.
- Adapter verified 192 competition memberships over two seasons, 110 distinct identities, 96 current. Reviewed club names and colours individually. PR #25 open.
- Local clubs-2026-27-v1 committed twice with one snapshot, 110 identities and 192 memberships. Integration test revoked final source permission to verify transaction rollback.
- Built original shirts, marks, fallback resolver and dev-only /dev/clubs. Reviewed Chrome screenshots of five collections and refined mobile controls and typography. Passed 98 Vitest and 22 Chrome tests and production bundle check.
- Verified code c012393 and green PR checks. Production Chrome returned 200 on / and 404 on /dev/clubs. Four explorer views checked at 11 widths from 320 to 1440 px. See [PR #25](https://github.com/GurtajOthi/GloryXI/pull/25) for merge and final checks. Stop before 4C.

## Section 4C.1 · 28 December 2026 UTC

- Verified PR #25 and 11d209b. All five clubs found by permanent ID. No authorized football key found. Zero private API requests. Issue #26 is the pilot under #18. No expansion.
- Acquired five first-team tables covering 137 candidates. Linked biography lookups checkpoint individually in ignored storage. Detailed position labels normalized without broad defaults.
- Reviewed five live official lists and 135 Wikidata links. 137 rows, 135 identities, 131 listing checks, 85 matched roles at first pass. Repeated pilot import and isolated ARS and SERIEA dry runs passed. No game publication.
- Two independently keyed profiles now have birth evidence. Repeated imports confirmed 137 current observations, 137 canonical IDs, 133 membership checks and 86 position-qualified candidates. No dated registrations. Five current batches and two retained revisions. Chrome screenshots checked across nine widths. 126 Vitest tests passed. Two concurrent browser tests timed out, serial rerun pending.
- Final local verification at 5c53727 passed frozen install, type checks, lint, format, 126 Vitest tests, build and production isolation. Serial Chrome rerun passed all 24 tests with one worker and a 90s timeout. Production served / with 200 and both development explorers with 404. Local evidence report checked for five groups and 137 rows. [PR #27](https://github.com/GurtajOthi/GloryXI/pull/27) tracks the merge. See [remaining review](PLAYER_PILOT.md). Do not expand.

## Section 4C.1B · 29 December 2026 UTC

- Confirmed 8502330 and main CI. Backed up both ignored pilot and database under .private-data/pre-1b. Compared both copies. No refresh.
- #28 covers five clubs only. Public PitchAPI catalogue returned 77 leagues. The played match list required authentication. Added conservative role suggestions, formation gaps and nullable sample aggregation. 128 tests passed.
- Authorized key loaded privately. Authenticated sample completed across all five leagues and both seasons. 20 full and 15 additional lineup/stat checks. 150 cached resources after one parser retry. Last observed quota 14,849/15,000. Replay via `pnpm pitch --positions --dry-run` offline. No permissions inferred. Working PR #29. 131 tests passed.
- 630 appearances across 20 complete samples. 20 reviewed mappings linked twice with no duplicates. Synthetic conflicting links rolled back. Additional 15 matches used only for role evidence. Private position decisions moved 46 holds to accepted, leaving five holds. Replayed pilot twice. Desktop and mobile Chrome passed 24 tests.
- Completed upcoming check, 998 excluded. Final quota header 14,844. 155 cached resources. Code 745e646 passed frozen install, typecheck, lint, Prettier, 132 Vitest tests, build and isolation. 24 Playwright passes on the same UI. Production Chrome returned 200 for home and 404 for both development routes. [PR #29](https://github.com/GurtajOthi/GloryXI/pull/29) tracks merge. No public release or rollout.

## Section 4C.2 · 1 January 2027 UTC

- Verified 414ae01 and green main. Created issue #30 under #18 and compared private backups of the pilot, database and PitchAPI cache. Revisited the five holds and 13 extras. Senior listing plus new competitive evidence qualifies a youth player. A reserve-only listing cannot qualify them alone.

Batch A · eng-1 · a122ae45fe · 554 observations, 514 supported memberships, 452 local role matches, 102 excluded or pending. Private only.

Batch B · esp-1 · a93b5ba3d4 · 546 observations, 497 supported memberships, 444 local role matches, 102 excluded or pending. Private only.

Batch C · ita-1 · 50463fbb67 · 573 observations, 545 supported memberships, 475 local role matches, 98 excluded or pending. Private only.

Batch D · deu-1 · eee6cdb9de · 514 observations, 462 supported memberships, 392 local role matches, 122 excluded or pending. Private only.

Batch E · fra-1 · 97f53ecca7 · 481 observations, 435 supported memberships, 362 local role matches, 119 excluded or pending. Private only.

Local verification · frozen install, types, lint, formatting, 141 Vitest and 24 Playwright tests passed. Production build and isolation passed. Both dev routes returned 404 in production.

## Domestic season · 4D.2

[4D.2 runbook](SEASON_PERFORMANCE.md) covers all five private batches. Restored the pre-overlay revision and reproduced the final head offline. Local checks passed including 155 tests and 28 browser cases. Keep #19, #34 and #36 open for evidence and permission follow-up.

## 4D.3 · [Historical domestic evidence](HISTORICAL_PERFORMANCE.md)

Completed private previous-season acquisition, alias review, immutable rollback, window exports and Squad Room comparisons under #38. 1,752 fixtures and 54,336 historical appearances. Local frozen install, typecheck, lint, format, 165 tests, build, production isolation and 30 browser cases passed. Verification and rights follow-up remain open.

## Section 4E

Section 4E · issue #20. [Offline analysis and recovery](NORMALIZATION.md). 1,896 distinct members with 63,776 midranks. Reviewed 149 fields, seven forecast targets and two seasons. Verified rollback and identical replay. Local frozen install, TypeScript, ESLint, Prettier, 166 Vitest, six Python, 32 desktop/mobile Playwright, build and production isolation passed. No acquisition, public data or GXR scores. 4F awaits instruction.

## Section 4F

Section 4F · #21. [Private manual XI](PRIVATE_BUILDER.md). Reviewed versions across all 96 clubs. Verified strict formation completion, individual profiles, recovery and production isolation. No publication, live provider calls or automated updates.
