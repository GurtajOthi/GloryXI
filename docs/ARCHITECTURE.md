# Architecture

The App Router owns routing, metadata and rendering in `src/app`. Global Tailwind styles live in `src/styles`. Prefer server components and isolate interactive controls in small client components. The interactive homepage owns guest setup state. src/features/setup groups preview geometry, controls, validated preferences and opt-in sound. Browser storage is read after hydration with a fallback for invalid data or blocked writes. The pure [formation engine](FORMATION_ENGINE.md) and [squad transitions](SQUAD_MANAGEMENT.md) live in src/engine. Browser persistence is separate from presentation. No server state is present.

## Growth map

Create each directory with its first implementation or test. These are planned ownership boundaries.

| Path                                                       | Responsibility                                                                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| src/components, src/hooks                                  | Shared accessible controls and reusable React behaviour                                                              |
| src/features                                               | Draft, formations, players, simulation, tournament, penalties, results, daily, leaderboards, challenges and profiles |
| src/engine                                                 | Pure ratings, chemistry, randomization, eligibility, simulation, tournaments, fixtures, penalties and balancing      |
| src/types, src/data                                        | Shared contracts and validated versioned data                                                                        |
| src/lib, src/server                                        | Shared utilities and isolated server-only integrations                                                               |
| tests/unit, tests/integration, tests/e2e, tests/simulation | Component and rule checks, boundary checks, browser journeys and seeded distribution checks                          |
| scripts/import, scripts/validation, scripts/balancing      | Offline data preparation and balance analysis                                                                        |

Features call engine functions with validated data and explicit random seeds. Return serializable results. Engine modules must never import React, Next.js, browser globals, databases or analytics. Test a given seed against the same data and rule versions.

Keep Supabase and PostgreSQL access behind server modules. Validate competitive submissions on the server. Motion for React belongs in interactive components with reduced-motion fallbacks. Keep PostHog behind a consent-aware client adapter. Vercel is a future deployment target. No services are provisioned.

## Modern Mode data

The offline [import boundary](DATA_IMPORT_ARCHITECTURE.md) in src/server/data uses Section 3 role definitions. Only reviewed, licensed versions may enter a [published PostgreSQL snapshot](DATABASE.md). The gameplay UI remains disconnected until 4F. Store no provider credentials or provider responses in the client. Reuse pinned versions across challenges. Keep Modern limited to active-season registrations.

The [club catalogue](CLUB_DATABASE.md) and offline importer share a reviewed release. Production setup reads competition totals only. The development explorer reads the local catalogue without external access. Gameplay roster integration remains scheduled for 4F.

## Section 4F

The [private builder](PRIVATE_BUILDER.md) supplies slot actions and jersey rendering to Pitch. The homepage retains its original defaults. Development route handlers own snapshot access. The squad engine owns assignment validation.
