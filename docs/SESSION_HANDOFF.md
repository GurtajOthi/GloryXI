# 4C.1 in progress · feature/current-player-pilot

Issue #26 under #18. Resume from .private-data/pilot, never commit private inputs. Five lists retrieved. Private evidence and database staged. Run `pnpm players --validate` offline. Explorer, synthetic tests and final review pending. 4C.2 outside scope.

# Session handoff · Section 4B

Read AGENTS.md, DEVELOPMENT_PROGRESS.md, ROADMAP.md and ARCHITECTURE.md. Branch feature/current-clubs-and-identities, [PR #25](https://github.com/GurtajOthi/GloryXI/pull/25), issue #17. Existing PerfectXI remote redirects to GurtajOthi/GloryXI. No remote edits. Last verified code c012393, [green checks](https://github.com/GurtajOthi/GloryXI/actions/runs/52209059950). Confirm the merged SHA and latest checks on resume.

```sh
git status -sb
git fetch origin
git rev-parse HEAD origin/main
gh pr view 25 --json state,mergeCommit
gh run list --branch main --limit 1
```

## Current state

[Club database](CLUB_DATABASE.md) describes 96 active 2026/27 clubs, 14 archived identities, 192 memberships, local snapshots and repeatable commands. [Original jerseys](CLUB_VISUAL_IDENTITIES.md) and marks are visible at http://127.0.0.1:3000/dev/clubs during development only. No credentials needed. Reproduce with `pnpm clubs --fetch --dry-run` then `pnpm clubs`. Check the built release with `pnpm check:production`. Tests used desktop Chrome and mobile emulation. Hosted database concurrency, physical devices and other browsers remain unverified.

## Stop here

Await explicit authorization for [4C](https://github.com/GurtajOthi/GloryXI/issues/18). No players imported. Resolve [current squad coverage](DATA_PROVIDER_COMPARISON.md), authorized access and [storage and publication rights](DATA_LICENSING.md). Keep uncertain positions for manual review. Do not rely on open-ended Wikidata membership. No official media authorized. Review [#24](https://github.com/GurtajOthi/GloryXI/issues/24) separately. No spinner, squad integration or historical imports.

## Run

Use the Node and pnpm versions in README.md. On the original Mac checkout, if the shell only exposes the bundled app runtime, run `export PATH="$PWD/.git/tools:$PATH"` from the repository root to use the prepared local tools. Other clones use standard installations.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Stop the server before running browser checks. Run `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`, then `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with Chrome installed.

Use [the local preview](http://127.0.0.1:3000/?squad=lab) and choose Full XI. If the server is running on port 3000, use `TEST_EXISTING_DEV=1 PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`.
