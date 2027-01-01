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
