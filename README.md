# GloryXI

Build Your XI. Conquer Europe.

GloryXI is a mobile-first football drafting game in development. Road to Glory will challenge players to draft a starting XI and win a simulated Champions League campaign.

## Run locally

Use Node 24.14 or newer on the 24.x line and pnpm 11.25.0. Install pnpm with `npm install --global pnpm@11.25.0` if needed. No keys or external services are required.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Choose a formation or open **Set up draft**. League, sound, motion and rating preferences stay in this browser. Select an empty role to inspect it. Try [the development-only synthetic squad](http://127.0.0.1:3000/?squad=lab) to build, move and inspect cards. See [squad management](docs/SQUAD_MANAGEMENT.md). Road to Glory — Modern will use current squads. All-Time Mode follows the MVP. The [design system](docs/DESIGN_SYSTEM.md) explains the working identity. The existing PerfectXI remote redirects to GloryXI.

## Verify changes

| Command                             | Purpose                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `pnpm typecheck`                    | Generate route types and check strict TypeScript                        |
| `pnpm lint`                         | Run ESLint with zero warnings                                           |
| `pnpm format` / `pnpm format:check` | Apply or verify Prettier formatting                                     |
| `pnpm test`                         | Run Vitest and React Testing Library                                    |
| `pnpm test:e2e`                     | Launch a local server on port 3141 and check mobile and desktop layouts |
| `pnpm build` / `pnpm start`         | Build and serve the production app                                      |

Before browser tests run `pnpm exec playwright install chromium` once, or use `PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e` with installed Chrome. Stop any existing development server for this checkout first or set `TEST_EXISTING_DEV=1` to reuse a server on port 3000.

## Project guide

Read the [requirements](docs/PRODUCT_REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md) and [contributing guide](CONTRIBUTING.md). The [handoff](docs/SESSION_HANDOFF.md) records the last checkpoint. Track work in [milestones](https://github.com/GurtajOthi/PerfectXI/milestones).

## Modern Mode data

The [source review](docs/DATA_SOURCES.md), [provider comparison](docs/DATA_PROVIDER_COMPARISON.md) and [licensing decisions](docs/DATA_LICENSING.md) explain the 2026/27 baseline and evidence gaps. See [offline imports](docs/DATA_IMPORT_ARCHITECTURE.md), [validation](docs/DATA_QUALITY.md) and [PostgreSQL storage](docs/DATABASE.md). The test suite runs the migration locally with synthetic records. No production roster is shipped.

Inspect the [96-club explorer](http://127.0.0.1:3000/dev/clubs) in development. See [club import commands](docs/CLUB_DATABASE.md) and [original artwork](docs/CLUB_VISUAL_IDENTITIES.md). Run `pnpm check:production` after building to verify preview isolation.

## Local player review

See [the five-club pilot](docs/PLAYER_PILOT.md) for offline import commands, evidence and coverage limits. The [development explorer](http://127.0.0.1:3000/dev/players) uses ignored local data. No player dataset is bundled.

[Free match-data pilot](docs/PITCH_VALIDATION.md) covers offline replay and limits. See [GXR proposal](docs/GXR_PROPOSAL.md) for future rating research. No production player feed is enabled.

[Modern squad review](docs/SQUADS.md) covers the development-only 96-club workflow, evidence tiers, private reports and rollback. Public CI uses synthetic inputs.

## Section 4F

Try the [private manual XI](http://127.0.0.1:3000/dev/squad) with the reviewed local checkpoints. [Controls, recovery and isolation](docs/PRIVATE_BUILDER.md).
