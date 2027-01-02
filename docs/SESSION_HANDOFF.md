# Section 4F · private builder · #21

Branch feature/private-squad-builder. Verified the pinned private sources and strict roster projection (2,286 eligible). Preserve all 4E inputs below. Manual selection, player profiles and recovery implemented. All eleven strict formations and each league completed in Chrome. Local checks passed with 169 Vitest, six Python and 40 browser tests. See [commands and recovery](PRIVATE_BUILDER.md). Last test milestone e9cb736. Check the linked PR for merge and CI. Branch remains recoverable. Next section 4G requires explicit authorization. Older entries follow. Use pnpm dev --hostname 127.0.0.1. No external football calls.

# Active handoff · 4E · #20

Offline source checkpoint in .private-data/normalization/sources. Preserve this directory. Revalidate with pnpm prior --validate and pnpm season --validate. Only on a fresh workspace run node --experimental-strip-types scripts/normalization/prepare.mts. The two season boundaries reproduce 78,260 distinct observations. Run python3 -B scripts/normalization/run.py to rebuild private distributions and chronological forecasts. Private UI, rollback, replay and local QA verified at 0931f17efe53. [Method and commands](NORMALIZATION.md). Private revision 0931f17efe533660f27c0fce139746c56fb7dcd51aaaaa35577291538f254c91. Verified rollback to 1778e3a8a15f and identical replay. Local QA complete. Check PR and main CI on GitHub. Preserve source and output directories. Prior source rights, ambiguous IDs, sparse peers and prospective validation remain open. Do not start 4F without instruction. See git log -1 on feature/statistical-normalization. Older entries below are historical.

# Active handoff · 4D.3 · #38

All five historical leagues complete. Start with `pnpm prior --validate` and `pnpm season --validate`. No further requests required. Final private history 501ce42273a9587212b81c39c39f2a9dd2ef925136105f63d0dfc2c9fe3aa80d. Tested rollback to 5dc8409a6a3a29647dc961348acd5842989fe4e92342c40a5a8d83eac7f63095 and replay. Preserve .private-data/prior including aliases.json, original caches, roster and current revision. [Report and replay](HISTORICAL_PERFORMANCE.md). Last quota 2,536. Resolve unmatched identities only with new evidence. Issues #19, #34, #36 and #38 remain open. No publication, scoring or 4E authorized. Earlier batch entries below are historical.

# 4D.3 · feature/historical-form · #38

Current revision verified against ccc9aca and copied alongside the reviewed roster under .private-data/prior. All five previous schedules agree with the club catalogue and ordered pairs. 140 match resources cached, 8,620 initially missing. Check fetch.log and access.ndjson before resuming. Run pnpm prior:fetch offline, then PITCH_BUDGET=150 pnpm prior:fetch eng-1 for outstanding items in one league at a time. No parallel jobs. Stop on quota or invalid cache warnings. Pending identity links, replay, form, UI and validation.

# Active handoff · Section 4D.2

All five leagues processed. Start with `pnpm season --validate` and [recovery instructions](SEASON_PERFORMANCE.md). Active 616eb42b00113ac7e9ac351abbaa00d303ec1d1f3888dd7814604be118e21dbe. Rollback tested to 715ad29f75e72744a8e7c70ad51424dad2871b74503640d518dbf1ece4886b4b and back. All 3,820 match resources present. Zero additional requests needed for this window. Remaining 988 fixtures were unplayed. Preserve private links and reports. Review 119 unmatched IDs, 17 clocks and shot discrepancies before extending evidence. No publication or 4D.3 authorized. Earlier acquisition notes below are historical.

# 4D.2 · current domestic season · #36

feature/season-performance from c0727d8. Frozen 07:00 UTC January 1. Live played and upcoming recheck matched 764 completed fixtures. Preserved roster and pilot under .private-data/season. Review batches.log and access.ndjson. Run pnpm season:fetch offline, then PITCH_BUDGET=140 pnpm season:fetch eng-1 (or esp-1, ita-1, deu-1, fra-1) for remaining resources, one command at a time. No prior season reads.

# Section 4D.1 · private performance pilot · 1 January 2027

