# Session handoff · Section 3

Read AGENTS.md, DEVELOPMENT_PROGRESS.md, DESIGN_SYSTEM.md, FORMATION_ENGINE.md and SQUAD_MANAGEMENT.md. Keep the GloryXI working identity and GurtajOthi/PerfectXI remote.

## Current state

The interactive squad, recovery and local development preview are implemented. Verified code checkpoint [570a573](https://github.com/GurtajOthi/PerfectXI/commit/570a57391f97272d65470869258948430ef864b8) on feature/interactive-pitch. [PR #16](https://github.com/GurtajOthi/PerfectXI/pull/16) records the standard merge into main. Check the latest main revision and CI on resume.

```sh
git status -sb
git fetch origin
git rev-parse HEAD origin/main
gh pr view 16 --json state,mergeCommit
gh run list --branch main --limit 1
```

No known blockers for the squad foundation. Chrome checks cover emulated sizes and touch. Physical devices and other browsers remain unverified. The real version catalogue is intentionally empty. Historical data and draw logic are pending.

## Run

Use the Node and pnpm versions in README.md. On the original Mac checkout, if the shell only exposes the bundled app runtime, run `export PATH="$PWD/.git/tools:$PATH"` from the repository root to use the prepared local tools. Other clones use standard installations.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Stop the server before running browser checks. Run `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`, then `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with Chrome installed.

Use [the local preview](http://127.0.0.1:3000/?squad=lab) and choose Full XI. If the server is running on port 3000, use `TEST_EXISTING_DEV=1 PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`.

## Next

Wait for explicit authorization before [Section 4](https://github.com/GurtajOthi/PerfectXI/issues/4), the historical player database. Preserve version-specific eligibility and canonical identity when connecting records. No Section 4 implementation has started.
