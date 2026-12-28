# Modern club catalogue · 2026/27

Reviewed 27 December 2026. Five domestic competitions, 96 current clubs and 82 continuing participants. [Season evidence](DATA_SOURCES.md) covers the changes. [The reviewed JSON](../src/data/clubs/2026-27.json) is the only hand-maintained active identity map. Each row includes a link for individual name and colour research. The list below is a documentation extract.

## Reproduce locally

Run from the repository root with the README toolchain.

```sh
pnpm install --frozen-lockfile
pnpm clubs --fetch --dry-run
pnpm clubs
pnpm test tests/integration/clubs.test.ts
pnpm dev
```

- `--fetch` retrieves ten CC0 files from the revision pinned in [leagues.ts](../src/data/clubs/leagues.ts). No registration. For each season and competition take distinct NFC-normalized team1 and team2 names. Require the exact reviewed membership including continuing and relegated identities. Unknown names block the batch. Recheck any changes manually against official tables before updating the pin.
- Default offline imports use the reviewed map, without a network call. Dry runs exercise the same migrations and transaction in disposable memory. Persistent runs use ignored .private-data/club-db. Use one writer. The Node module-type warning during direct TypeScript execution is harmless.
- [002](../db/migrations/002_clubs.sql) extends 001. The importer upserts league, club and participation records, verifies counts and stores the reviewed payload under clubs-2026-27-v1. Repeating the same import preserves one snapshot. Changed manifests require a new version. Import failures surface as nonzero exits and roll back the batch. Retain previous snapshots.
- Treat c001–c110 as permanent keys. Never regenerate IDs by order or display name. Keep separate official football names, short labels, GloryXI codes, aliases and upstream labels. No provider numeric club IDs were present in the fixtures. External mappings and locality can remain empty. Club country can differ from league country, as with Monaco.
- [Lookup helpers](../src/data/clubs/catalogue.ts) expose eligible, findClub and participates. Use internal league IDs for filters. Name searches ignore accents, punctuation and case. Exact matches include aliases and abbreviations. No draw, reroll, player or tournament logic.
- The 14 former participants retain identities and prior memberships only. Active here means in the current pool. The 14 promoted clubs have no previous top-flight row. No rename was needed across the two pinned sets. Provider variations include RC Deportivo La Coruña versus RC Deportivo, ES Troyes AC versus ESTAC Troyes and FC Internazionale Milano versus Inter. The public brand names and artwork are separate from source entitlement.

Open [the local explorer](http://127.0.0.1:3000/dev/clubs) to inspect the collection. The production route is absent.

## Participants

**↑** indicates promotion. Unmarked names continued from 2025/26.

### Premier League · 20

Arsenal (ARS), Aston Villa (AVL), Bournemouth (BOU), Brentford (BRE), Brighton & Hove Albion (BHA), Chelsea (CHE), Coventry City (COV) ↑, Crystal Palace (CRY), Everton (EVE), Fulham (FUL), Hull City (HUL) ↑, Ipswich Town (IPS) ↑, Leeds United (LEE), Liverpool (LIV), Manchester City (MCI), Manchester United (MUN), Newcastle United (NEW), Nottingham Forest (NFO), Sunderland (SUN), Tottenham Hotspur (TOT).

Relegated — Burnley FC, West Ham United FC, Wolverhampton Wanderers FC.

### La Liga · 20

Alavés (ALA), Athletic Bilbao (ATH), Atlético Madrid (ATM), Barcelona (BAR), Celta Vigo (CEL), Deportivo La Coruña (DEP) ↑, Elche (ELC), Espanyol (ESP), Getafe (GET), Levante (LEV), Málaga (MAL) ↑, Osasuna (OSA), Racing Santander (RAC) ↑, Rayo Vallecano (RAY), Real Betis (BET), Real Madrid (RMA), Real Sociedad (RSO), Sevilla (SEV), Valencia (VAL), Villarreal (VIL).

Relegated — Girona FC, RCD Mallorca, Real Oviedo.

### Serie A · 20

AC Milan (MIL), Atalanta (ATA), Bologna (BOL), Cagliari (CAG), Como (COM), Fiorentina (FIO), Frosinone (FRO) ↑, Genoa (GEN), Inter Milan (INT), Juventus (JUV), Lazio (LAZ), Lecce (LEC), Monza (MON) ↑, Napoli (NAP), Parma (PAR), Roma (ROM), Sassuolo (SAS), Torino (TOR), Udinese (UDI), Venezia (VEN) ↑.

Relegated — AC Pisa 1909, Hellas Verona FC, US Cremonese.

### Bundesliga · 18

Augsburg (AUG), Bayer Leverkusen (BVL), Bayern Munich (BAY), Borussia Dortmund (BVB), Borussia Mönchengladbach (BMG), Eintracht Frankfurt (SGE), Elversberg (ELV) ↑, Freiburg (FRE), Hamburg (HSV), Hoffenheim (HOF), Köln (KOE), Mainz 05 (MAI), Paderborn 07 (PAD) ↑, RB Leipzig (RBL), Schalke 04 (SCH) ↑, Stuttgart (STU), Union Berlin (UNI), Werder Bremen (WER).

Relegated — 1. FC Heidenheim 1846, FC St. Pauli 1910, VfL Wolfsburg.

### Ligue 1 · 18

Angers (ANG), Auxerre (AUX), Brest (BST), Le Havre (HAC), Le Mans (LMS) ↑, Lens (LEN), Lille (LIL), Lorient (LOR), Lyon (LYO), Marseille (MAR), Monaco (ASM), Nice (NIC), Paris FC (PFC), Paris Saint-Germain (PSG), Rennes (REN), Strasbourg (STR), Toulouse (TFC), Troyes (TRO) ↑.

Relegated — FC Metz, FC Nantes.
