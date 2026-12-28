# Current squad pilot · 2026/27

Local comparison on 28 December 2026 UTC. Scope limited to five existing participants in clubs-2026-27-v1. The observation date describes the lookup. It cannot guarantee that every source updated that day. These are partial candidate squads. No publication, ratings, statistics or gameplay integration.

| Official check                                                                     | Club ID | Input / official | GK / DF / MF / FW | Listing accepted | Role checked | With secondary | No primary | Missing number | Held | Formations / 11 |
| ---------------------------------------------------------------------------------- | ------- | ---------------- | ----------------- | ---------------- | ------------ | -------------- | ---------- | -------------- | ---- | --------------- |
| [Arsenal](https://www.premierleague.com/en/clubs/3/arsenal/squad?se=27)            | c002    | 23 / 33          | 3 / 9 / 6 / 5     | 23               | 18           | 5              | 5          | 0              | 5    | 4               |
| [Barcelona](https://www.fcbarcelona.com/en/football/first-team/players)            | c026    | 27 / 27          | 3 / 8 / 8 / 8     | 25               | 18           | 4              | 8          | 2              | 9    | 0               |
| [Udinese](https://www.udinese.it/squadre/prima-squadra)                            | c059    | 28 / 28          | 3 / 11 / 8 / 6    | 28               | 19           | 6              | 9          | 0              | 9    | 0               |
| [Dortmund](https://www.bundesliga.com/en/bundesliga/clubs/borussia-dortmund/squad) | c065    | 30 / 33          | 3 / 10 / 13 / 4   | 30               | 18           | 5              | 12         | 0              | 12   | 0               |
| [Le Mans](https://www.lemansfc.fr/index.php?section=equipes-masculines)            | c085    | 29 / 29          | 3 / 11 / 7 / 8    | 27               | 13           | 2              | 16         | 2              | 16   | 0               |

Each row yielded as many distinct identities as inputs. Zero duplicate IDs, rejects or missing sporting associations in each sample. No proven simultaneous current transfers. No dated registration verified for any club. No squad is cleared for publication. The 137 identities include 135 Wikidata links and two curated keys. Two Le Mans identities have unsettled birth dates. Two Barcelona profiles point to the reserve side. Both pairs are held. Four number disputes are blank. Six loan arrivals have a named parent (one Dortmund, five Le Mans). Absence of a loan note means unknown. Le Mans has an outdated league header. Ten additional English and three German official listings need first-team scope checks. Count agreement elsewhere cannot prove completeness.

Count only live first-team listings checked manually against the official page and without unresolved identity, departure or team conflicts. Review youth, reserve and returning players separately. An injury or lack of appearances alone changes nothing. Distinguish a loan destination from its parent. Check terminations and departures before reusing a list. Never infer contract dates from appearances or use open Wikidata P54 claims as current registration.

A role check requires accepted membership and an explicit precise primary role with no review flags. The first listed role is provisional evidence of primacy. Broad labels and conflicting positions require independent evidence. Across 86 checked players, 22 have 24 additional roles. One provisional primary belongs to a held player. The exact-slot matching diagnostic uses distinct IDs and existing slot eligibility, with no improvised roles. Only Arsenal covers 4-3-3 Holding, 4-3-3 Attack, 4-1-2-1-2 and 4-2-2-2. These are evidence gaps, not judgments about tactical capability.

## Repeat offline

From the repository root with the private checkpoints present, use one writer at a time.

```sh
pnpm players --validate
pnpm players --dry-run --club ARS
pnpm players --league EPL
pnpm players --pilot
pnpm dev --hostname 127.0.0.1
```

Open [Squad room](http://127.0.0.1:3000/dev/players) from [Clubs](http://127.0.0.1:3000/dev/clubs). Bind only to loopback. Anyone reaching the development server can inspect local records. Never upload .private-data or screenshots to public CI. New clones show an empty view. Short jersey names use the last display token and may differ from official shirt lettering. Numbers are omitted on disagreement. Original jerseys remain the fallback under [asset review #24](https://github.com/GurtajOthi/GloryXI/issues/24).

Both validation flags use disposable memory. Run the persistent command to test against existing local identities. Migration 003 stores evidence and reports in pilot_batches, observations keyed by batch and player, and one pilot_heads pointer per club. Each requested set changes in one transaction. Identical inputs reuse batch and player IDs. An error rolls back changes. The explorer file is replaced atomically after commit. Rerun offline to restore a missing export. Prior batches stay available. Only dated evidence can enter registrations. No pilot writes a published snapshot.

## New checkpoint or recovery

1. Back up local inputs and reviews privately. On a clean machine use `pnpm players --club ARS --fetch --dry-run`. Repeat per pilot. This explicitly enables network access and saves checkpoints even in dry-run. English Wikipedia list and linked biography reads are serial, paced and retried for temporary HTTP errors. Resume interrupted work with --fetch. Wikidata uses a small grouped query per club. Stop and retry later on throttling. Only --refresh deliberately reacquires completed inputs.
2. A missing or stale review generates .private-data/pilot/CODE.pending.json and intentionally fails staging. Check each row manually against the linked official page that day. Record date (YYYY-MM-DD UTC), listed count, extra names outside the sample, and exceptions keyed by exact display name. Exceptions hold a role. Stop if a listed player cannot be matched, names collide, or a departure cannot be reconciled. Do not certify a batch from counts alone.
3. Record corrections with HTTPS evidence, reason and optional born or ordered roles. For a missing QID, confirm the individual independently, reuse an existing curated key or assign a stable local-UUID in identities and supply supported birth evidence. Never match on name alone. Review any subsequent QID linkage manually before import. Save as CODE.review.json with the input fingerprint intact. A fingerprint binds inputs and cannot validate the reviewer's judgment.
4. Run validation and inspect the private report before staging. Unknown association codes require explicit mapping. Resolve conflicts before broadening scope. Keep the dated copy separate from any future refresh.

## Access and permissions

Use attributed [Wikipedia revisions](https://foundation.wikimedia.org/wiki/Legal%3AWikimedia_Developer_App_Guidelines/Frequently_asked_questions) for local discovery, [Wikidata CC0](https://www.wikidata.org/wiki/Wikidata:Licensing) for supplementary facts and manual official comparisons. Keep article URLs, revision links, contributors, retrieval times and modifications. Preserve applicable [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) obligations. Official pages are comparison references only. Confirm database, reuse, attribution, share-alike and publication terms before release. No media rights inferred.

No configured authorized API-Football connection found. No authenticated calls. Account quota, current squads and season entitlement remain unknown. [Free plan](https://www.api-football.com/pricing) advertises 100 requests per day with seasonal limits. Use as a conditional backup only after a limited entitlement test and [storage and publication clearance](https://www.api-football.com/terms). A future server-only test can use API_FOOTBALL_KEY in ignored .env.local. No key is read by this importer.

[Football-Data.org](https://www.football-data.org/pricing) advertises squads on a paid tier. [TheSportsDB terms](https://api.thesportsdb.com/docs_terms_of_use.php) limit free use. [OpenFootball players](https://github.com/openfootball/players) does not establish complete current registrations. No evidence that one free source covers all 96 reliably. Keep manual review and seek reusable dated registrations before any rollout.
