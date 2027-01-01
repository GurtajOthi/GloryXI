# GXR · proposal only

Prototype a weekly 1–99 overall only after independent performance validation and a publication decision. No rating engine or player ratings shipped.

## Comparable inputs

Use a single definition of minutes from basic stats. Aggregate by canonical player, role, club, league, season and source revision. Transfers retain previous spells, weighted by minutes after context adjustment. Compute rates as 90 times the sum of observed events divided by matched exposure. Sum denominators for accuracy. Unknowns stay null. Require consistent coverage before comparing cohorts. Suppress an unsupported component across the entire cohort and recalibrate. Never reward missing observations.

[Sample evidence](PITCH_VALIDATION.md) supports passing volume and accuracy, basic defensive actions and starts. Validate sparse shot and xG keys against events before scoring finishing. Test advanced progression and chance creation against independent samples. Exclude physical traits, proprietary ratings, unobserved positional minutes and incomparable advanced minutes. Use tracking only with comparable units and coverage.

## Proposed role weights

Percentile each metric in its peer group with outlier caps. Orient error measures downward. These starting weights need held-out evaluation.

| Peer group                 | Components and weights (%)                                     |
| -------------------------- | -------------------------------------------------------------- |
| GK                         | Shot stopping 45, distribution 25, claims 15, sweeping 15      |
| CB                         | Defending 40, duels 25, build-up 25, discipline 10             |
| Full-back / wing-back      | Defending 30, progression 30, creation 25, duels 15            |
| Holding / central midfield | Retention 30, progression 30, defending 25, creation 15        |
| Attacking midfield / wide  | Creation 35, progression 25, open-play threat 25, retention 15 |
| CF / ST                    | Non-penalty threat 40, finishing 20, link play 25, duels 15    |

Use shot quality faced and saves together for keepers. Shrink goals prevented per shot toward average and require meaningful shot counts. Avoid duplicate credit for correlated measures. Compare defensive volume per opposition possession and passing per team possession only when reliable team exposure exists. Estimate opponent and league adjustments from out-of-sample results with shrinkage toward neutral. Test promoted and transferred cohorts separately. Do not impose a fixed promotion or age penalty.

## Confidence and release

Start with a peer median prior. Discount prior-season minutes by half. Use effective minutes divided by effective minutes plus 900 as a trial reliability weight, with separate attempt and shot priors. A substitute with 90 effective minutes gets about 9% observed influence. Below 270 current minutes with no reliable history, withhold the rating. Flag low confidence until 900. Validate thresholds for young players. Test a capped 10% recent-form adjustment from the last five games without duplicating exposure. Hold out later matches and test stability by role and league before choosing a monotonic 1–99 calibration.

Recompute weekly after corrections. Version inputs, cohort definitions, weights, calibration and confidence. Pin the snapshot at tournament start and at daily challenge creation if licensed. Never rewrite finished tournaments.

## 4D.1 evidence update

[Actual inputs](STATISTICS_DICTIONARY.md). No ratings generated. The earlier weights are hypotheses. Reliability below describes feasibility, pending holdout validation.

| Attribute              | Candidate evidence                       | Decision and bias to test                                                    |
| ---------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| Shooting               | matched shots, target rate, xG per shot  | Partial. Compare forwards by chance quality and open-play exposure.          |
| Finishing              | goals above matched xG                   | Weak on small samples. Remove penalties and shrink by shot count.            |
| Passing                | completions, attempts, progression       | Strongest coverage. Adjust for role, pass difficulty and possession.         |
| Creativity             | xA, key passes, SCA                      | Partial. Separate set pieces and avoid counting related actions twice.       |
| Dribbling              | take-on outcomes, carries                | Conditional. Compare similar wide roles and require attempts.                |
| Ball control           | miscontrols and dispossessions per touch | Proxy. Pressure and total loss data incomplete.                              |
| Defending              | interceptions, clearances, tackle counts | Activity proxy. Adjust for opposition possession and deep blocks.            |
| Physical effectiveness | aerial and ground contest outcomes       | Proxy for duel effectiveness only. No comparable speed, stamina or strength. |
| Attacking movement     | box touches, xG chain                    | Weak involvement proxy. Off-ball runs unobserved.                            |
| Tactical involvement   | actions, touches, progression            | Context only. Team style and instruction dominate.                           |
| Discipline             | card events, fouls                       | Partial. Adjust for exposure, role and refereeing.                           |
| Shot stopping          | reconciled saves and post-shot residual  | Conditional on keeper attribution, faced shot quality and sample size.       |
| Distribution           | pass counts, long accuracy               | Supported with risk adjustment. Separate launches and short buildup.         |
| Handling               | diving saves, claims, punches            | Weak. Secure holds and rebound outcomes missing.                             |
| Aerial command         | high claims, advanced claims won         | Partial. Cross opportunities and comparable definitions needed.              |
| Sweeping               | keeper sweeper events                    | Activity only. Adjust for line height and opportunity.                       |
| Penalties              | linked attempts and saves                | Withhold. Sparse and incomplete including misses.                            |

Current player-competition groups below 180, 180–449, 450–899, 900–1,799 and 1,800+ minutes numbered 26, 21, 26, 52 and 0, plus one withheld. Previous controls numbered 30, 1, 4, 1 and 3. Transfers create separate competition groups. Never use these incomplete controls as full-season baselines.

