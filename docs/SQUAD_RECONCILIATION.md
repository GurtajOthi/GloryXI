# Section 4C.3 · private review on 1 January 2027 UTC

[Issue 32](https://github.com/GurtajOthi/GloryXI/issues/32) extends [4C.2](SQUADS.md) at the same observation date. No subsequent transfer window is implied. Keep all source records, review files, credentials and images private. No publication clearance. See [rights](DATA_LICENSING.md).

## Replay and recovery

Start on the authorized machine with the original ignored modern database, immutable 4C.2 catalogue, five cached sheet ledgers and private reconciliation inputs. Preserve .private-data/pre-4c3. A public checkout alone supports synthetic tests. Use one writer at a time.

```sh
pnpm review:squads
pnpm review:squads --dry-run
pnpm review:squads --stage
pnpm squads --report
pnpm squads --validate
pnpm audit:squads
```

The first command compares SQL with the frozen catalogue and recomputes all baseline counts. Dry runs roll back. Stage replays from the pinned baseline and writes one transaction through migration 004. Report rebuilds the explorer and latest pointer. Audit exports CSVs beside the checkpoint. If interrupted after staging, repeat those commands. Do not run the original --all importer over reviewed work. To switch the SQL head and regenerate the explorer, use `pnpm squads --rollback <id>`.

- Baseline 3bc199f01014e1b6cd074bf4dd2f6764e9519300932cd9d32e1b875ae7f89801
- Reviewed ef812f009a0c72b6c5fb305dd9a3f3fe9b128b54927c97824d5ecb8def59607b

Store hand-reviewed decisions keyed by club and exact baseline name in .private-data/reconciliation/decisions.json. The runner rejects same-club namesakes and stale keys. candidates.json contains multilingual exact-label Wikidata P106 footballer candidates, P569 and optional open team claims. Never join by name or open membership alone. Require a unique DOB match to a club or competition profile, or a distinct official profile plus corroborating club and shirt. A reviewed provider alias requires matching club and shirt. Check prior IDs before accepting a new one. Record loans, returns and medical uncertainty in dated evidence. Never impute legal registration dates. Preserve unresolved cases and do not auto-assign a new club from a team sheet.

New membership checks combine the January list with an official squad, dated signing, injury or other first-team evidence, or a matched appearance. Senior members can have zero minutes. Known development cases require competitive involvement for new decisions. Clubs with dated squad-number announcements still need fresh window verification. Examples include [Fulham](https://www.fulhamfc.com/teams/), [Troyes](https://www.estac.fr/effectifs/ibrahim-traore/), [Paderborn](https://www.bundesliga.com/en/bundesliga/clubs/sc-paderborn-07/squad) and [Lazio](https://www.sslazio.it/it/player/d-renzetti). Evidence hierarchy and individual URLs are in the private files. A medical return alone does not certify a loan ended.

## Role evidence

Reused 764 domestic match ledgers without new PitchAPI requests. Supplementary position fields are attributed to German, French, Spanish and Dutch Wikipedia contributors under CC BY-SA 4.0 with revision links in roles.json. Sitelinks and supplementary identity facts use Wikidata CC0. Optional cache acquisition uses `node scripts/review/profiles.mts 140` and `node scripts/review/profiles.mts 90 --additional`. Only missing files are requested. Preserve original inputs for exact replay. A changed source date needs a new observation review.

Prefer explicit official descriptions. Preserve earlier reviewed roles. Map only precise labels. Count starts on separate dates, with the recent window beginning 3 October. Strong grid evidence requires at least four starts, two recent, an outright lead and at least half of mapped starts. For additions require a recent start plus four distinct starts or two and matching profile evidence. One appearance cannot add a role. A single precise supplementary label can support a missing role unless contradicted by recurring starts. Independent language editions may share references. No inference of minutes or performance. Prior secondary labels remain local evidence.

Of 497 former inferred primaries, 115 had profile support, 188 strong repeated starts, 58 provisional starts and 136 divergent labels. Hold 28 weak conflicts. Retain 108 strong disagreements for local comparisons only. The cautious report excludes those 108 and 58 provisional roles. Among 332 original missing roles, 110 resolved. Another 110 newly accepted members have positions. Coverage is 2,286/2,593 (88.2%). 72 membership holds include 26 unresolved identities. Another 307 supported members lack a settled role. No public eligibility.

All 476 unmatched pairs retain match IDs and observation context. 70 earlier-club observations refer to linked people, 14 link via same-club aliases, 270 are bench-only and 122 have appearances without an accepted current link. Never transfer a historical match to the new team. For a future scoped 4D validation, 1,847 rows have local roles, provider links and participation without provisional or conflicting primary labels. Verify competition, match, club, identity and actual minutes again. Keep review cases separate.

## Offline fit and Section 5 guidance

[Comparison code](../scripts/review/audit.mts) uses maximum matching with one vertex per permanent player. Per-role minimum missing slots equal the deficit when filling that role first. The maximum equals the total deficit less the deficit for all other roles. These are separate extrema. The original 302 RM gaps include 300 unavoidable ones, 253 LM include 248, and all 237 CM are unavoidable. Wide gaps largely reflect scarce explicit midfield labels. A single optimum cannot diagnose every shortage.

| Model                                 | Club layouts / 1056 | League and combined layouts / 66 |
| ------------------------------------- | ------------------: | -------------------------------: |
| Primary alone                         |                 131 |                               57 |
| Strict including recorded secondaries |                 341 |                               66 |
| Cautious strict                       |                 261 |                               66 |
| Experimental                          |                 659 |                               66 |

Natural and documented secondary roles remain the preferred fits. The development preview separately tests same-side winger and wide midfielder exchanges, fullback and wing-back exchanges, ST and CF exchanges, and CDM to CM. Only the primary grants an alternative. CAM to CM, CM to CAM and CM to CDM are emergency possibilities excluded from matching. All other departures are incompatible. Keep goalkeepers isolated. If approved later, indicate tactical adaptation separately from actual positions. Review defensive duties and player evidence before enabling any fallback. No production effectiveness or penalty changes.

For each pool and layout, reserve each single slot and each adjacent pair including wraparound. Find one deterministic matching of remaining slots to distinct clubs. Test each unused club for any legal role and a distinct-club continuation. Results are stress cases, not probabilities. 373 of 1,452 strict cases have at least one dead club, versus 195 experimental. All strict and experimental cases have a safe choice in this sample. Arbitrary selections could still exhaust options.

Before a future draw, constrain clubs to selected leagues, exclude used club and player IDs, and validate a full distinct-club matching for the remaining slots. Re-evaluate after every tentative placement, reroll or formation change. Preserve a valid prior state on failure and never require a reroll to escape an impossible offer. Treat genuinely versatile choices as alternative assignments of one player. Keep randomization, ratings, chemistry and publication deferred.
