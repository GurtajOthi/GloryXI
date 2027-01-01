"""Observed environment, without assigning possession or causal strength."""
from collections import defaultdict
from statistics import mean, median
from evidence import group, save, MIN, SEASONS
from metrics import sample, corr


def investigate(folder,rows):
    teams = group(rows,lambda r:(r['match'],r['club']))
    env = {}
    for key,g in teams.items():
        # Only complete team totals. Never approximate possession.
        if all('total_shots' in r['stats'] and 'shot count conflict' not in r['flags'] for r in g if r['keeper']=='outfield'):
            env[key]=sum(r['stats']['total_shots'] for r in g if r['keeper']=='outfield')
    contexts = []
    for (s,l,grid,host),g in group(rows,lambda r:(r['season'],r['league'],r['grid'],r['host'])).items():
        context = dict(season=s,league=l,grid=grid,home=host,apps=len(g))
        for k in ['goals','nonPenaltyGoals','shotQuality','passing','progression','defensive_actions','clearances','saves','stopping','preventionPerShot']:
            context[k]=sample(g,k)['raw']
        contexts.append(context)
    save(folder,'contexts',contexts)
    results = []
    movers = defaultdict(list)
    for pid,g in group(rows,lambda r:r['pid']).items():
        seasons = group(g,lambda r:r['season'])
        for season,h in seasons.items():
            for part in [0,1]:
                subset = [r for r in h[part::2] if (r['match'],r['opponent']) in env and r['stats'].get(MIN)==90 and r['starter']]
                if len(subset)<3:
                    continue
                opp = sum(env[r['match'],r['opponent']] for r in subset)
                if opp and all('clearances' in r['stats'] for r in subset):
                    raw=mean(r['stats']['clearances'] for r in subset)
                    results.append(dict(pid=pid,season=season,part=part,apps=len(subset),opponentShots=opp/len(subset),
                                        raw=raw,perOpponentShot=raw*len(subset)/opp))
        if len(seasons)!=2:
            continue
        a,b = [seasons[s] for s in SEASONS]
        def modal(h):
            counts = group([r for r in h if r['grid']],lambda r:r['grid'])
            return max(counts,key=lambda k:len(counts[k])) if counts else None
        role = modal(a)
        if not role or role!=modal(b) or any(len({r['league'] for r in h})!=1 for h in (a,b)):
            continue
        for k in ['passing','goals','clearances','progression','stopping']:
            left,right=sample(a,k),sample(b,k)
            if min(left['minutes'],right['minutes'])>=450 and None not in (left['raw'],right['raw']):
                movers[role,a[0]['league'],b[0]['league'],k].append(right['raw']-left['raw'])
    save(folder,'pressure',results)
    pairs = [g for g in group(results,lambda r:(r['pid'],r['season'])).values() if len(g)==2]
    print('Pressure pairs',len(pairs),[corr([(a[k],b[k]) for a,b in pairs]) for k in ('raw','perOpponentShot')])
    save(folder,'leagues',(dict(grid=r,origin=a,destination=b,metric=k,n=len(v),meanChange=mean(v),
          medianChange=median(v),sameLeagueControl=mean(movers[r,a,a,k]) if movers.get((r,a,a,k)) else None,multiplier=1)
          for (r,a,b,k),v in sorted(movers.items())))
