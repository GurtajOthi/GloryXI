# Private squad builder · Section 4F

Run `pnpm dev --hostname 127.0.0.1` on the authorized local machine and open [Squad Builder](http://127.0.0.1:3000/dev/squad). Keep the development server off public networks. This is a private evaluation surface with no authentication. A public checkout without the local evidence shows an unavailable state. The [fictional lab](http://127.0.0.1:3000/?squad=lab) remains independent.

## Controls

Choose a formation. Open any role on the pitch or team sheet. Search by alias, name, club or abbreviation. Narrow the pool by league or club and expand Filters for nationality, primary or secondary position and fit. Use the plus to add directly or open a shirt for a profile. The full team sheet preserves readable identities even when compact labels truncate. An occupied slot offers Move, Replace and Remove. Select Move then a highlighted destination, or drag one shirt onto another. Keyboard users can activate the same controls with Enter or Space. Escape closes the chooser or cancels movement.

All eleven shapes use the existing assignment solver. Invalid changes leave the original XI intact. Undo retains up to 20 changes until refresh. Clear requires confirmation. The completion state stops at eleven unique valid assignments.

## Boundaries and recovery

- The JSX page and pool route exist only in development. The pool checks the allowlisted normalization manifest and roster digest. Modern evaluation uses the January 1, 2027 reviewed roster only. Membership, canonical identity, role readiness, season and active club must agree. Private versions use roster digest plus permanent player ID. They carry no production approval, ratings or official assets.
- The server caches one projected index and gathers complete goal and assist totals from current profiles in batches of 32. Missing values sort last. Each browser fetches that index with no-store and renders 24 results at a time. Full performance samples load only for the inspected player. The Squad Room profile provides both domestic seasons, form and percentile confidence. Historical spells never affect eligibility. Statistics may be unavailable after a revision switch.
- The original SVG back uses current club colours, a compact name and a number only when known. These are representations, not official shirt lettering. The strict engine checks the player's primary and reviewed secondary positions. Experimental roles in Evidence are informational only. A future club-restricted selection must pass a trusted club ID to candidates and recheck the selection at commit time. No random draw exists.
- Browser key `glory.private-xi.v1` stores schema, roster revision, formation and slot/version pairs. Initial motion and formation preferences come from the existing setup. Restore resolves every version from the pinned pool and validates the complete assignment. An unreadable or foreign save pauses writes. The explicit backup button copies it to a timestamped sibling key before starting a fresh save. Disabled storage permits temporary work. No migration, transfer substitution or automatic fallback to current versions. Retain the original source files and pin when adding future versions.
- Run `pnpm squads --validate`, `pnpm prior --validate`, `pnpm season --validate` and `pnpm normalize --verify` before changing inputs. See [normalization recovery](NORMALIZATION.md) and [data rights](DATA_LICENSING.md). Never publish a private save, dataset, screenshot or provider response.

## Verification

Synthetic tests in tests/unit/builder.test.ts and tests/e2e/builder.spec.ts run without private credentials. Run pnpm test, the Python normalization tests, pnpm build, pnpm check:production and desktop/mobile Playwright. The production manifest and bundles must exclude the builder and both evidence endpoints.

The private Chrome run completed all eleven formations through selection, plus separate 4-3-3 lineups for each league. All five competitions were represented in the mixed lineup. Checked widths 320, 360, 375, 390, 412, 430, 768, 1024, 1280 and 1440. Ten available players had no verified number and 270 had no linked current-season appearance. Neither omission blocks selection. The evidence cutoff is fixed. Refreshing the browser does not update transfers.
