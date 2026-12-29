# Section 4C.1B · 29 December 2026 UTC

Use PitchAPI as an offline research input. A live service, plausible results and useful analytics do not establish title, durability, roster completeness or production suitability. No release authorization. No photos fetched.

## What ran

The [public catalogue](https://api.pitchapi.dev/v1/leagues) returned 77 competitions. Results without a key returned 401. With an authorized private key, all ten [competition-season](https://pitchapi.dev/docs/leagues) combinations returned completed fixtures. The limit header reported 15,000 and the last remaining count was 14,844. 155 distinct authenticated resources and one repeated read after correcting the array parser. No payment. The [free offer](https://pitchapi.dev/pricing) and [signup](https://pitchapi.dev/get-api-key) describe two seasons, no card and 600 requests/minute. The observed quota and access match that offer. No billing access, throughput stress test or guarantee for future seasons. Uses [documented opaque IDs](https://pitchapi.dev/docs) and the [OpenAPI contract](https://pitchapi.dev/openapi.json).

| League and pilot         | League ID | Team ID  | 26/27 played / upcoming | 25/26 played | Full 26/27 + 25/26 | Extra 26/27 |
| ------------------------ | --------- | -------- | ----------------------- | ------------ | ------------------ | ----------- |
| Premier League · Arsenal | l_4WFCIZ  | t_1gkhxH | 170 / 210               | 380          | 3 + 1              | 3           |
| LaLiga · Barcelona       | l_0ErfuF  | t_32jSEF | 172 / 208               | 380          | 3 + 1              | 3           |
| Serie A · Udinese        | l_0ALvwF  | t_2ur07g | 160 / 220               | 380          | 3 + 1              | 3           |
| Bundesliga · Dortmund    | l_1Isor4  | t_386iz1 | 126 / 180               | 306          | 3 + 1              | 3           |
| Ligue 1 · Le Mans        | l_3FJFUl  | t_0GDAiO | 126 / 180               | 306          | 3 + 1              | 3           |

Each full check received [lineups](https://pitchapi.dev/docs/lineups), [players](https://pitchapi.dev/docs/player-stats), events, shots and [advanced/players](https://pitchapi.dev/docs/advanced). Extras received lineups and players. Selected latest completed games, including Marseille–Rennes as the prior French sample because Le Mans was outside Ligue 1. All 998 upcoming rows failed the finished, season, UTC and score gate. [Teams and players](https://pitchapi.dev/docs/teams-players) returned five club references and five goalkeeper profiles. Team responses had no roster. Profiles had name, short name, shirt, position and country identifiers, with no DOB, contract or transfer history. No live endpoint used.

35 distinct fixtures, 70 confirmed formations, 889 distinct listed player IDs and 670 IDs with basic minutes. The 20 full checks cover 446 participating IDs, 440 starters, 190 substitute entries and 218 listed unused substitutes (no entry event or positive minutes). All 630 participants had minutes. 65 goal events reconciled to score totals in 20/20 games. 562 shots, 83 yellow and four red events. Of 627 advanced player rows, 582 had different minutes than the basic line. Example: 95 against a regulation-length match clock. Added time and differing conventions are possible explanations. Use basic minutes consistently. Never mix without auditing definitions.

### Observed field counts

Counts are non-null player-match values, both teams. Each pair shows the three current matches followed by one previous match.

| League  | Appearances / minutes | xG      | xA      | Saves | Advanced xT | Top speed |
| ------- | --------------------- | ------- | ------- | ----- | ----------- | --------- |
| England | 94 / 32               | 41 / 15 | 65 / 24 | 6 / 2 | 93 / 32     | 94 / 0    |
| Spain   | 98 / 31               | 39 / 17 | 75 / 23 | 7 / 2 | 98 / 31     | 0 / 0     |
| Italy   | 94 / 32               | 44 / 14 | 59 / 19 | 6 / 3 | 92 / 32     | 0 / 0     |
| Germany | 93 / 32               | 51 / 14 | 68 / 25 | 6 / 2 | 93 / 32     | 0 / 0     |
| France  | 95 / 29               | 41 / 20 | 61 / 21 | 6 / 2 | 95 / 29     | 0 / 0     |

| Classification                             | Metrics and limits across the 630 appearances                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Verified available                         | Appearances and starts via confirmed sheets and substitution events. Basic minutes, attempted and completed passes, tackles, interceptions, clearances and recoveries on 630 rows. Yellow and red cards as events. Saves and goals conceded on 42 keeper rows.                                                                                                |
| Reliably derivable with valid denominators | Passing accuracy from completed / attempted. Shot conversion from goals / shots with consistent penalty and own-goal treatment. Save percentage only with verified on-target shots faced and compatible goal events. Full-match clean sheets only with verified full participation and zero conceded. Per 90 uses summed minutes. Undefined ratios stay null. |
| Partially available · attack               | Goals and assists 588 outfield rows, xG and non-penalty xG 296, xA 440, shots and shots on target 297, chances created 589, successful dribbles 299 basic. Key passes and successful take-ons 627 advanced. Sparse keys do not prove a zero.                                                                                                                  |
| Partially available · passing              | Progressive passes, crosses, through balls and expected threat 627 advanced. Passes into final third 493 basic. Do not substitute carries or passes into box.                                                                                                                                                                                                 |
| Partially available · defence              | Blocks and dribbled past 588 outfield lines. Aerial and ground duel fractions 601 and 542. Check distinctions among shot blocks, blocked shots and all blocks.                                                                                                                                                                                                |
| Partially available · keeper               | Expected goals on target faced and goals prevented 38 of 42. Distribution accuracy 40 advanced rows. Validate own goals, penalties and keeper changes before attributing outcomes.                                                                                                                                                                            |
| Partially available · physical             | Top speed and distance 94, sprint counts 88, all in current English sample. Frequency only with counts and minutes. Units and thresholds need confirmation.                                                                                                                                                                                                   |
| Unverified                                 | A distinct physical duel success metric. General duel fractions are not equivalent. Tracking outside sampled English games was unavailable in these responses. No requested metric was proven paywalled.                                                                                                                                                      |

### External comparison

The latest sampled results and scorers agree with [Palace–Arsenal, 27 Dec](https://www.premierleague.com/en/news/4778210/crystal-palace-hold-arsenal-thanks-to-late-disasi-header), [Barcelona–Sociedad, 19 Dec](https://www.fcbarcelona.com/en/football/first-team/news/4626254/fc-barcelona-3-0-real-sociedad-winning-end-to-2026/featured), [Genoa–Udinese, 20 Dec](https://www.udinese.it/news/squad/match-report-genoa-0-2), [Leipzig–Dortmund, 19 Dec](https://www.bundesliga.com/en/bundesliga/news/rb-leipzig-borussia-dortmund-match-report-highlights-matchday-14-40498) and [Le Havre–Le Mans, 12 Dec](https://hac.football/fr/matchs/af8fksd758d961cklgie5sufo). A result two days old was available. This cannot establish delivery lag, long-term uptime, correctness of every minute or external validity of modelled metrics.

## Reproduce without spending quota

From the original checkout use Node 24.14 and pnpm 11.25.0. Keep the ignored .private-data/pitch folder on a private volume. Cache entries retain request path and retrieval timestamp. Do not serve the cache. Use one writer. No gameplay calls.

```sh
pnpm pitch --positions --dry-run
pnpm pitch --positions
node scripts/pitch/report.mts
node scripts/pitch/map.mts
pnpm players --validate
pnpm players --pilot
```

The budget defaults to zero. Dry-run leaves the sample index and role reports untouched. Network-enabled reads still checkpoint locally. Only use a new empty cache for an intentional refresh after preserving the prior one. On a fresh authorized checkout store PITCH_API_KEY privately in ignored .env.local. Run `PITCH_BUDGET=120 pnpm pitch` then `PITCH_BUDGET=50 pnpm pitch --positions`. Expected 110 + 45 requests before retries. A failed read leaves the old sample index intact. Revalidate the cached inputs before retrying. The CLI is a bounded research tool without automated refresh or commercial publishing.

The report replays the full 20 checks offline. Group by league, season and external player ID, keep missing totals null and use sum(completed passes) × 90 / sum(minutes). These are season-to-date samples only. The optional map command requires the reviewed local pilot and private links.json rows with player, external, club, shirt and fixture. Manually match the individual and team before approving a link. The command checks match, shirt and current observation and commits the entire mapping set transactionally. Repeating 20 reviewed links created no duplicate identities. Conflicting mappings roll back. Other player IDs are unmatched research observations. No statistics written to production.

## Capacity and cost estimates

Assume two round robins, three 20-team and two 18-team competitions, one played-list request per league and five requests per game. No pagination observed. All 96 clubs share 1,752 games. One season costs 8,765 requests, two cost 17,530 (split across at least two daily allowances). Optional club lookups add 96, plus one catalogue call. A 48-game week costs 245. Polling five lists daily instead costs 275/week, or 40/day at seven games per day. At 30 days and 48 matches/week, about 1,179/month including daily discovery, about 1,297 with 10% retry allowance. A hypothetical 189-match Champions League league phase through final adds 946 calls excluding qualifying. UEFA access was not tested. No per-user fanout. Projected provider charge on these advertised limits is $0/month, separate from hosting, licensing and human review.
