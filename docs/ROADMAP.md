# GloryXI roadmap

Each section has a GitHub milestone and one initial issue. Split work only when independently reviewable. Start each section only on explicit instruction.

1. **GitHub and project foundation** — Verify authorship, establish the typed app, publish contributor guidance and pass CI on main.
2. **Branding, design system and homepage** — Establish original visual tokens and a responsive homepage with accessible navigation and visible keyboard focus.
3. **Interactive football pitch and formations** — Implemented eleven layouts, squad recovery, accessible movement and a synthetic preview in [PR #16](https://github.com/GurtajOthi/PerfectXI/pull/16).
4. **Road to Glory — Modern data**. Use current clubs and rosters only. All-Time is deferred until after the MVP.
   - [4A](https://github.com/GurtajOthi/PerfectXI/issues/4) Data source verification and database foundation. Verify coverage and permissions. Test a provider-independent schema and adapters with synthetic inputs only.
   - [4B](https://github.com/GurtajOthi/PerfectXI/issues/17) Current leagues and participating clubs. Delivered the verified 96-club pool and original identities in [PR #25](https://github.com/GurtajOthi/GloryXI/pull/25).
   - [4C](https://github.com/GurtajOthi/PerfectXI/issues/18) Current player squads and player identities. Resolve provider IDs, register active players and review ambiguous positions.
     - [4C.1](https://github.com/GurtajOthi/GloryXI/issues/26) Five-club pilot. Compare evidence, normalize identities, test positions and inspect local candidates.
     - [4C.1B](https://github.com/GurtajOthi/GloryXI/issues/28) Verify free match coverage, pilot positions and rating feasibility.
     - [4C.2](https://github.com/GurtajOthi/GloryXI/issues/30) All 96 clubs staged in [private review](SQUADS.md). Membership, positions and publication checks remain open.
     - [4C.3](https://github.com/GurtajOthi/GloryXI/issues/32) [Reconciliation and drafting readiness](SQUAD_RECONCILIATION.md). Offline comparisons delivered. Evidence exceptions remain open.
   - [4D](https://github.com/GurtajOthi/PerfectXI/issues/19) Player performance statistics. Collect permitted season metrics with explicit missing values.
     - [4D.1](PERFORMANCE.md) Private performance pilot and explorer.
     - [4D.2](SEASON_PERFORMANCE.md) Current domestic coverage across 96 clubs. Hold unresolved identities and individual exceptions.
     - [4D.3](HISTORICAL_PERFORMANCE.md) Previous-season enrichment and recent form completed privately.
   - [4E](https://github.com/GurtajOthi/PerfectXI/issues/20) Data quality, validation and normalization. [Private analysis completed](NORMALIZATION.md). Publication blocked. Private evaluation only.
   - [4F](https://github.com/GurtajOthi/PerfectXI/issues/21) [Private manual squad builder](PRIVATE_BUILDER.md) delivered with reviewed versions, strict positions and profiles. 4G requires separate authorization.
   - [4G](https://github.com/GurtajOthi/PerfectXI/issues/22) Automated roster and seasonal updates. Schedule permitted updates, validate changes and retain reproducible snapshots.
5. **Club randomizer and drafting engine** — Reproduce draws from a seed and reject duplicate or ineligible picks.
6. **Player ratings, chemistry and tactics** — Document rating inputs and test bounded outcomes for contrasting lineups.
7. **Match simulation engine** — Simulate reproducible matches and measure outcome distributions across representative squads.
8. **Champions League tournament** — Verify league standings, tiebreakers, qualification and knockout progression through the final.
9. **Interactive penalties and trophy celebrations** — Test shootout resolution including sudden death and respect reduced motion on victory.
10. **Accounts, profiles and daily challenges** — Protect private progress, persist trophy cabinets and verify daily challenge consistency.
11. **Leaderboards and social sharing** — Validate submitted results and support friend challenges, rankings and privacy-safe result sharing.
12. **Additional game modes** — Add the secondary 38-0-0 domestic challenge with isolated standings and completion rules.
13. **Analytics, optimization and deployment** — Review consent and data minimization, measure mobile performance and rehearse deployment and rollback.

Future asset review [#24](https://github.com/GurtajOthi/GloryXI/issues/24) tracks authorized player portraits and official crests separately from Sections 4C–4G.