[Issue 34](https://github.com/GurtajOthi/GloryXI/issues/34) under #19. Branch feature/performance-pilot from ac29858. [Commands and findings](PERFORMANCE.md). Preserve .private-data/performance and the reviewed roster ef812f009a0c. Active snapshot da62d17c2b0f3ea035a7887fbcfd0d624d3500374746ba01d4254ba50c940f2d. Offline validation and rollback exercised. 125 people, 253 domestic fixtures, 1,496 appearances, one held exposure. 730 new requests, 12,786 remaining at last observation. No additional acquisition needed. Recheck the resumed match, keeper attribution, sparse denominators and rights. Keep #19 and #34 open. Wait for separate 4D.2 authorization.

# Section 4D.1 · issue #34

Private pilot on feature/performance-pilot. Frozen input copied under .private-data/performance. Plan saved for 125 players. Resume missing match endpoints with PITCH_BUDGET set to 1–150 and pnpm stats:fetch followed by players, advanced/players or shots. Do not refresh the reviewed roster.

# 4C.3 · reconciliation and offline fit review

[PR #33](https://github.com/GurtajOthi/GloryXI/pull/33) from feature/squad-reconciliation on 0a41aaf. [Current results and exact recovery commands](SQUAD_RECONCILIATION.md). Current local checkpoint ef812f009a0c, 2,641 identities, 2,593 supported members, 2,286 local fits. Dry run, staging replay and rollback checked. Keep #18, #26, #28, #30 and #32 open. Preserve ignored inputs. No production change. Wait for separate 4D authorization.

# 4C.3 · 1 January 2027 UTC

Issue #32 on feature/squad-reconciliation, base 0a41aaf. Original modern store copied and compared under .private-data/pre-4c3. Run pnpm review:squads to reproduce all baseline counts from SQL and cached files. No discrepancy. Shortage frequencies count formations containing a gap once per role.

# 4C.2 · batch F · 1 January 2027 UTC

[PR #31](https://github.com/GurtajOthi/GloryXI/pull/31) against 414ae01. Run pnpm squads --validate then --report on the existing store. Final local checkpoint 3bc199f01014 supersedes batch estimates below. Repeated offline runs matched. 96 clubs, 2,426 supported memberships, 2,094 local roles, 287/1,056 layouts. No publication. See [evidence and recovery](SQUADS.md). Continue official checks for 239 membership and 332 role holds, audit derived positions and obtain rights. Keep #18, #26, #28 and #30 open. Preserve all caches and review decisions. No 4D without authorization.

# Section 4C.2 · private expansion

Issue #30, feature/modern-squads. Original stores preserved in .private-data/pre-4c2. Work under .private-data/modern only. Five parallel source checkpoints are independent of publication. No 4D work. Reuse cached inputs. Do not publish player records.

# Session handoff · Section 4C.1B

[PR #29](https://github.com/GurtajOthi/GloryXI/pull/29) from feature/free-data-validation, base 8502330, code checkpoint 745e646. Check main CI and git status. Keep #28, #26 and #18 open. Read [coverage](PITCH_VALIDATION.md), [updated roles](PLAYER_PILOT.md), [permissions](DATA_LICENSING.md) and [GXR](GXR_PROPOSAL.md).

The original pilot and club-db were backed up in ignored .private-data/pre-1b. Keep all ignored checkpoints and .env.local private. No new key needed on this machine. Do not refresh. Run the offline commands in PITCH_VALIDATION.md. Last quota observation 14,844 of 15,000. 137 people, 135 listings, 132 role decisions, five holds and 13 extras outside the sample. 20 identities linked privately. No formal registration feed. Resolve reserve and youth criteria, remaining conflicts, minutes and rights before any proposed expansion. Await explicit authorization. No 4C.2 or 4D work.

## Run

Use the Node and pnpm versions in README.md. On the original Mac checkout, if the shell only exposes the bundled app runtime, run `export PATH="$PWD/.git/tools:$PATH"` from the repository root to use the prepared local tools. Other clones use standard installations.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Stop the server before running browser checks. Run `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`, then `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with Chrome installed.

Use [the local preview](http://127.0.0.1:3000/?squad=lab) and choose Full XI. If the server is running on port 3000, use `TEST_EXISTING_DEV=1 PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`.

Batch A · eng-1 · a122ae45fe · 554 observations, 514 supported memberships, 452 local role matches, 102 excluded or pending. Private only.

Batch B · esp-1 · a93b5ba3d4 · 546 observations, 497 supported memberships, 444 local role matches, 102 excluded or pending. Private only.

Batch C · ita-1 · 50463fbb67 · 573 observations, 545 supported memberships, 475 local role matches, 98 excluded or pending. Private only.

Batch D · deu-1 · eee6cdb9de · 514 observations, 462 supported memberships, 392 local role matches, 122 excluded or pending. Private only.

Batch E · fra-1 · 97f53ecca7 · 481 observations, 435 supported memberships, 362 local role matches, 119 excluded or pending. Private only.

4C.3 evidence checkpoint · offline membership and provider queues in .private-data/reconciliation. 31 of 57 identities corroborated, 167 of 239 memberships supported. 70 earlier club links and 14 same-club aliases across 476 sheet pairs. Historical schedules preserved. Position audit and transactional staging follow.

Position review staged under ef812f009a0c. Replayed twice and rolled the SQL head to 3bc199f01014 and back. Recovery uses pnpm review:squads --stage then pnpm squads --report with the ignored reconciliation inputs. Keep 4C.2 caches and both checkpoints.

Offline comparisons · pnpm audit:squads. 131 natural, 341 strict and 659 experimental layouts. Of 1,452 strict partial cases, 373 include at least one club without a legal choice. No production rule changes.

## 4D.1 checkpoint

Private performance snapshot b6c733a28dfa, 253 fixtures including prior-season exposure control. Replay with pnpm stats and pnpm stats --validate. No further acquisition required.

### A · Premier League

180/180. 5,550 appearances, 5,544 linked observations. Private batch pointer eng-1.json. Continue with node scripts/season/checkpoint.mts esp-1 after acquisition.

### B · La Liga

172/172. 5,440 appearances, 5,300 linked. Preserve the resumed fixture holds and emergency keeper separately. Next node scripts/season/checkpoint.mts ita-1.

### C · Serie A

160/160. 5,072 appearances, 5,017 matched. Added chunked SQL inserts for full volume. Next node scripts/season/checkpoint.mts deu-1.

### D · Bundesliga

126/126, 3,937 appearances, 3,912 linked. Continue with pnpm season:batch fra-1 then pnpm season --dry-run and pnpm season.

### E · Ligue 1

126/126, 3,925 appearances, 3,768 linked. All five leagues cached. No further requests required. Run pnpm season --dry-run, pnpm season, pnpm season --validate. Verify profiles and private reports.

### F/G · all five leagues

Offline checkpoint 715ad29f75e7. 23,541 linked appearances and 383 held observations. Verified dry run and profile replay. Use pnpm season --validate. All 28 local browser tests passed. Preserve the separate earlier pilot and season stores.

4D.3 eng-1 · 380 finals, 1900 resources, 11492 appearances, 9331 linked, 11438 advanced lines, 3697 unused and 37 shot holds. Private batch 0fd2e86769d6. Last quota 9273. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 eng-1 · 380 finals, 1900 resources, 11492 appearances, 9379 linked, 11438 advanced lines, 3697 unused and 37 shot holds. Private batch 33dc5abca701. Last quota 8175. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 eng-1 · 380 finals, 1900 resources, 11492 appearances, 9433 linked, 11438 advanced lines, 3697 unused and 37 shot holds. Private batch 3207fe1cd3e5. Last quota 7637. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 esp-1 · 380 finals, 1900 resources, 11952 appearances, 8859 linked, 11915 advanced lines, 4989 unused and 24 shot holds. Private batch 997c559972c8. Last quota 7405. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 ita-1 · 380 finals, 1900 resources, 11928 appearances, 8917 linked, 11886 advanced lines, 5844 unused and 23 shot holds. Private batch 15cae35289c0. Last quota 5514. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 ita-1 · 380 finals, 1900 resources, 11928 appearances, 8938 linked, 11886 advanced lines, 5844 unused and 23 shot holds. Private batch cd851d6c9574. Last quota 5236. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 deu-1 · 306 finals, 1530 resources, 9555 appearances, 7014 linked, 9498 advanced lines, 2663 unused and 21 shot holds. Private batch a5181befe06c. Last quota 3987. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 deu-1 · 306 finals, 1530 resources, 9555 appearances, 7084 linked, 9498 advanced lines, 2663 unused and 21 shot holds. Private batch a6c4f30ea158. Last quota 3843. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 fra-1 · 306 finals, 1530 resources, 9409 appearances, 6602 linked, 9356 advanced lines, 2796 unused and 31 shot holds. Private batch 32fc565c380c. Last quota 2536. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 fra-1 · 306 finals, 1530 resources, 9409 appearances, 6616 linked, 9356 advanced lines, 2796 unused and 31 shot holds. Private batch 673f5999c3c7. Last quota 2536. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.

4D.3 fra-1 · 306 finals, 1530 resources, 9409 appearances, 6616 linked, 9334 advanced lines, 2796 unused and 31 shot holds. Private batch 7dba9f75b7eb. Last quota 2536. Resume with pnpm prior:fetch, then pnpm prior:batch for fully cached leagues.
