# Engineering decisions

## 001 — One application, separate rules

A single Next.js App Router package keeps local setup small. Pure domain modules allow simulation tests without rendering the interface. Add directories when code arrives to avoid empty scaffolding.

## 002 — Reproducible toolchain

Use Node 24 and the pinned pnpm release with a frozen lockfile. TypeScript 6 works with the lint tooling. Use the official Next ESLint plugin directly with typescript-eslint to support ESLint 10 without incompatible legacy React plugin peers.

## 003 — Verification and history

GitHub Actions checks pull requests and main pushes. Browser checks run locally so the initial CI needs no browser installation. Use merge commits to preserve reviewed milestones and their authorship.
