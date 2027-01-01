import json
from collections import Counter, defaultdict
from itertools import combinations
from time import monotonic
from evidence import group, save, ROLES, SEASONS
from metrics import (SPECS, KEEP, FIELD, PAIRS, sample, distribution, comparable,
                     evaluate, qualifies, corr)


def summarize(folder, members, rows):
    games = group((r for r in rows if r['id'] in members),lambda r:(r['id'],r['season']))
    profiles = {}
    cohorts = defaultdict(list)
    histories = Counter()
    coverage = []
    for i,p in members.items():
        role = p['primary']
        history = ('both','current only','prior only','neither')[2*int(not games[i,SEASONS[1]])+int(not games[i,SEASONS[0]])]
        histories[history]+=1
        profiles[i] = profile = dict(id=i,name=p['name'],role=role,history=history,seasons={},
                                     technical=True,rosterEligible=p['ready'],gameplay=False,publication=False,commercial=False)
        for season in SEASONS:
            g = games[i,season]
            metrics = {}
            profile['seasons'][season] = dict(matches=[r['match'] for r in g],metrics=metrics)
            if not p['ready'] or not g:
                continue
            assert role in ROLES
            for k in SPECS:
                if (role=='GK' and k in FIELD) or (role!='GK' and k in KEEP):
                    continue
                m = sample(g,k)
                m['split'] = [sample(g[j::2],k)['raw'] for j in range(2)]
                metrics[k] = m
                cohorts[season,role,k].append(m)
    print('History',histories,flush=True)
    started=monotonic()
    ds = {key:distribution(ms,key[2]) for key,ms in cohorts.items()}
    choices = {}
    comparisons = []
    for s in SEASONS:
        for a,b in PAIRS:
            for k in SPECS:
                if k in KEEP:
                    continue
                left,right = ds[s,a,k][0],ds[s,b,k][0]
                similar = comparable(left,right)
                merged = distribution(cohorts[s,a,k]+cohorts[s,b,k],k)
                comparisons.append(dict(season=s,roles=a+'/'+b,metric=k,left=left['n'],right=right['n'],similar=similar))
                if similar and merged[0]['n']>=20:
                    ds[s,a+'/'+b,k]=merged
                    for role in (a,b):
                        if ds[s,role,k][0]['n']<20:
                            choices[s,role,k]=a+'/'+b
    print('Distribution seconds',monotonic()-started,flush=True)
    save(folder,'peerTests',comparisons)
    keys = 'n observations minutes stability mean sd iqr mad minimum maximum zeroShare skew p5 p10 p25 p50 p75 p90 p95 p99'.split()
    save(folder,'distributions',(dict(season=s,role=r,metric=k,**{key:d.get(key) for key in keys})
                                 for (s,r,k),(d,_) in sorted(ds.items())))
    records, readiness = [],[]
    pairs = defaultdict(list)
    (folder/'profiles').mkdir()
    for i,p in profiles.items():
        role = p['role']
        for season,data in p['seasons'].items():
            metrics = data['metrics']
            g = games[i,season]
            for k,m in metrics.items():
                peer = choices.get((season,role,k),role)
                dist,xs = ds[season,peer,k]
                old = p['seasons'][SEASONS[0]]['metrics'].get(k)
                history = season==SEASONS[1] and bool(old and qualifies(old,k))
                m.update(peer=peer,n=len(xs),**evaluate(m,k,dist,xs,history))
                records.append(dict(id=i,name=p['name'],role=role,season=season,clubs=' '.join(sorted({r['club'] for r in g})),
                                    leagues=' '.join(sorted({r['league'] for r in g})),metric=k,
                                    **{key:m.get(key) for key in 'numerator exposure minutes apps starts coverage raw adjusted rank peer n unit direction weight confidence history reason z robust clipped log'.split()}))
            valid = {k:m['raw'] for k,m in metrics.items() if m['rank'] is not None}
            for a,b in combinations(sorted(valid),2):
                pairs[season,role,a,b].append((valid[a],valid[b]))
            strong = sum(m['confidence'] in ('high','very high') for m in metrics.values())
            coverage.append(dict(id=i,name=p['name'],role=role,league=members[i]['leagueId'],season=season,
                eligible=p['rosterEligible'],apps=len(g),history=p['history'],metrics=len(metrics),ranked=len(valid),strong=strong))
        now = coverage[-1]
        p['statistical']=bool(now['ranked'])
        p['readiness']=('position review' if not p['rosterEligible'] else 'insufficient history' if p['history']=='neither'
            else 'prior only' if not now['apps'] else 'limited evidence' if not now['ranked'] else
            'standard evidence' if now['strong']>=3 else 'adjust confidence')
        readiness.append(dict(**now,readiness=p['readiness']))
        (folder/'profiles'/(i+'.json')).write_text(json.dumps(p,allow_nan=False,separators=(',',':')))
    save(folder,'correlations',(dict(season=s,role=r,first=a,second=b,n=len(v),pearson=corr(v))
         for (s,r,a,b),v in sorted(pairs.items()) if len(v)>=20))
    save(folder,'history',readiness)
    save(folder,'confidence',coverage)
    save(folder,'normalized',records)
    save(folder,'goalkeepers',(r for r in records if r['role']=='GK'))
    save(folder,'coverage',(dict(season=s,scope=k,value=v,members=len(g),eligible=sum(r['eligible'] for r in g),
        observed=sum(bool(r['apps']) for r in g),normalized=sum(bool(r['ranked']) for r in g),measurements=sum(r['ranked'] for r in g))
        for k in ['league','role','all'] for (s,v),g in group(coverage,lambda r:(r['season'],r.get(k) or '-')).items()))
    ranked = [r for r in records if r['rank'] is not None]
    print('Ranked',len({r['id'] for r in ranked}),len(ranked),'of',len(records),Counter(r['confidence'] for r in records),flush=True)
