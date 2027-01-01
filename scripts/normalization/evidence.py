"""Read-only audit. Each row is one appearance, never an unused substitute."""
import csv
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path('.private-data/normalization')
SOURCE = ROOT/'sources'
SEASONS = ('2025/2026', '2026/2027')
MIN = 'minutes_played'
ROLES = 'GK CB LB RB LWB RWB CDM CM CAM LM RM LW RW CF ST'.split()


def group(rows, key):
    groups = defaultdict(list)
    for r in rows:
        groups[key(r)].append(r)
    return groups


def save(folder, name, rows):
    with (folder/(name+'.csv')).open('w', newline='', encoding='utf-8-sig') as f:
        writer = None
        for r in rows:
            if writer is None:
                writer = csv.DictWriter(f, list(r))
                writer.writeheader()
            writer.writerow({k: "'"+v if isinstance(v,str) and v.startswith(('=', '+','-','@')) else v for k,v in r.items()})


def load():
    roster = [p for c in json.loads((SOURCE/'roster.json').read_text()) for p in c['players'] if p['member']]
    members = {p['id']:p for p in roster}
    assert len(members)==len(roster)==2593 and sum(p['ready'] for p in roster)==2286
    rows = []
    mapping = defaultdict(set)
    for season, path in zip(SEASONS, sorted(SOURCE.glob('*.ndjson')), strict=True):
        with path.open() as f:
            for r in map(json.loads,f):
                assert r['season']==season and r['match'] and r['pid'] and r['club']!=r['opponent']
                assert season[:4]+'-07'<=r['date']<min(season[-4:]+'-07','2027-01-01')
                if r['id']:
                    mapping[r['pid']].add(r['id'])
                rows.append(r)
    assert all(len(ids)==1 for ids in mapping.values())
    assert len(set((r['match'],r['pid']) for r in rows))==len(rows)==78260
    assert len(set((r['match'],r['id'] or r['pid']) for r in rows))==len(rows)
    totals = [len({r[k] for r in rows}) for k in ('match','league','club','pid')]
    print('Fixtures leagues clubs provider IDs linked',totals,len({r['id'] for r in rows if r['id']}),flush=True)
    assert totals==[2516,5,110,3342]
    return members, sorted(rows,key=lambda r:(r['date'],r['match'],r['pid']))


def audit(folder, rows):
    exceptions = []
    zeros = Counter()
    for r in rows:
        s = r['stats']
        reasons = list(r['flags'])
        if not r['id']:
            reasons.append('no permanent link')
        for k,x in s.items():
            assert math.isfinite(x)
            if x==0:
                zeros[r['season'],k,r['source'].get(k,'direct')]+=1
            if (k.endswith(('accuracy','_pct','claim_rate')) and not k.endswith('shot_accuracy') and not 0<=x<=100
                or k+'_total' in s and not 0<=x<=s[k+'_total']
                or k==MIN and not 0<x<=130):
                reasons.append('range '+k)
        if reasons:
            exceptions.append(dict(match=r['match'],player=r['pid'],season=r['season'],club=r['club'],reason=' | '.join(reasons)))
    save(folder,'exceptions',exceptions)
    for name,keys in [('fixtures','match'),('spells','pid season club'),('players','pid'),('clubs','season club'),
                      ('grids','season grid'),('competitions','season league'),('seasons','season')]:
        groups = group(rows,lambda r:tuple(r.get(k) for k in keys.split()))
        save(folder,name,(dict(**dict(zip(keys.split(),key)),apps=len(g),providers=len({r['pid'] for r in g}),
              held=sum(MIN not in r['stats'] for r in g),flags=sum(bool(r['flags']) for r in g),
              unlinked=sum(not r['id'] for r in g),minutes=sum(r['stats'].get(MIN,0) for r in g),
              starts=sum(r['starter'] for r in g)) for key,g in groups.items()))
    return zeros


def fields(folder, zeros, specs):
    pins = json.loads((SOURCE/'pins.json').read_text())
    tables = []
    tracking = []
    for season,root,version in zip(SEASONS,('prior','season'),('previous','current')):
        directory = ROOT.parent/root/pins[version]/'reports'
        def read(name):
            with (directory/(name+'.csv')).open(encoding='utf-8-sig') as f:
                return list(csv.DictReader(f))
        tables.append({r['key']:r for r in read('dictionary')})
        tracking.extend(dict(season=season,**r) for r in read('coverage') if r['key'].startswith('physical_') and '-1' in r['scope'])
    save(folder,'tracking',tracking)
    result = []
    for k in sorted(set.union(*(set(t) for t in tables))):
        uses = [name for name,(a,b,_) in specs.items() if k in (a,b)]
        rates = [float(t[k]['after']) if k in t else 0 for t in tables]
        if k.startswith(('physical_','fantasy')) or min(rates)<30:
            grade,reason='F','tracking gaps, proprietary composite or <30% floor'
        elif not uses or min(rates)<70:
            grade,reason='E','unvalidated for ranking or <70% floor'
        elif k.startswith('adv.') or abs(rates[1]-rates[0])>5 or min(rates)<85:
            grade,reason='D','secondary model, >5pp drift or <85% floor'
        elif min(rates)<95 or k in ('goals','assists','yellow','prevented','cleanSheet'):
            grade,reason='C','partial or sparse outcome'
        elif k in ('touches',MIN,'accurate_passes','accurate_passes_total'):
            grade,reason='A','high coverage volume or exposure'
        else:
            grade,reason='B','high coverage, sample dependent'
        for season,t in zip(SEASONS,tables):
            r=t.get(k,{})
            scope='specialist' if k.startswith(('keeper_','saves','adv.goalkeeping.')) or k in 'verifiedSaves cleanSheet faced prevented linkedPenalties saved_penalties goals_prevented goals_conceded punches player_throws expected_goals_on_target_faced'.split() else 'outfield' if k in 'total_shots ShotsOnTarget ShotsOffTarget expected_goals goals assists attempts shotGoals shotXg aboveExpected nonPenaltyGoals penaltyAttempts penaltyGoals onTarget'.split() else 'all'
            result.append(dict(season=season,key=k,scope=scope,grade=grade,reason=reason,
                directZeros=zeros[season,k,'direct'],eventZeros=zeros[season,k,'events'],derivedZeros=zeros[season,k,'derived'],
                driftPP=rates[1]-rates[0],uses=' '.join(uses),denominators=' '.join(sorted({specs[u][1] for u in uses})),
                risk='opportunity and defence' if scope=='specialist' else 'shot selection and tactics' if scope=='outfield' else 'role, team and feed selection',
                **{col:r.get(col) for col in tables[0][next(iter(tables[0]))] if col not in ('scope','key')}))
    save(folder,'reliability',result)
