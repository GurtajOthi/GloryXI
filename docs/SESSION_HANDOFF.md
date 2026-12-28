# Session handoff · Section 4C.1

Branch feature/current-player-pilot from 11d209b. [PR #27](https://github.com/GurtajOthi/GloryXI/pull/27) tracks checks and the merge. Code checkpoint 5c53727. Remote PerfectXI redirects to GloryXI. Keep #18 and #26 open for remaining coverage. Confirm git status, origin/main and main CI on resume.

Read [pilot results and recovery](PLAYER_PILOT.md) first. ARS, BAR, UDI, BVB and LMS staged privately. No other clubs attempted. Run `pnpm players --validate` then `pnpm players --pilot` offline to restore the explorer. Keep .private-data/pilot and .private-data/club-db private. Do not refresh the reviewed checkpoint casually. No API-Football credential found, quota unknown, no authenticated calls.

Partial data only. 137 identities, 133 accepted listings, 86 role checks. Review 51 held records and 13 additional official listings. Verify transfers and usage rights before publication. No photos or game integration. Do not expand to 4C.2 without separate authorization.

## Run

Use the Node and pnpm versions in README.md. On the original Mac checkout, if the shell only exposes the bundled app runtime, run `export PATH="$PWD/.git/tools:$PATH"` from the repository root to use the prepared local tools. Other clones use standard installations.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Stop the server before running browser checks. Run `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`, then `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with Chrome installed.

Use [the local preview](http://127.0.0.1:3000/?squad=lab) and choose Full XI. If the server is running on port 3000, use `TEST_EXISTING_DEV=1 PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`.