For 4E test shrinkage by opportunities with held-out match splits. One additional success changes a fixed three-shot rate by 33.3 points, five keeper attempts by 20, ten aerials by 10 and 800 passes by 0.125. Treat the first three as exploratory. Estimate different stabilization curves by position and metric. Flag outliers for evidence review before capping. Fit opponent, league and team quality effects only with sufficient overlap. Split tactical spells, injuries and substitute usage, discount older evidence and back-test before Section 6. No automatic injury or youth penalty.

## Domestic season · 4D.2

[Season evidence](SEASON_PERFORMANCE.md) supports testing separate role and league samples. Median covered shots per appearance for CB, CM and ST were 0, 1 and 2. Median completed passes were 38, 27 and 8. Starters had median 90 minutes against 18 for substitutes. Examine game state and team possession before comparing per-90s. Screen extremes such as 166 completions in one CM appearance. Test 450 and 900 minute sensitivity, 30 attempts for finishing, 200 passes and 50 keeper targets as provisional review thresholds. Shrink low samples and separate penalties. Test opponent and team effects within leagues before considering any cross-league adjustment. Use creation, progression and recoveries with coverage controls. Touch location proxies movement and duels proxy contest outcomes. Neither establishes speed, stamina or strength. Model values require definition checks. No scoring or normalization here.

## 4D.3 · [Historical domestic evidence](HISTORICAL_PERFORMANCE.md)

December holdout mean absolute errors for current only / 30-55-15 / lowest observed approach were 4.496 / 4.574 / 4.254 points for passing (adaptive, n=881), 0.189 / 0.186 / 0.181 goals per 90 (exposure, n=863), 11.647 / 12.343 / 10.863 points for saves (decay, n=67) and 11.715 / 11.473 / 11.255 points for conversion (partial pooling, n=473). Use matched opportunities, test recency per metric and shrink thin samples. A single month in a returning-player cohort cannot set final weights. Repeat across dates and transfer strata. Do not score a missing season, extended absence or unsupported competition as failure.

## 4E input feasibility

Use the [evidence policy](NORMALIZATION.md) for every row. K denotes prior exposure, rank floor K/4 plus minutes and completeness gates. Use measured current midranks in each reviewed role. Retain separate prior evidence only, with the named challenger for retesting. Missing or disputed measures stay unknown. Outfield means each non-GK role separately. No production weights.

| Domain               | Field or paired inputs                                              | Role and K                 | History experiment and limit                      |
| -------------------- | ------------------------------------------------------------------- | -------------------------- | ------------------------------------------------- |
| Shooting             | total_shots /90, onTarget / attempts                                | Outfield 450 min, 25 shots | Decay, chance mix                                 |
| Finishing            | shotGoals / attempts, nonPenaltyGoals /90                           | Outfield 30 shots, 900 min | Pool, sparse penalties and chance quality         |
| Passing              | accurate_passes / accurate_passes_total                             | All 150 passes             | Decay, safe passes inflate totals                 |
| Creativity           | expected_assists and adv.passing.key_passes /90                     | Outfield 450 min           | Separate seasons, model and set pieces            |
| Dribbling            | dribbles_succeeded / dribbles_succeeded_total                       | Outfield 30 attempts       | Pool, opponent selection                          |
| Ball control         | dispossessed /90 inverse                                            | Outfield 450 min           | Separate, touches confound losses                 |
| Defending            | interceptions and defensive_actions /90                             | Outfield 450 min           | Separate, pressure dependent                      |
| Duel effectiveness   | ground_duels_won or aerials_won / respective totals                 | Outfield 40 duels          | Pool, no physical strength inference              |
| Attacking movement   | touches_opp_box /90                                                 | Outfield 450 min           | Separate, proxy for involvement only              |
| Tactical involvement | touches /90, adv.passing.progressive_passes / passes from same feed | All 450 min, 150 passes    | Pool, system dependent                            |
| Discipline           | yellow and fouls /90 inverse                                        | Outfield 900 and 450 min   | Separate, referee effects                         |
| Shot stopping        | verifiedSaves / faced, prevented / faced                            | GK 50 shots                | Pool, missing shot attribution                    |
| Distribution         | accurate_passes and long_balls_accurate / paired totals             | GK 150 and 50 attempts     | Decay, style and pressure                         |
| Handling             | saves, punches                                                      | GK descriptive only        | No reliable catch difficulty or spill denominator |
| Aerial command       | keeper_high_claim /90                                               | GK 450 min                 | Separate, no complete cross opportunities         |
| Sweeping             | keeper_sweeper /90                                                  | GK 450 min                 | Separate, defensive line effects                  |
| Penalties            | linkedPenalties and saved_penalties                                 | GK descriptive only        | Sparse, no validated rank threshold               |

Prefer one signal per overlapping family. Current ST goals per 90 correlated 0.962 with non-penalty goals per 90 (153 pairs) and 0.894 with conversion (144). Avoid triple credit. Keep shot volume, passing involvement, chance creation, defensive actions and duel effectiveness distinct. Use save rate as a baseline, prevention as an experimental alternative. Tracking appears only in current English matches, with top speed on 5,355 of 5,550 observations. Avoid speed, stamina and strength scores. Carries and duels describe actions.
