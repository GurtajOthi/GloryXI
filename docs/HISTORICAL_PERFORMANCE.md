# 4D.3 · Domestic history and recent form

[Issue 38](https://github.com/GurtajOthi/GloryXI/issues/38) extends the [current-season runbook](SEASON_PERFORMANCE.md). Private research only. Existing roster decisions remain authoritative for Modern Mode.

## Scope and recovery

The reviewed roster starts ef812f009a0c. The current season starts 616eb42b0011. Verify the full current head with `pnpm season --validate` and keep separate copies of these two directories from .private-data/season under .private-data/prior. Preserve the original caches, roster evidence, reviewed aliases.json and history batches together. No migration of the active season is necessary.

Run serially from the repository root with the pinned Node and pnpm versions. Python reporting uses the standard library.

```sh
pnpm prior:fetch
# Only if a league has missing resources and quota permits
PITCH_BUDGET=150 pnpm prior:fetch eng-1
pnpm prior:batch eng-1
# Repeat for esp-1, ita-1, deu-1 and fra-1, then validate the union
pnpm prior:batch
pnpm prior --dry-run
pnpm prior
pnpm prior --validate
pnpm prior --player "$PLAYER_UUID"
pnpm prior --club c097
pnpm prior --league fra-1
pnpm prior --rollback "$HISTORY_DIGEST"
pnpm prior
```

The first command scans local resources. Each network invocation is capped at 150 attempts including retries. Consult access.ndjson and failures.ndjson between batches. Repeating a league fetch requests missing files only. A mismatched or malformed file requires quarantine and inspection. Stop on unexpected quota headers or low reserve. No game session contacts the provider. The committed scripts cannot reconstruct restricted inputs in a public checkout.

A finished schedule must contain exactly one match per ordered pair, unique fixture IDs, valid elapsed timestamps and results, correct permanent club associations and the expected participants. Cross-check the historical membership set against the existing OpenFootball catalogue. Include 14 former clubs and exclude their 14 promoted replacements from this observation. Never replace current records with these historical clubs.

Batches pin the schedule, source digests and timestamps, provider decisions, linked and held rows and unused benches. History runs against a separate PGlite database. Rollback points only to a reproducible prior revision. Re-run interrupted SQL and projection stages to finish the missing files. The head moves only after the transaction and profile verification. The dev reader requires the paired current digest. Keep both observations pinned for reproducibility.

## Identity and statistical evidence

Require the existing provider key and a corroborating spelling, including roster aliases, normalized diacritics and ordered shortened full names. Quarantine key conflicts. Exceptional spelling reviews require an explicit player, provider key, historical club, name, review date and source. Do not infer a departure, youth status or a loan from missing observations. Match club, current membership, previous appearances and publication are separate. Match rows without a stable canonical identity stay in private evidence files outside the linked SQL aggregates.

Use the [same statistical rules](STATISTICS_DICTIONARY.md) on both seasons. Retain incompatible or incomplete fields separately. Passing and duel success divide summed successes by matching attempts. Matched target events gate save rates. Never sum two seasons into one season total. Projection filters exclude provider ratings and physical tracking. Calendar exposure remains basic regulation minutes. The starting-grid diagnostic covers only explicitly supported shape/slot pairs and never establishes full-match tactical minutes.

## Private exports

```sh
python3 scripts/season/report.py --previous
pnpm prior:form
python3 scripts/prior/audit.py
python3 scripts/prior/weighting.py
node scripts/prior/roles.mts
# Separate retrospective replay
pnpm prior:form 2026-11-30
```

Outputs are under the selected private revision in reports. Use the match catalogue for all provider observations, players and spells for confirmed links, identity for unmatched histories, schema for field presence and trends for paired changes. Keep the original 4D.2 report for comparison. The additional shot-quality diagnostic prices non-penalty attempts only when the reconciled attributed feed has a known situation and price on each shot. A blank stays unknown.

## Recent form

Windows close at the end of an inclusive UTC date. The frozen current observation includes only fixtures completed by 07:00 UTC on 1 January 2027. Earlier replay uses the match date and the frozen corrected evidence. It does not reconstruct what the provider had published at an earlier intraday timestamp. No future fixtures enter a window. Compare the last three, five or ten player appearances across eligible spells, or the preceding five, separately from the team's last five fixtures. For 30, 60 and 90 days include the cutoff and the preceding N−1 dates. Team absences carry no reason. An unavailable game is never a zero-performance game.

The current training block excludes its own latest five. When fewer than six current appearances exist, do not use a three-block comparison. The recent display may span seasons after long absences. Every window retains fixture IDs, counts, timed exposure, matching opportunities, coverage and both snapshot references. Under 450 minutes is a descriptive warning. It does not establish that 450 minutes is sufficient. Compare totals, per-90s and opportunity rates separately. Incomplete comparisons are suppressed.

## Weighting study

Hold out December 2026 and use earlier results only. Require a previous observation, at least six current appearances before December, positive opportunities in each block and a measurable holdout. Compare current only, the proposed 30/55/15 split, matched minutes, pooled opportunities, adaptive reliance on current exposure, 120-day half-life decay and partial pooling toward a historical starting-role mean. Unknown roles use the training cohort. The adaptive current share reaches one at ten times the holdout volume threshold. Pooling adds three threshold units of prior evidence. These are research hypotheses. Report mean absolute error and RMSE per player. Selection favors returning regulars. Team changes, opponent strength and game state are uncontrolled.

## Results at the frozen cutoff

| League  | Fixtures | Provider IDs | Linked people | Observed apps | Linked apps | Unused | Accepted advanced |
| ------- | -------: | -----------: | ------------: | ------------: | ----------: | -----: | ----------------: |
| England |      380 |          537 |           390 |         11492 |        9433 |   3697 |             11438 |
| Spain   |      380 |          600 |           376 |         11952 |        8859 |   4989 |             11915 |
| Italy   |      380 |          586 |           383 |         11928 |        8938 |   5844 |             11886 |
| Germany |      306 |          499 |           327 |          9555 |        7084 |   2663 |              9498 |
| France  |      306 |          551 |           333 |          9409 |        6616 |   2796 |              9334 |

After cross-league deduplication, 2,691 previous provider IDs, 1,752 linked and 939 held. 1,513 meet the existing core gate. St. Pauli's 24 observed players have no confirmed current link. Of 2,593 accepted members, 1,670 have evidence both years, 81 previous only, 577 current only and 265 neither. Of 404 at promoted clubs, 81 have supported prior evidence. 152 of 233 current loan flags have prior observations. No absence implies a specific cause.

The [catalogue](https://pitchapi.dev/leagues) lists tier-two archives in all five countries plus the Eredivisie, MLS and Saudi Pro League. This is advertised scope. No authenticated outside-competition games were added. A public catalogue request returned 401. Keep any future tier-two sample separate and validate alignment, schedules, rights and confidence before attempting context adjustments. Academy involvement and returns from injury require separate evidence.

[FC Nantes](https://www.fcnantes.com/articles/article2809.php?num=49200) confirms the interruption at 22 minutes and the [league ruling](https://www.lfp.fr/article/commission-de-discipline-les-decisions-du-27-mai-2026) ratified 0–0. Count the 22 starters at basic exposure, flag the advanced clock and suppress advanced inputs for this fixture. Remaining historical exposure holds dropped from 46 to 24. The current review queues stay frozen. There were 139 historical shot count conflicts, 136 games held from reconstruction, 483 specialist keeper rows without matched positive opportunities and 10 keeper boundary flags. Missing shot observations fell from 25,969 to 2,012 through same-provider corroboration. Neither omitted xG nor missing dribbles are zeros.

## Resources and scaling

140 cached plus 8,620 missing resources. 8,632 authenticated attempts, 8,621 logged HTTP 200 responses including one interrupted body, 12 failures at acquisition level recovered in later passes. Header movement 11,159 to 2,536 implies 8,623 quota units. Elapsed 2,533 seconds including interruptions. No paid services. Raw referenced historical files 252.2 MiB against 117.3 current. Three historical revisions occupied about 683 MiB SQL relations including indexes, about 941 MiB on disk including WAL. Current store about 381 MiB. Historical profiles 105 MiB per revision, current 63 MiB. Person and date index used, local 100-profile query sample around 1.8 ms median and 3.6 ms p95. Warm replay 6.5 s and validation 5.9 s. Single local browser sample 462 ms first visible and 165–189 ms search to profile.

At five calls per fixture allow 8,760 plus discovery for another full season if entitled, 4,940 to finish the current frozen schedule, 240 per typical round, ten for a fresh daily schedule sweep and 945 for a hypothetical 189 European fixtures. Club changes use the existing identity ledger, with manual exceptions. At current densities two full seasons would need roughly 500–540 MiB of raw responses and additional revision storage. Reference immutable evidence by digest when designing rating snapshots. Avoid full copies per weekly update.
