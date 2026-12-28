# Modern season evidence · 27 December 2026

The active season is **2026/27**. Counted distinct team names per league across home and away fixtures and compared sets with 2025/26 in [OpenFootball at the reviewed revision](https://github.com/openfootball/football.json/tree/d2e7f3a19cc33c927bc094a6206e6251475cfa20/2026-27). Checked changes against the linked season sources. Files en.1, es.1, it.1, de.1 and fr.1 yielded **96 clubs and 14 replacements**. Names are comparison labels only. Recheck aliases and official membership on import day. No production catalogue was created.

| League and evidence                                                                                                                                                                                                                                           | Count | Promoted                                      | Relegated                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: | --------------------------------------------- | ------------------------------- |
| [Premier League](https://www.premierleague.com/en/news/4673099/the-202627-premier-league-season-officially-starts/)                                                                                                                                           |    20 | Coventry, Ipswich, Hull                       | Wolves, Burnley, West Ham       |
| [La Liga](https://www.laliga.com/laliga-easports/clubes) · [second division](https://www.udalmeriasad.com/en/news/los-22-de-la-proxima-liga-hypermotion)                                                                                                      |    20 | Racing Santander, Deportivo La Coruña, Málaga | Girona, Oviedo, Mallorca        |
| [Serie A](https://en.legaseriea.it/serie-a/news/looking-forward-to-the-2026-27-serie-a-fixture-list) · [previous table](https://images.legaseriea.it/image/private/fl_attachment/prd/qh1hx4kdoeqm5bxyn9lo.pdf)                                                |    20 | Venezia, Frosinone, Monza                     | Verona, Cremonese, Pisa         |
| [Bundesliga](https://www.bundesliga.com/en/bundesliga/news/what-s-new-2026-27-germany-s-top-flight-rules-match-ball-name-37628) · [playoff](https://www.bundesliga.com/en/bundesliga/news/wolfsburg-relegated-second-division-de-bruyne-dzeko-grafite-37361/) |    18 | Schalke, Elversberg, Paderborn                | St Pauli, Heidenheim, Wolfsburg |
| [Ligue 1](https://ligue1.com/en/competitions/ligue1mcdonalds/standings?season=2026) · [calendar](https://www.lfp.fr/assets/L1_MD_2627_CALENDRIER_SOMBRE_920e8f5afd.pdf)                                                                                       |    18 | Troyes, Le Mans                               | Nantes, Metz                    |

## Live open-data sample

One [Wikidata Query Service](https://query.wikidata.org/) sitelink lookup and five club queries. To reproduce, substitute each club QID. No 500-row limit was hit. Count each person once per club after optional joins. These are **687 candidate pairs**, including historical, youth or other possible mismatches. No rank, age, sex, loan or first-team filters. Counts show field presence only.

```sparql
SELECT DISTINCT ?p ?pLabel ?start ?dob ?citizenLabel ?posLabel WHERE {
  ?p p:P54 ?s. ?s ps:P54 wd:Q9617.
  FILTER NOT EXISTS { ?s pq:P582 ?end }
  OPTIONAL { ?s pq:P580 ?start }
  OPTIONAL { ?p wdt:P569 ?dob }
  OPTIONAL { ?p wdt:P27 ?citizen }
  OPTIONAL { ?p wdt:P413 ?pos }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 500
```

| Club               | Candidates | DOB | Position | Citizenship | Start | Multiple citizenships | Born before 1940 |
| ------------------ | ---------: | --: | -------: | ----------: | ----: | --------------------: | ---------------: |
| Arsenal Q9617      |        177 | 172 |      137 |         144 |    35 |                    38 |               84 |
| Real Madrid Q8682  |        306 | 300 |      280 |         299 |    39 |                    21 |               68 |
| Udinese Q2798      |        121 | 121 |      115 |         118 |    41 |                     6 |                9 |
| Elversberg Q692691 |         41 |  41 |       38 |          40 |    30 |                     1 |                0 |
| Le Mans Q210864    |         42 |  42 |       38 |          40 |    13 |                     8 |                5 |

Compared **15 selected names**, three per club, with official 2026/27 listings or announcements. Ten appeared among candidates. Five missed name matches could reflect spelling, missing statements or roster changes. This convenience sample measures neither overall recall nor December registration status.

- [Arsenal](https://www.premierleague.com/en/clubs/3/arsenal/squad?se=27) — Raya Q19665907 goalkeeper, Saliba Q56868118 broad defender. No Illan Meslier match.
- [Real Madrid shirt numbers, 10 August](https://www.realmadrid.com/en-US/news/football/first-team/latest-news/dorsales-del-real-madrid-para-la-temporada-2026-27-10-08-2026) — Mbappé Q21621995 forward, Konaté Q30301454 centre-back, Courtois Q73360 goalkeeper.
- [Mid-table Udinese](https://www.udinese.it/news/squadra/i-numeri-di-maglia-dei-bianconeri-per-la-stagione-202627) — [Alaba](https://www.udinese.it/news/squadra/alaba-sono-qui-per-scrivere-le-prossime-pagine-della-mia-storia) Q31981 centre-back, full-back and midfielder, Vojvoda Q18589243 full-back. No [Giorgi Chakvetadze](https://www.udinese.it/news/squadra/chakvetadze-e-bianconero) match. Separate conflict outside the 15 — Lucca Q105620383 still had an open Udinese statement from July 2024 despite [Napoli signing](https://sscnapoli.it/news/sscn-ufficiale-lingaggio-di-lucca) and [subsequent loan](https://sscnapoli.it/news/ufficiale-lucca-al-nottingham-forest-fc). Investigate before assignment.
- [Promoted Elversberg](https://www.bundesliga.com/en/bundesliga/clubs/sv-elversberg/squad) — Sirch Q107035469 and Pinckert Q107642880 both lacked positions. No Nicolas Kristof match.
- [Promoted Le Mans](https://www.lemansfc.fr/index.php?section=equipes-masculines) — Sidibé Q66737676 full-back. No Samuel Yohou or Nicolas Kocik match. Stale division label warrants [match evidence](https://lemansfc.fr/index.php?actu=4268&section=actualites-contenu).

Use QIDs with redirect resolution, aliases and dated P54 evidence as leads. Check qualifier precision and simultaneous loans, distinguish citizenship from sporting nationality and career roles from current eligibility. Missing P582 cannot confirm an active spell. No complete statistical or goalkeeper feed emerged. No authenticated vendor records were sampled. See [comparison](DATA_PROVIDER_COMPARISON.md) and [rights](DATA_LICENSING.md).

## Section 4B recheck · 27 December 2026

Both fixture sets were fetched again at the pinned revision. The exact 20/20/20/18/18 matches were checked against [Premier League fixtures](https://www.premierleague.com/en/news/4675097/all-380-fixtures-for-season-2026-27), [Spanish opening round](https://www.laliga.com/laliga-easports/resultados/2026-27/jornada-1), [Serie A calendar](https://images.legaseriea.it/image/private/fl_attachment/prd/blpfycdm1ozusg4otblb.pdf), [Bundesliga table](https://www.bundesliga.com/en/bundesliga/table) and the LFP opening round linked above. [La Liga also confirmed the three promoted clubs](https://www.laliga.com/noticias/laliga-da-la-bienvenida-a-los-siete-clubes-ascendidos-para-la-temporada-2026-27). No participation differences. Fixture labels and participation facts come from [OpenFootball](https://github.com/openfootball/football.json) under CC0. Official pages were consulted for manual verification only. [Club records](../src/data/clubs/2026-27.json) carry individual reference URLs for factual name and colour research. No media or page text imported.

## Five-club follow-up

[28 December 2026 UTC review](PLAYER_PILOT.md) records live first-team comparisons, article evidence and Wikidata identity coverage. No private API calls. No bulk use of official pages.
