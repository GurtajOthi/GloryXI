# Private squad review · 2026/27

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
