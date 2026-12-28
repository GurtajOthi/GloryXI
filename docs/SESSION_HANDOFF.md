# Section 4B underway · feature/current-clubs-and-identities

Issue #17. Modern setup updated. Club mapping and live verification complete. Local import verified twice. Explorer and local verification complete. Documentation and GitHub checks pending. No player imports.

# Session handoff · Section 4A

Read AGENTS.md, DEVELOPMENT_PROGRESS.md, ROADMAP.md and ARCHITECTURE.md. Preserve the working GloryXI identity, existing Section 3 interface and PerfectXI remote. Branch feature/modern-data-foundation. [PR #23](https://github.com/GurtajOthi/PerfectXI/pull/23) tracks issue #4 and the final merge SHA. Last verified research checkpoint 452e48e, code 0a94c1f. Confirm final main checks before resuming.

```sh
git status -sb
git fetch origin
git rev-parse HEAD origin/main
gh pr view 23 --json state,mergeCommit
gh run list --branch main --limit 1
```

## Stop here

No 4B implementation. Await explicit instruction for [#17](https://github.com/GurtajOthi/PerfectXI/issues/17). For the free route recheck [2026/27 evidence](DATA_SOURCES.md), pin OpenFootball CC0 facts and manually confirm membership. No vendor key needed. No accounts, paid resources or raw production imports. Keep historical work deferred.

Before 4C resolve [roster coverage](DATA_PROVIDER_COMPARISON.md) and [publication rights](DATA_LICENSING.md). No complete free source verified. No authorized API key found. Test vendor samples privately only with authorized access. Keep ambiguous positions for review. No production snapshot exists. See [import costs](DATA_IMPORT_ARCHITECTURE.md), [local migration](DATABASE.md) and [review rules](DATA_QUALITY.md). Browser checks used Chrome emulation. Concurrent server database behavior and live vendor entitlements remain untested.

## Run

Use the Node and pnpm versions in README.md. On the original Mac checkout, if the shell only exposes the bundled app runtime, run `export PATH="$PWD/.git/tools:$PATH"` from the repository root to use the prepared local tools. Other clones use standard installations.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Stop the server before running browser checks. Run `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`, then `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with Chrome installed.

Use [the local preview](http://127.0.0.1:3000/?squad=lab) and choose Full XI. If the server is running on port 3000, use `TEST_EXISTING_DEV=1 PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`.
