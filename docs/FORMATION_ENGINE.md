# Formation engine

The source of truth is `src/engine/formations.ts`. Each formation has a stable ID, name, description, tactical characteristics and ordered lines from attack to defence. The builder appends one keeper, derives a role and eligible position for each slot, and distinguishes repeated roles by side. A three-player CB line has LCB, CB and RCB, all displayed as CB.

| Formation     | Structure                                       |
| ------------- | ----------------------------------------------- |
| 4-3-3         | Three CMs behind two wingers and a striker      |
| 4-3-3 Holding | Two CMs above a CDM                             |
| 4-3-3 Attack  | A CAM above two CMs                             |
| 4-4-2         | Two strikers and a flat midfield                |
| 4-2-3-1       | Wide midfielders and a CAM above a double pivot |
| 4-1-2-1-2     | A narrow diamond and two strikers               |
| 3-5-2         | Five midfielders including a holding role       |
| 3-4-3         | Wingers and a flat midfield                     |
| 5-3-2         | Two wing-backs flanking three CBs               |
| 4-3-2-1       | Two CFs supporting an ST                        |
| 4-2-2-2       | Two CAMs above a double pivot                   |

Coordinates are fractions of the pitch measured from the upper left. Wider spacing toward the bottom follows perspective. The SVG projects independently so text stays upright. Extra rows get a taller field. Verify geometry with the viewport matrix whenever spacing changes.

## Eligibility and reassignment

`eligibility.ts` tests the version's primary role first, then its explicit secondary positions. A GK stays in goal even if malformed secondary data suggests otherwise. Incompatible assignments are excluded. Secondary fit is a category only. No rating deduction applies.

The matching routine in `squad.ts` uses dynamic programming. Each player in existing pitch order extends every feasible set of occupied destination slots by one unused eligible slot. An eleven-bit mask represents each set. Only the lowest-cost path for a given mask survives because the remaining choices depend solely on which slots are occupied. At most 2,048 masks exist per step.

A secondary role costs 1,000, changing slot ID costs 20, and Euclidean distance adds less than 1.42 per player. Across eleven players, each priority outweighs all lower priorities combined. Stable traversal breaks exact ties. A versatile CM can therefore move to CDM to leave two CM slots for specialists. A greedy first choice could block that solution.

Only a complete path for all existing footballers can replace the squad. A failed change keeps the original formation and assignments. The same validator also checks ordinary placements, moves, swaps and restore actions.
