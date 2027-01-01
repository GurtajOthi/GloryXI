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
