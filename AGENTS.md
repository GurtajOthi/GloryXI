<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# GloryXI standing instructions

Read docs/DEVELOPMENT_PROGRESS.md, docs/SESSION_HANDOFF.md, docs/ROADMAP.md and docs/ARCHITECTURE.md first. Inspect the working tree, remotes, active branch, open issues and latest checks. Preserve unrelated work. Only implement the section explicitly authorized by the owner.

The current working brand is GloryXI. Keep the existing repository and remote unchanged. The PerfectXI URL redirects to GloryXI. Read docs/DESIGN_SYSTEM.md before UI work.

## Product

Road to Glory — Modern is the MVP. Draw a current club, pick one eligible footballer from its published active-season squad and repeat to fill a starting XI. Compete in a simulated Champions League campaign. Only the Premier League, La Liga, Serie A, Bundesliga and Ligue 1 are eligible. No random historical eras. Defer All-Time Mode until after the Modern MVP. Keep the Modern setup free of historical era controls. Preserve dormant preferences. Section 4 is split into 4A–4G. Work only on the explicitly requested subsection. Check DATA_LICENSING.md before importing. Keep provider data and secrets private. Never call providers during gameplay.

## Engineering

- Use strict TypeScript, App Router, React, Tailwind, ESLint, Prettier and pnpm. Commit lockfile changes with dependency changes. Prefer named types, small focused components and explicit boundary validation.
- Keep features separate from reusable controls. Engine code is pure, seedable and independent of rendering, persistence and network access. Keep privileged integrations server-only.
- Test rules with Vitest, interfaces with React Testing Library and journeys with Playwright. Cover edge cases and reproducibility for simulations. Preserve keyboard, touch and reduced-motion access.
- Run pnpm install --frozen-lockfile, pnpm typecheck, pnpm lint, pnpm format:check, pnpm test and pnpm build. Run pnpm test:e2e for interface changes. Record any skipped or failing checks.

## GitHub and attribution

- For owner sessions confirm GurtajOthi/PerfectXI, active GitHub login, local author name and verified account email before committing. Prefer the verified noreply address from GitHub. Never guess, impersonate another contributor or change global Git settings.
- Use meaningful issues and feature branches for substantial changes. Review staged diffs. Make incremental Conventional Commits for real milestones and push each completed milestone regularly. Accurately disclose AI assistance in commits and pull requests.
- After pushing, check the remote SHA and GitHub author login for each commit. Stop and resolve discrepancies before substantial further work. Never fabricate contributions, backdate, make empty commits, impose quotas or manufacture changes.
- Open descriptive linked pull requests. Merge verified work into main with a standard merge commit, preserving individual commits. Avoid squash and rebase merges. Never force-push or rewrite published history without explicit authorization. Never permanently delete existing work.
- Never commit credentials, private data or secrets. Inspect staged files and follow SECURITY.md. Do not create external accounts or paid resources without authorization.

## Session checkpoints

Keep documentation, progress and handoff current throughout work. Record blockers and outstanding checks before interruption. At completion verify the remote main CI run, default branch, author association, clean tree and matching local and remote hashes. Record commands, branch, last verified checkpoint, changes, remaining risks and the next authorized step. Report supporting links and hashes. Stop at the section boundary.
