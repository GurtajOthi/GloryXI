# Original club artwork

Review at [localhost:3000/dev/clubs](http://localhost:3000/dev/clubs) with pnpm dev. Search a code or alias, toggle the five competition filters, choose a view, reverse sorting or open a tile. Reveal previews are deterministic. Arrows move through the filtered list. The sample back number 11 is decorative.

[Art.tsx](../src/features/clubs/Art.tsx) uses one scalable shoulder, sleeve and collar geometry. Twelve treatments cover plain, trim, contrasting sleeves, stripes, pinstripes, central panel, halves, horizontal band, hoops, sash, diagonal and cross. Fabric highlights, a single star and outlined initials form an original visual system. Use ClubJersey for front or back, shirt number, optional surname, abbreviation visibility and colour overrides. Use ClubMonogram for compact contexts. The dark tilted band maintains letter contrast independently of the club palette.

The [catalogue](../src/data/clubs/2026-27.json) links the individual public club references checked for names and traditional colours. Exact hex values, patterns, accents and three-letter codes are GloryXI design decisions. They represent club associations across seasons. No official shirt, sponsor, manufacturer graphic, crest or portrait was reproduced. The star has no title-count meaning.

[Asset decisions](../src/features/clubs/assets.ts) require type, approved local file, source, licence, creator, credit, review date, verified status and purpose. Share permission is separate. Identity handles failed loads. Default to original jerseys or supplied monograms, then abbreviation without club data. A portrait can use the club shirt or the shared Section 3 silhouette. No external assets are enabled. The existing squad catalogue stays isolated until integration.

Before introducing licensed imagery complete [asset review #24](https://github.com/GurtajOthi/GloryXI/issues/24). Audit scope, expiry, accessible credits, likeness and local delivery before populating a private approval manifest. Render any required attribution at every permitted destination. See [licensing](DATA_LICENSING.md).
