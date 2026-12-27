# Section 3 in progress · feature/interactive-pitch

Issue #3. Squad engine implemented. Connect the pitch, development fixtures and saved state, then verify browser layouts and production isolation. Prior checkpoint below.

# Session handoff · Section 2

Read AGENTS.md, DEVELOPMENT_PROGRESS.md, ROADMAP.md and DESIGN_SYSTEM.md. GloryXI is the working product name. The repository and remote remain GurtajOthi/PerfectXI.

## Current state

The responsive guest setup and preview are implemented. The latest verified code checkpoint is [04f8cbd](https://github.com/GurtajOthi/PerfectXI/commit/04f8cbdb76238f6b2110a26eb8f28b3e42c09c13). [PR #15](https://github.com/GurtajOthi/PerfectXI/pull/15) records delivery from feature/branding-and-homepage to main. Use main after merge. Check the live merge SHA and latest workflow on resume.

```sh
git status -sb
git fetch origin
git rev-parse HEAD origin/main
gh pr view 15 --json state,mergeCommit
gh run list --branch main --limit 1
```

No known release blockers for setup. Ratings are a saved preference only. Rerolls, club draws, players and competitive modes are unavailable. The pitch is an informational preview. Validation used Chrome viewport emulation. Physical devices and other browser engines remain unverified.

## Run

Use the Node and pnpm versions in README.md. On the original Mac checkout, if the shell only exposes the bundled app runtime, run `export PATH="$PWD/.git/tools:$PATH"` from the repository root to use the prepared local tools. Other clones use standard installations.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Stop the server before running browser checks. Run `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`, then `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with Chrome installed.

## Next

Wait for explicit instruction before [Section 3](https://github.com/GurtajOthi/PerfectXI/issues/3). Extend the existing formation preview with accessible pitch interactions. Leave player data and drawing for later sections.
