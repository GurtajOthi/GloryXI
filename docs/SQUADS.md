# Private squad review · 2026/27

See [4C.3 recovery and evidence](SQUAD_RECONCILIATION.md) before replaying the earlier importer.

[Issue 30](https://github.com/GurtajOthi/GloryXI/issues/30) tracks coverage independently of code delivery. No production publication or live gameplay calls. Keep the original pilot and Pitch cache intact. The private 4C.2 working directory is `.private-data/modern/`. The original stores have a separate pre-4c2 backup. Use one writer at a time.

## Offline review

Run from the repository root with Node 24 and frozen dependencies.

```sh
pnpm squads --league eng-1 --dry-run
pnpm squads --league eng-1
pnpm squads --club ARS
pnpm squads --resume
pnpm squads --all
pnpm squads --validate
pnpm squads --report
pnpm squads --rollback <full-checkpoint-id>
```

Commit one league in order eng-1, esp-1, ita-1, deu-1, fra-1. Resume selects missing clubs. Use --all for cross-league reconciliation after edits. The report rebuilds derived exports from SQL after an interruption. Dry runs roll back the staging transaction. Rollback selects a historical review without deleting new keys or prior states. Check latest.json and checkpoints/ for private catalogue, exception queue, position matrix, club summary and formation gaps. Inspect [Squad Room](http://127.0.0.1:3000/dev/players) with the dev server bound to loopback.

## Inputs

Only with permitted local access, use these examples for missing caches. Keep .env.local private. Never run acquisition from CI or client code.

```sh
node scripts/squads/fetch.mjs --league eng-1 --budget 75
node scripts/squads/wikidata.mts 40
PITCH_BUDGET=150 node --env-file=.env.local scripts/squads/matches.mts eng-1 --season --new-results
```

Fetch reads one squad revision per club and batches linked profiles. Wikidata queries P413 and P569 as cross-checks. Match acquisition uses the existing schedule cache and a newer English schedule when --new-results is set. The flag selects a separate cache for that league. --season covers completed matches on those schedules. Requests stop on budget exhaustion. Resume the same command after checking quota. Keep prior inputs when changing observation windows. A new review needs newly dated lists, schedules and manual checks in a separate working copy. No auto-refresh or implied freshness.

Manual decisions are private reviews.json entries by club code then QID or unresolved display name. Record dated evidence in the reason and include official URLs, departure, parent, verified shirt or position details where applicable. Use add for independently sourced missing candidates. Audit changes before committing locally. A clean checkout without those decisions cannot reproduce the same coverage from public sources alone.

## Evidence limits

The current list is the starting membership claim. Require a stable identity and corroboration from a same-club team sheet or an official review. This is a local screening threshold. It cannot certify formal registration or catch every stale listing. Exclude confirmed departures. Preserve inbound loans and the parent when known. Current first-team seniors can qualify without minutes, including injured and suspended players. Require competitive involvement or a reviewed first-team listing for known development players. An unused substitute is not an appearance. No age cutoff. Unmatched sheet names stay outside the pool.

Use the exact normalized name or reviewed alias plus same-club shirt and one unambiguous provider ID. Retain pilot IDs. Never join solely on a surname. Quarantine concurrent clubs, provider conflicts and same-name plus birth-date overlaps. Distinguish unknown facts from false. Hold precise role conflicts. Use an explicit profile role or a recurring starting slot on at least three dates. Existing reviewed pilot decisions take precedence. Substitutes supply involvement only. Early exits before minute 45 do not supply slot evidence. Formation grids approximate tactical duties. Treat derived roles as provisional and audit against profiles. Keep secondary roles separate. Formation gaps show one maximum assignment, so equivalent shortages may be interchangeable.

## Batch F · 1 January 2027 UTC

The [pilot](PLAYER_PILOT.md) is preserved. These private estimates use dated Wikipedia revisions with contributor links, Wikidata cross-checks, 764 completed domestic matches in cached schedules, and targeted official checks. Match totals in order were 180, 172, 160, 126 and 126. The pre-existing pilot and additional schedule cache together supplied the fixtures. The new Pitch cache recorded 1,484 successful requests, with 13,516 of 15,000 left at the last response. No performance imports.

| League         | Observations | Membership | Local primary | With secondary | Layouts filled |
| -------------- | -----------: | ---------: | ------------: | -------------: | -------------: |
| Premier League |          554 |        516 |           452 |            154 |         60/220 |
| La Liga        |          546 |        492 |           435 |            127 |         91/220 |
| Serie A        |          573 |        534 |           466 |            123 |         54/220 |
| Bundesliga     |          514 |        456 |           387 |            123 |         52/198 |
| Ligue 1        |          481 |        428 |           354 |             91 |         30/198 |
| Total          |         2668 |       2426 |          2094 |            618 |       287/1056 |

2,610 distinct linked identities, one repeated transfer identity with its prior listing excluded, and 57 unresolved rows. The explorer omits three departures. Of 239 pending membership decisions, 57 lack a resolved ID. Another 332 supported members lack a settled position. The position matrix includes proposals on held rows. Filter by eligibility before counting. All league pools and the combined pool fill 11/11. No individually certified complete squad or publication clearance. No simultaneous accepted club assignments.

169 accepted rows have an official basis including earlier pilot checks. The others use an appearance plus a current list or a matched bench entry with a consistent profile, stable Wikidata identity and current list. Exclude uncorroborated bench entries. 229 loan indications, 5 explicitly reviewed development inclusions, 6 accepted memberships without shirt numbers. These counts describe available evidence, not exhaustive loan or youth classifications. 476 unmatched club and provider pairs include 70 linked at another listing. Do not add them as new players. See sheet-review.csv. The [Espanyol roster](https://www.rcdespanyol.com/es/equipos/rcd-espanyol/1) exposed substantial excess source entries. Retain questionable names for review only.

86.3% of supported members have a local primary. 134 reviewed, 1,463 explicit labels including goalkeepers, 497 provisional repeated-slot classifications. 708 additional role assignments across 618 members. Tied leading inferred roles are held. For this broader screening only, use the season to date, starting grid and substitution events. This relaxes the earlier pilot's measured-minute and recency checks. A double pivot, wide slot or central forward may have different actual duties. Never treat the role counts as independently verified tactical facts. Recheck provisional roles, profiles and all open cases before publication. Sixteen clubs currently fill zero layouts. Sparse role evidence can explain gaps.

All 137 pilot IDs survived. One additional Arsenal listing qualified through senior involvement. Nine other Arsenal and three Dortmund extras remain outside pending stronger evidence. [Dortmund U23](https://www.bvb.de/de/de/aktuelles/news/news.html/2026/7/7/U23-verpflichtet-Takato-Yamamoto-auf-Leihbasis.html) plus an unused bench place does not establish senior involvement. Barcelona's [first-team list](https://www.fcbarcelona.com/en/football/first-team/players), [competitive debut](https://www.fcbarcelona.com/en/football/first-team/news/4569791/hamza-abdelkarim-makes-competitive-debut-for-fc-barcelona) and [cup call-up](https://www.fcbarcelona.com/en/football/first-team/news/4624041/the-squad-for-zaragoza) support the two prior membership holds. One still lacks a clear side. A [league striker profile](https://www.bundesliga.com/en/player/maximilian-beier) and recurring attacking midfield starts supported the Dortmund review. Two Le Mans conflicts remain. Other evidence includes [Valencia](https://www.valenciacf.com/comunicado-oficial-ilias-akhomach), [Leverkusen](https://www.bayer04.de/en-us/news/bayer04/oermann-joins-vfl-wolfsburg-on-loan) and [Napoli](https://sscnapoli.it/en/news/lorenzo-lucca-al-genoa).

No ratings, statistics confidence, formal registration dates or publication rights inferred. Join any future authorized performance work through canonical keys, season, club and immutable checkpoint. Keep unmatched provider IDs separate. The source and publication reviews in #18, #26, #28 and #30 remain open.
