# Squad management

## Try it locally

Run `pnpm dev` and visit [the synthetic squad preview](http://127.0.0.1:3000/?squad=lab). Only this development URL loads `src/features/squad/lab.tsx`. All names, seasons, clubs and ratings there are test inputs. There are 24 fictional identities and 25 versions. No historical statistics are supplied.

- Choose **Full XI** to inspect complete cards. **Partial** fills five positions. Replacing a nonempty preview requires confirmation.
- Select an empty slot, choose **Add player** and pick an eligible version. Already assigned footballers are disabled, including their alternate seasons.
- Select a card for details. Use **Move or swap** and choose another position. A solid outline means natural and a dashed outline means secondary. Muted destinations are incompatible. Pointer dragging uses the same rules. Tab, Enter, Space and Escape provide keyboard control.
- To compare formations that cannot share an XI, confirm **Empty**, select the new formation and choose **Full XI**. Normal formation changes never discard players.
- On the ordinary homepage, empty slots explain their roles. The future drafting engine will supply candidates. The public build ignores the preview flag.

## State and storage

`useSquad` owns one squad. The pure `apply` transition handles selection, cancellation, placement, movement, swap, formation change, recovery and reset. The slot list and eligible destinations derive from current assignments. The selected slot identifies the player. No separate progress counter is stored. Completion requires eleven validated assignments with unique slots, canonical IDs and player version IDs. Both sides of a swap are checked together.

Settings use `road-to-glory.setup.v1`. Squad keys are `glory.lab.v1` for the preview and `glory.xi.v1` for ordinary play. Schema 1 stores only formation and slot/version pairs. The loader resolves versions from the available catalogue and revalidates before applying. Selection, drag state and messages are temporary. Loading never writes defaults. A damaged save triggers a warning, and unavailable storage leaves the session in memory. Only a subsequent assignment or formation mutation writes a new snapshot.

## Integration boundary

Section 4F should provide a trusted version lookup with stable canonical IDs, season-specific positions, provenance and licensed portrait references. Replace the empty non-preview catalogue passed to recovery. Define migration behaviour for retired IDs. Never trust ratings or eligibility supplied by browser storage. An account service can consume the same snapshot after independent server validation.

Section 5 should gate ASSIGN_PLAYER behind an eligible draw and enforce draw consumption. No general release or replacement action is exposed. Keep official data, scoring, chemistry and tournament progression separate from this UI.

## Section 4F

See [real-player evaluation](PRIVATE_BUILDER.md) for private saves, role filtering and swaps. The fictional preview and public storage remain independent.
