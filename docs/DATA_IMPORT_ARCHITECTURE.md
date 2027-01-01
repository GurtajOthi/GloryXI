# Offline import design · 27 December 2026

Implemented [contracts](../src/server/data/provider.ts), [normalizers](../src/server/data/normalize.ts), [constraints and snapshots](DATABASE.md) and a synthetic adapter test. No production adapter, scheduler or gameplay dependency.

1. Check source permissions and entitlement before fetching. Use server-only credentials. Keep permitted raw pages private with a deletion deadline, otherwise discard immediately. Never log tokens, response bodies or credential-bearing URLs.
2. Fetch typed operations by cursor. Check error fields even on HTTP 200, validate page counts, record request fingerprints and checkpoints. Respect remaining minute/day headers and reset windows. Retry transient failures with bounded exponential backoff and jitter. Stop on permission errors, repeated cursors or quota exhaustion.
3. Extract candidates, map namespaced IDs, normalize and [review](DATA_QUALITY.md). Reconcile transfers against squads at both ends. Do not use appearances to infer an active registration.
4. Stage a versioned batch and publish atomically after all checks. Only serve authorized fields through an internal cache keyed by snapshot. Pin active challenges. Retain the last valid publication if an import fails. No football-provider calls on spins, selections or page loads.

## API-Football v3 audit

[Reference](https://www.api-football.com/documentation-v3), [getting started](https://www.api-football.com/news/post/how-to-get-started-with-api-football-the-complete-beginners-guide), [league extraction](https://www.api-football.com/news/post/how-to-get-all-teams-and-players-from-a-league-id), [limits](https://www.api-football.com/news/post/how-ratelimit-works), [plans](https://www.api-football.com/pricing).

Documentation only. No authorized account connection or key found. Zero authenticated requests. The free plan advertises endpoint access with limited seasons. **Access to season 2026 and actual paging remain unknown.** A seasonless call might be entitled separately. Confirm each operation on the same free account before relying on it. Use an existing API-Sports dashboard key as x-apisports-key via a private server secret. No account required for the open-data route.

| Request                              | What to verify                                                                                                                        |   Model calls |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------: |
| /leagues?current=true                | Filter five domestic IDs locally, inspect season year and coverage flags                                                              |             1 |
| /teams?league=L&season=2026          | IDs, names, code, country, logo and expected membership                                                                               |             5 |
| /players/squads?team=T               | Current squad without season parameter. ID, name, age, shirt, broad position and photo. No assured nationality or totals              |            96 |
| /players?league=L&season=2026&page=P | Profile, nationality, DOB, appearances, starts, minutes, goals, assists, tackles, saves. Split by team after transfers. Inspect nulls | 144 estimated |
| /players/profiles?player=I           | Target missing profiles such as non-appearing squad players. No reliable second role assumed                                          |        G gaps |
| /transfers?team=T                    | Inbound and outbound history, seasonless. Deduplicate both sides. Updates several times per week may lag                              |  96 per sweep |

Use the five sampled clubs for the first authorized check. Compare all pages with dated squad lists, transfer evidence and one keeper per club. Preserve only permitted aggregate results. Separately test current season and squad access. Record actual counts, errors, pagination totals and remaining quota before expanding.

## Workload estimates

Assume one response per non-stat request and 30 players per club, 2,880 player rows. At 20 per page the estimate is three leagues × 30 pages plus two × 27 = 144. Team queries would take 96 × 2 = 192. Actual cost is the sum of paging.total per league plus retries and profile gaps. Transfers, non-appearances and duplicate records change the result.

- Initial roster 102, with stats 246, with transfer baseline 342. Add G before budgeting 10% retries. For G = 0 budget 113, 271 or 377 calls. At 100/day and 10/min that spans 2, 3 or 4 quota days respectively, **only if allowed**. At Pro 7,500/day and 300/min each fits one day. These are quota floors, excluding reconciliation time.
- Model one daily transfer sweep and two affected club reads per day, four weekly stats and squad refreshes and one metadata pass per 30 days. 30 × 98 + 4 × (144 + 96) + 6 = 3,906, or 4,297 with reserve. A combined update day uses 338 before metadata or retries. Free has 3,000 nominal and cannot absorb weekly spikes.
- A slower alternative with four weekly transfer and squad sweeps, four stats passes and six metadata calls costs 1,350, or 1,485 reserved. Spread each weekly batch over four quota days and reconcile changes before release. This sacrifices freshness and remains subject to access and rights. No plan was purchased.

## Monthly capacity model, not benchmarks

Football requests are independent of traffic. Synthetic/open baseline $0. Conditional API-Football Pro $16/month or Sportmonks Starter €29/month before rights fees. Recalculate calls for a different API. Neither is an approved commercial budget.

Assume 2,880 players, 52 weekly versions and stat rows at 2 KB combined, 365 daily membership links at 100 bytes each and 2× for indexes and overhead. About 0.81 GB per season plus catalogues, backups and logs. Reuse unchanged versions. No media or user accounts included. A 1 MB compressed projection fetched once per active user per day yields the traffic below, only where delivery rights permit.

| Daily users | Monthly dynamic calls | Roster traffic | Compute USD |         Database USD |
| ----------: | --------------------: | -------------: | ----------: | -------------------: |
|         100 |                   30k |           3 GB |           0 | 0 local or 25 hosted |
|       1,000 |                  300k |          30 GB |           0 |                   25 |
|      10,000 |                    3M |         300 GB |           5 |                   25 |
|     100,000 |                   30M |           3 TB |       11.60 |              25 base |

Illustrative [Workers](https://developers.cloudflare.com/workers/platform/pricing/) cache layer at 10 dynamic calls/day/user, 2 ms each, 30 days. Free up to 100k/day, use paid at that boundary. $5 includes 10M calls and 30M CPU ms, then $0.30/M and $0.02/M respectively. [Static assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) billed separately from function invocations where applicable. [Supabase](https://supabase.com/kb/faqs/platform/database-only-cost) free 500 MB may pause and cannot fit this full-season estimate. Pro base $25 with 8 GB assumes one small project and cached reads. Keep database private and populate the edge once per revision. These estimates exclude full Next.js hosting, cache misses, origin egress, taxes, monitoring, backups and scaling from future writes. Load-test before sizing production.

## Section 4D.1

[Private performance pipeline](PERFORMANCE.md) uses frozen player keys, match-addressed resources, explicit participation, source-specific fields, matched opportunities, immutable SQL and a separate local development projection. Acquisition is optional and offline by default. Corrections require preserved revisions. No gameplay calls.
