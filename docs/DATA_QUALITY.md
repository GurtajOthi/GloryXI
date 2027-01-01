# Import checks

See [4C.3 recovery and evidence](SQUAD_RECONCILIATION.md) before replaying the earlier importer.

The [TypeScript boundary](../src/server/data/normalize.ts) and [database](DATABASE.md) provide initial safeguards. Keep failed batches private and retain the previous approved snapshot.

| Condition                                                                  | Handling                                                                                                                                                                                                    |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Missing fields, unapproved storage, malformed date or unknown provider key | Reject. Resolve new mappings explicitly. Preserve accents and all reported nationalities.                                                                                                                   |
| Duplicate person or conflicting IDs                                        | Primary and mapping keys reject collisions. Review similar names with DOB, provider history and club evidence. Never auto-merge by spelling.                                                                |
| Broad or conflicting role                                                  | Return review. Record source key, reason, evidence, reviewer and resolution privately. Verify season-specific primary and secondary roles against Section 3 before release. Never infer CM from midfielder. |
| Overlap, duplicate active spell, bad references                            | Reject transaction. Check both clubs, effective date, loan and return before retry. Require a current playing registration for publication.                                                                 |
| Missing totals                                                             | Preserve null. Only explicit zero counts as zero. Reject negative and fractional counts, excess starts or clean sheets and minutes with zero appearances.                                                   |
| Unverified source, role or inactive membership                             | Block publication. Missing imagery uses original art.                                                                                                                                                       |

Before setting verified, independently reconcile expected clubs and senior squads against dated evidence, confirm missing players, promotions, departures and youth eligibility, compare deltas, check role combinations, minutes against match context and advanced metric ranges. Inspect each display field and statistic for rights and attribution. These coverage, cross-source deduplication and semantic checks remain manual until 4E. SQL cannot detect an entirely omitted player, an incorrect source assertion or arbitrary data hidden in JSON.

## Club release gate

Run `pnpm clubs --fetch --dry-run` before approving a new revision. Validate both fixture sets, domestic counts, season names, promotion totals, unique keys, country mapping, searchable aliases, unique three-letter codes, original colours, pattern vocabulary and references. Check evidence links and rights manually. Offline reruns trust the checked-in release. Integration coverage includes repeated writes and rollback after revoking permission on the final source. Reject unexpected participants even when totals still match.

## Candidate review

Use [the pilot comparison](PLAYER_PILOT.md) to distinguish listed players, role checks and formal registrations. Check private reports for missing shirt numbers, conflicts and unresolved roles. Publication remains blocked for all pilot batches.

See [private season review](SQUADS.md) for the 4C.2 membership gates, youth policy, role tiers and reconciliation counts. A local eligibility flag authorizes diagnostics only. Verify official coverage, ambiguous sheet links and permission separately.

## Performance quality

[4D.1](PERFORMANCE.md) compares every pilot appearance against the frozen ledger. Quarantine ambiguous clocks, never assign a partial keeper a full clean sheet and keep source-specific denominators. [Statistical dictionary](STATISTICS_DICTIONARY.md).

## Domestic season · 4D.2

Require unique shots, valid attribution, matching goal events and score, compatible shooter counts and non-own goals. For positive timed participation with passing evidence, explicit zero goals, no attempts and no contrary shooting value, mark omitted attempts and on-target counts as corroborated zeros. This uses related feeds and cannot detect common omissions. Outfield coverage rose from 11,523 to 21,096 of 22,382. Hold reconstruction for 89 matches. Flag 92 count disagreements. Preserve 17 exposure exceptions (11 larger disagreements, four missing and two resumed stints). Keep advanced clocks separate. Nine keeper boundary warnings require review. See [audit](SEASON_PERFORMANCE.md).

## 4D.3 · [Historical domestic evidence](HISTORICAL_PERFORMANCE.md)

Provider ID plus spelling evidence is required across seasons. Retain reviewed aliases with source and historical club. No roster edits. All 96 former participants have evidence, even when none link. Preserve unknown exposure and hold non-comparable clocks in interrupted fixtures.

## Section 4E

[4E audit](NORMALIZATION.md) preserved 78,260 appearances. Do not add overlapping exception counts. 13,752 appearance rows lack permanent linkage, 41 lack valid exposure, 231 have shot discrepancies and 711 specialist rows lack a matched denominator. No automatic identity or time repairs. Exclude affected pairs, retain other evidence. Membership, positional readiness, statistical evidence, future gameplay, publication and commercial permissions remain independent. No public normalized export. Private data rights remain open.
