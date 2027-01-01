"""Rolling one-month forecasts. Never consult canonical ID or reviewed roster."""
from collections import Counter, defaultdict
from datetime import date
from math import sqrt
from statistics import mean, stdev
from evidence import group, save, MIN
from metrics import SPECS, scale, usable

TARGETS = dict(passing=40, goals=90, stopping=4, conversion=3, clearances=90, progression=40, preventionPerShot=4)
CUTS = ['2025-11','2026-02','2026-04','2026-09','2026-10','2026-11','2026-12']


def blocks(g,cut):
    year = int(cut[:4])-int(cut[5:]<'07')
    train = [r for r in g if r['date'][:7]<cut]
    current = [r for r in train if r['season'].startswith(str(year))]
    return train[:len(train)-len(current)],current,[r for r in g if r['date'][:7]==cut]


def role_of(train):
    counts = Counter(r['grid'] for r in train if r['grid'])
    return counts.most_common(1)[0][0] if counts else 'unknown'


def measure(rows,k,cut=None):
    a,b,_ = SPECS[k]
    x=d=m=0
    for r in rows:
        if not usable(r,k):
            continue
        w = .5**((cut-date.fromisoformat(r['date'])).days/120) if cut else 1
        x+=r['stats'][a]*w
        d+=r['stats'][b]*w
        m+=r['stats'][MIN]*w
    return (scale(k)*x/d if d else None,d,m)


def predict(old,now,k,day,prior):
    base,d,m = measure(now,k)
    if base is None:
        return {}
    out = dict(current=base,opportunity=measure(old+now,k)[0],decay=measure(old+now,k,day)[0])
    hist,h,t = measure(old,k)
    K = SPECS[k][2]
    if prior is not None:
        for factor in (.5,1,2):
            out['pool'+str(factor)]=(base*d+prior*K*factor)/(d+K*factor)
    if hist is not None:
        out.update(previous=hist,minutes=(base*m+hist*t)/(m+t),adaptive=(base*d+hist*h*.5)/(d+h*.5),
                   priorShrink=(base*d+hist*min(h,K))/(d+min(h,K)))
        first,last = measure(now[:-5],k)[0],measure(now[-5:],k)[0]
        if first is not None and last is not None:
            out['fixed']=.3*hist+.55*first+.15*last
    for n in (3,5,10,30,60,90):
        recent = now[-n:] if n<=10 else [r for r in now if (day-date.fromisoformat(r['date'])).days<=n]
        if recent and (n>10 or len(recent)==n):
            rate = measure(recent,k)[0]
            if rate is not None:
                out['last'+str(n)]=rate
    return out


def summarize(g):
    errors = [r[1] for r in g]
    delta = [abs(e)-abs(b) for _,e,b in g]
    players = group(list(zip(g,delta)),lambda x:x[0][0])
    changes = [mean(x[1] for x in v) for v in players.values()]
    return dict(n=len(g),players=len(players),mae=mean(map(abs,errors)),rmse=sqrt(mean(e*e for e in errors)),
                bias=mean(errors),pairedDelta=mean(delta),playerDelta=mean(changes),
                playerSE=stdev(changes)/sqrt(len(changes)) if len(changes)>1 else None)


def forecast(folder,rows):
    games = defaultdict(list)
    for r in rows:
        # Historical grid only. No retrospective keeper labels or reserve keeper attribution.
        if r['grid']=='GK' or 'saves' not in r['stats']:
            games[r['pid']].append(dict(r,keeper='specialist' if r['grid']=='GK' else 'outfield'))
    errors = defaultdict(list)
    for cut in CUTS:
        day = date.fromisoformat(cut+'-01')
        phase = 'final' if cut==CUTS[-1] else 'calibration'
        contexts = {}
        peers = defaultdict(list)
        for pid,g in games.items():
            old,now,test = blocks(g,cut)
            role = role_of(old+now)
            peers[role].extend(old+now)
            if now and test:
                contexts[pid]=(old,now,test,role)
        priors = {(r,k):measure(g,k)[0] for r,g in peers.items() for k in TARGETS}
        for pid,(old,now,test,role) in contexts.items():
            minutes = sum(r['stats'].get(MIN,0) for r in now)
            segment = ('keeper' if role=='GK' else 'defence' if role in ['RB','LB','CB']
                       else 'attack' if role in ['LW','RW','ST','CF'] else 'unknown' if role=='unknown' else 'middle')
            cohorts = ['all',segment]
            if not old:
                cohorts.append('without prior')
            if len({r['club'] for r in old+now})>1:
                cohorts.append('mover')
            if minutes<360:
                cohorts.append('low minutes')
            if sum(r['starter'] for r in now)>=8:
                cohorts.append('established')
            if not old and len(now)<=5:
                cohorts.append('newly observed')
            for k,minimum in TARGETS.items():
                actual,d,_ = measure(test,k)
                if d<minimum:
                    continue
                methods = predict(old,now,k,day,priors[role,k])
                if methods:
                    exposure=measure(now,k)[1]/SPECS[k][2]
                    cohorts_for_metric=cohorts+['K band '+('under quarter' if exposure<.25 else 'quarter to one' if exposure<1 else 'one to two' if exposure<2 else 'two plus')]
                for method,value in methods.items():
                    result = (pid,value-actual,methods['current']-actual)
                    errors[cut,k,'all',method].append(result)
                    for c in cohorts_for_metric:
                        errors[phase,k,c,method].append(result)
                    if 'fixed' in methods:
                        errors[phase,k,'fixed overlap',method].append(result)
    table = [dict(period=p,metric=k,cohort=c,method=m,**summarize(g)) for (p,k,c,m),g in sorted(errors.items())]
    save(folder,'chronology',table)
    save(folder,'weighting',(r for r in table if r['period'] in ('calibration','final') and r['cohort']=='all'))
