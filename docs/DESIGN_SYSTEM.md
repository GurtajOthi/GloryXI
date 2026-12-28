# GloryXI design system

## Under the floodlights

Road to Glory opens on the team sheet. Stadium lights frame the empty XI. The strongest contrast goes to the next real action, **Set up draft**. The draw stays locked until eligible players and randomization exist. Upcoming modes share a single secondary strip.

## Identity

Edit `src/lib/brand.ts` for naming, wordmark segments, tagline, palette, icon paths, page metadata and social defaults. The root layout emits the palette as CSS custom properties. The temporary name does not change the repository, package identifier or local preferences key.

The G shield has a single star breaking the upper edge. Use BrandLogo on dark surfaces and its light variant on paper. Keep a quarter of the mark width clear. Use the standalone SVG for favicons and avatars. Preserve its square proportions. Replace both SVG variants together on a rebrand. The floodlit stadium is original generated artwork. No federation or club marks are used.

| Token                     | Colour                      | Purpose                                 |
| ------------------------- | --------------------------- | --------------------------------------- |
| navy / midnight / surface | #070e1d / #0d172b / #162641 | Background, dialogs and raised controls |
| grass                     | #147646                     | Field base under mowing bands           |
| lime                      | #b8ff43                     | Primary action, selection, focus        |
| blue / gold               | #486bff / #ffcf62           | Competition accents and trophy emphasis |
| white / muted             | #f8faff / #b3c2d9           | Primary and secondary information       |

## Type and controls

Self-hosted Barlow Condensed 800 italic gives short titles and the primary action a forward lean. Inter Variable handles sentence case and tabular counts. Both packages declare OFL-1.1. Use 4 px spacing increments, 8–16 px within groups and 24–32 px between decisions. Reserve uppercase tracking for short labels.

Use a filled lime button for the next step, outlined choices for filters and labelled icon buttons for utilities. Use selection borders, checkmarks, switch position and pressed semantics alongside colour. Keep targets at least 44 px high where space permits. Use native selects and modal dialogs, visible focus, Escape and a reachable close control. Avoid hover dependencies. Only opt-in sound plays a short synthesized click.

## Layout and motion

At 920 px and below stack the objective, formation preview and controls, with a compact menu. Tighten spacing on short phones. Above 920 px keep the pitch on the right and setup on the left. Condense navigation through 1100 px. Honor safe areas. Dialog content scrolls independently between its title and Done button.

Keep feedback within 160–250 ms. Respect either operating system or saved reduced motion. No looping animations. The SVG uses a 68 by 105 metre field at ten units per metre, perspective projection, fine grain and alternating cuts. Upright role labels sit above the projected field. Empty positions are selectable on the main pitch. The setup thumbnail remains informational.

Future cards should prioritize the player name and position, allow two lines for long names and reserve room for optional tabular ratings. Confirm data and image rights before use.

## Interactive squad

Pitch buttons retain upright text on the existing projected field. Use at least 44 CSS pixels per touch target. A selected slot gets a lime outline and role explanation. Moving a card reveals solid natural targets and dashed secondary targets. Invalid actions preserve the lineup and report the reason inline.

The Card component in src/features/squad/Card.tsx shares a faceted crest, metallic edge and original kit illustration across compact, selection and expanded views. Compact cards show a short surname and slot label. Narrow cards omit the nationality code. The picker and details restore full names, club, season, nationality and positions. Render optional attributes and historical totals only when present.

Tier thresholds are 95, 90, 85, 80, 75, 70 and below 70. The accents progress from gold to blue, teal and steel. Hidden ratings use one neutral treatment without tier names or attribute scores. These are presentation thresholds only. Player IDs key movement transitions, and both system and saved motion preferences disable them.

## Modern clubs

The setup displays the number of clubs across selected leagues. Era preferences remain dormant. Original [club marks and jerseys](CLUB_VISUAL_IDENTITIES.md) use the existing typography and stadium lighting. Pair colours with text codes. Keep the explorer out of production. Only the development build accepts the JSX route shim. TypeScript owns the components and behaviour.
