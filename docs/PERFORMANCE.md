# Private statistics pilot · 4D.1

[Issue 34](https://github.com/GurtajOthi/GloryXI/issues/34) under [19](https://github.com/GurtajOthi/GloryXI/issues/19). Domestic fixtures only. Frozen 1 January 2027 at 07:00 UTC against the existing results and appearance ledgers. Later retrieval times describe observations, not later matches. No publication decision, rating or change to gameplay.

## Reproduce on the authorized machine

Keep .private-data private, including reports. Python 3.10+ standard library and the repository Node tools suffice. Start with the reviewed directory ef812f009a0c… copied from modern/checkpoints into .private-data/performance, the original Pitch caches and five modern ledgers. The original store is read only. Never replace a reviewed directory in place. Public CI runs synthetic tests only.

```sh
export PATH="$PWD/.git/tools:$PATH"
python3 scripts/performance/select.py
pnpm stats --dry-run
pnpm stats
pnpm stats --validate
python3 scripts/performance/report.py
pnpm stats --league eng-1
pnpm stats --club c024
pnpm stats --player <permanent-id>
pnpm stats --rollback <full-digest>
pnpm dev --hostname 127.0.0.1
```

Open [Squad Room](http://127.0.0.1:3000/dev/players), choose Performance pilot and select a player. Current domestic only. Select the match club for transfers. Prior-season rows remain in private reports. The filter commands write selection.json with matching rows, leaving the head alone. Run pnpm stats to recalculate the complete pilot from disk. Dry-run stages and rolls back. The validate command checks the reproduced hash, store, counts and explorer pointer. A rollback regenerates the local view from an intact prior archive. Replay after interruption between SQL commit and file export. Do not use two writers.

Only for missing resources, use PITCH_BUDGET=25 pnpm stats:fetch players, substituting advanced/players, shots, lineups or events as needed. Default zero, maximum 150 attempts per invocation including retries. Inspect the most recent private quota before resuming. Use one endpoint per command, keep the reserve, never refresh a valid cache. Each completed resource is atomically stored and shared by both teams. A failed acquisition leaves the previous explorer intact. Corrected results require a separately preserved cache revision and a new reviewed plan, never editing original evidence.

## Selection and evidence

From 1,847 candidates select 25 per league, targeting three current clubs each, rare roles first, then low-minute and regular starters and transfer evidence. All 15 supported roles appear. Includes 21 keepers, only one LWB. This stratified sample intentionally overrepresents some roles. The pilot matches every selected player, team and fixture in the reviewed current participation ledgers. Unreported or absent upstream appearances remain possible.

| Domestic league | Current fixtures | Current appearances | Prior fixtures | Prior appearances |
| --------------- | ---------------: | ------------------: | -------------: | ----------------: |
| England         |               51 |                 270 |             24 |               164 |
| Spain           |               49 |                 270 |              1 |                 7 |
| Italy           |               45 |                 269 |              1 |                 4 |
| Germany         |               39 |                 242 |              1 |                 9 |
| France          |               41 |                 256 |              1 |                 5 |

125 people, 16 represented clubs including an earlier spell, 39 people also in the prior checks. Previous samples are incomplete and heavily England-weighted. A longer control provides three observations over 1,800 minutes. Do not extrapolate these totals to entire seasons.

## Clocks and keeper policy

Count a confirmed starter or documented entry once. Exclude 440 unused listings. Never substitute advanced minutes for basic. Zero minutes still count as an appearance with no standalone rate. Require finished status, valid season, score and timestamp, confirmed lineups and matching teams. Do not multiply cards into exposure or equate a dismissal in added time to a complete clean sheet.

1,442 of 1,492 paired clocks disagree, four advanced rows missing. Of 747 full appearances 741 advanced clocks exceed regulation. 347 of 407 exiting starters are one minute lower on advanced. Basic clocks equal the regulation reconstruction on 1,381 appearances and differ by one on 114. Added time and boundary rounding are plausible. Effective time and exact provider conventions are unconfirmed. One [suspended match](https://www.athletic-club.eus/equipos/athletic-club/2026-27/liga/partidos/rayo-vallecano-vs-athletic-club/1_8579/alineaciones/) has conflicting stints. Withhold that exposure and full per-90 rates while retaining both clocks. Check other fixtures against [Premier League](https://www.premierleague.com/en/news/4764154/report), [Barcelona](https://www.fcbarcelona.com/en/matches/138443/fc-barcelona-real-sociedad-la-liga-2026-2027), [Serie A](https://www.legaseriea.it/serie-a/news/genoa-udinese-0-2-i-friulani-lasciano-lultimo-posto), [Bundesliga](https://www.bundesliga.com/en/bundesliga/news/rb-leipzig-borussia-dortmund-match-report-highlights-matchday-14-40498) and [Le Havre](https://hac.football/fr/matchs/af8fksd758d961cklgie5sufo). No independent model replication.

227 specialist keeper appearances, 217 uninterrupted starts of 90 minutes, 68 clean sheets by that strict definition. For positive shot exposure, match opposing on-target saves and goals by keeper ID and require agreement with individual saves and concessions. Exclude own goals from shot attribution and reject unreconciled lines. 197 appearances qualify, 574 saves on 850 matched opportunities. Partial matches use individual evidence only. Never give full-team concessions to both keepers. A separate outfield save remains outside specialist analysis. Six penalty saves and 20 linked penalty attempts do not validate a denominator including misses. Exclude shootouts. [Field rules](STATISTICS_DICTIONARY.md).

## Measured workload and planning

730 new authenticated reads, 545 cache hits including ten schedules. Last observed 12,786/15,000. First to last acquisition timestamp 293 seconds including work between batches. New cache 33 MiB, local PostgreSQL-compatible store 78 MiB including runtime and multiple revisions, latest archive 6.6 MiB. One local replay measured 325 ms parsing and aggregating, 682 ms through snapshot creation. Validate took 651 ms in another run. No production timing promise.

Allow five endpoints per match plus schedules and retries. For the 764-fixture cutoff 3,820 reads cold, 1,617 additional across the 539 remaining fixtures with cached sheets and events. Verify actual cache keys first. A complete 1,752-match previous season needs 8,760 cold. Both workloads fit nominal free quota before retries but schedule across days and preserve reserve. Weekly 48-match round about 240 reads, daily five schedule checks plus five per new match. Transfers primarily require mapping review, plus missing prior fixtures at five apiece. A hypothetical 189 European games add 945 requests in a separate competition.

At observed payload mix approximately 0.11 GiB for 764 matches and 0.26 GiB for 1,752 at five reads per game. A 31-player average per match at observed snapshot density suggests about 105 MiB and 240 MiB of normalized archives before indexes, backups and corrections. Network mix, storage compression and hosting costs vary. Local provider, database and hosting expenditure zero. No production hosting, bandwidth or licence quote. No external requests during gameplay.

## Domestic season · 4D.2

Use the [season runbook](SEASON_PERFORMANCE.md) for all five leagues. Open /dev/players and select Season stats, then inspect one player and pin to compare with another. Compare like scopes and complete fields only. The pilot remains available independently.

## 4D.3 · [Historical domestic evidence](HISTORICAL_PERFORMANCE.md)

The dev Squad Room loads two profiles on demand when the pinned digests match. Current kit and registered role are identity context. Match clubs appear separately. Use the period control to compare seasons, recent games or calendar days. No API calls during play.
