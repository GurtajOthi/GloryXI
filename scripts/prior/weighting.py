"""Chronological diagnostics. Run after prior and season CSV exports."""
import csv
import json
import math
from collections import defaultdict, Counter
from datetime import date
from pathlib import Path

root = Path('.private-data/prior')
revision = root / json.loads((root/'head.json').read_text())['key']
baseline = root / json.loads((revision/'revision.json').read_text())['baseline']
target = revision/'reports'
split = '2026-12-01'
groups = defaultdict(list)
roles = defaultdict(Counter)
for folder in (baseline/'reports', target):
    with (folder/'catalogue.ndjson').open() as stream:
        for r in map(json.loads, stream):
            # Provider-keyed cohort avoids using today's club or position as a predictor.
            if r['date']<split and r.get('observedRole'):
                roles[r['pid']][r['observedRole']]+=1
            groups[r['pid']].append((r['date'], r['season'], r['stats']))

strategies = ['current','30-55-15','minutes','opportunities','adaptive','decay','partial pooling']
rows = []
for metric, numerator, denominator, scale, threshold in [
    ('passing','accurate_passes','accurate_passes_total',100,40),
    ('goals90','goals','minutes_played',90,90),
    ('saveRate','verifiedSaves','faced',100,4),
    ('conversion','shotGoals','attempts',100,3)
]:
    def measure(matches, decay=False):
        num = opp = minutes = 0
        for day, _, stats in matches:
            if any(k not in stats for k in (numerator, denominator, 'minutes_played')):
                continue
            weight = .5 ** ((date.fromisoformat(split)-date.fromisoformat(day)).days/120) if decay else 1
            num += weight*stats[numerator]
            opp += weight*stats[denominator]
            minutes += weight*stats['minutes_played']
        return (scale*num/opp if opp else None, opp, minutes)

    # Use historical starting grids only. Unknown grid falls back to the whole training cohort.
    prior_role = {pid:counts.most_common(1)[0][0] for pid,counts in roles.items()}
    train = defaultdict(list)
    for pid,games in groups.items():
        for g in games:
            if g[0]<split:
                train['all'].append(g)
                if pid in prior_role:
                    train[prior_role[pid]].append(g)
    means = {k:measure(g)[0] for k,g in train.items()}
    errors = defaultdict(list)
    for pid, games in groups.items():
        games.sort(key=lambda r: r[0])
        prior = [r for r in games if r[1]=='2025/2026' and r[0]<split]
        now = [r for r in games if r[1]=='2026/2027' and r[0]<split]
        test = [r for r in games if split<=r[0]<'2027-01-01' and r[1]=='2026/2027']
        actual, volume, _ = measure(test)
        if len(now)<6 or volume<threshold:
            continue
        blocks = [measure(g) for g in (prior, now[:-5], now[-5:])]
        if any(v is None for v,_,_ in blocks):
            continue
        def blend(weights):
            return sum(b[0]*w for b,w in zip(blocks, weights))/sum(weights)
        minutes = [b[2] for b in blocks]
        if sum(minutes)<=0:
            continue
        confidence = min(1, measure(now)[1]/(threshold*10))
        role_mean = means.get(prior_role.get(pid))
        center = means['all'] if role_mean is None else role_mean
        pooled, opp, _ = measure(prior+now)
        shrunk = (pooled*opp + center*threshold*3)/(opp + threshold*3)
        predictions = [measure(now)[0],blend([.30,.55,.15]),blend(minutes),
                       measure(prior+now)[0],
                       confidence*measure(now)[0]+(1-confidence)*blocks[0][0],
                       measure(prior+now, True)[0],shrunk]
        for strategy, prediction in zip(strategies, predictions):
            errors[strategy].append(prediction-actual)
    for method, e in errors.items():
        rows.append(dict(metric=metric,method=method,split=split,n=len(e),minimumTestVolume=threshold,
                         mae=sum(map(abs,e))/len(e),rmse=math.sqrt(sum(x*x for x in e)/len(e))))
with (target/'weighting.csv').open('w',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
