# Domestic season replay · 4D.2

[Tracking](https://github.com/GurtajOthi/GloryXI/issues/36) · [Pilot](PERFORMANCE.md) · [Dictionary](STATISTICS_DICTIONARY.md)

## Observation

The 2026/27 domestic window ends 1 January 2027 at 07:00 UTC. The later played/upcoming schedule check found the same 764 finals and 988 unplayed fixtures. No new revision for schedule changes was needed. Fixture summaries come from schedules. Each completed fixture has one set of lineups, events, basic players, advanced players and shots for both sides. Only completed, scored, elapsed fixtures qualify. Hold future, suspended, abandoned, postponed and cancelled games. A resumed final can still have unreliable individual clocks. Preserve old files and compare IDs, time and score before accepting corrections in a new dated workspace. The schedule delta is a review aid. Recheck removed fixtures and changes to individual events separately.

| League  | Teams | Finals / schedule | Provider IDs | Linked people | Linked / observed appearances | Unused | Advanced lines |
| ------- | ----: | ----------------: | -----------: | ------------: | ----------------------------: | -----: | -------------: |
| England |    20 |         180 / 380 |          478 |           475 |                   5544 / 5550 |   1648 |           5516 |
| Spain   |    20 |         172 / 380 |          509 |           465 |                   5300 / 5440 |   2383 |           5431 |
| Italy   |    20 |         160 / 380 |          515 |           492 |                   5017 / 5072 |   2569 |           5059 |
| Germany |    18 |         126 / 306 |          439 |           426 |                   3912 / 3937 |   1102 |           3895 |
| France  |    18 |         126 / 306 |          447 |           411 |                   3805 / 3925 |   1112 |           3912 |

Deduplicate across leagues. There are 2,368 provider identities, 2,249 linked with at least one positive exposure and completed-pass observation, 119 unmatched with 346 appearances held outside aggregates. Separately 346 of 2,593 accepted members have no linked domestic game. Missing links and no playing time can look alike. Keep all roster decisions intact. Three private, single-club identity overlays add 37 appearances via official listings and repeated matching name, club and number. Require an unclaimed ID and unambiguous ledger history. Keep original shirt discrepancies available for review. Preserve the match club for 53 historical rows and split 34 multi-club histories before combining. Never infer registration from minutes.

Core completeness requires accepted minutes, advanced actions and pass completions on every appearance and no flagged shot-count disagreement. 2,072 meet it, including 1,701 of 1,847 conservative candidates. All candidates link. This test leaves individual metrics subject to their own coverage gates. No player is cleared for publication.

## Local runbook

Requires the ignored 4C.3 and 4D.1 copies under .private-data/season, original caches, modern observation ledger and reviewed links.json. Back up the whole private tree with the database closed. Public CI uses synthetic evidence only.

```sh
pnpm season:fetch
# Only on missing resources, with local credentials
PITCH_BUDGET=10 pnpm season:fetch schedules
PITCH_BUDGET=140 pnpm season:fetch eng-1
# Repeat missing-only calls with esp-1, ita-1, deu-1 and fra-1
pnpm season:batch eng-1
pnpm season:batch
pnpm season --dry-run
pnpm season
pnpm season --validate
python3 scripts/season/report.py
pnpm season --club c024
pnpm season --league eng-1
pnpm season --player "$PLAYER_UUID"
pnpm season --rollback "$OLD_DIGEST"
pnpm season
```

Run serially. Resume missing requests by repeating the league command after checking access.ndjson and failures.ndjson. Invalid resources need isolation and comparison against the last known hash before replacement. Never overwrite valid cached evidence. Schedule calls use the local cache once acquired. The --updated fetch option can inspect a changed schedule, while batch processing stays pinned to the original date. A future observation needs a separate cutoff, paths and reviewed manifests.

Rebuild a single league or all five from disk. Missing match resources stop promotion. Individual sparse fields remain optional. Filtered runs write selection.json without moving head. Run unfiltered to recompute all aggregates. An interrupted transaction rolls back. If projection stops after commit, rerun to finish the files before the atomic head switch. Restore damaged projections from backup or move damaged files aside and regenerate. Validation replays resource and batch hashes, SQL counts, revision index and individual profiles. Rollback selects previously stored batches without network access. Reapplying current batches restores the latest head. The Python 3 report reads the active revision and writes private CSVs and newline-delimited JSON under its reports directory. Keep exports local.

## Measured operating envelope

2,203 cached and 1,617 new match resources (exact pilot projection), plus ten schedule requests. All 1,627 returned 200 in about 246 seconds. No retries. Last quota reading 11,159 of 15,000 at 19:18 UTC. Six workers, spaced starts, existing command cap and stop below 2,500 remaining. Measured raw match files 117.3 MiB, new cache about 79 MiB. Two local SQL revisions occupied about 383 MiB including indexes and logs. Allow another roughly 63 MiB for profiles per comparable revision plus reports and changed batches. Warm reconstruction took 2.0 s and replay 3.3 s including projections, verification 5.2 s. Local Chrome first visible 454 ms and search through profile 144–169 ms in a single run.

At unchanged endpoints budget five calls per new game. Remaining 988 games cost 4,940 calls. A cold 1,752-game season costs 8,760 plus schedules, less up to 140 calls for 28 reusable prior games. A 48-match round costs 240 plus ten for each fresh daily schedule check. Transfers reuse match data but need identity checks. A hypothetical 189 European fixtures adds 945 plus discovery. No prior or European season job ran. All processing and hosting were local with no spend. Licensing costs remain unknown.
