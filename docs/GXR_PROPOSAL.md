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
