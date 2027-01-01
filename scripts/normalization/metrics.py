"""Measurement policy. K is a transparent prior exposure, never a player observation."""
from bisect import bisect_left, bisect_right
from math import log1p
from statistics import mean, median, pstdev, correlation
from evidence import MIN

KEEP = 'saves keeper_high_claim keeper_sweeper goals_conceded prevented faced expected_goals_on_target_faced cleanSheet'.split()
FIELD = 'goals nonPenaltyGoals assists total_shots expected_assists adv.passing.key_passes defensive_actions interceptions clearances dispossessed touches_opp_box yellow fouls adv.carrying.progressive_carries'.split()
# numerator, denominator, exposure for equal peer and observed weight
SPECS = {k:(k,MIN,900 if k in ('goals','assists','yellow','nonPenaltyGoals','prevented','cleanSheet') else 450)
         for k in KEEP+FIELD+['touches']}
SPECS.update({
    'passing':('accurate_passes','accurate_passes_total',150),
    'longPassing':('long_balls_accurate','long_balls_accurate_total',50),
    'shotQuality':('shotXg','attempts',30),
    'conversion':('shotGoals','attempts',30),
    'onFrame':('onTarget','attempts',25),
    'ground':('ground_duels_won','ground_duels_won_total',40),
    'aerial':('aerials_won','aerials_won_total',40),
    'dribbling':('dribbles_succeeded','dribbles_succeeded_total',30),
    'progression':('adv.passing.progressive_passes','adv.passing.passes',150),
    'stopping':('verifiedSaves','faced',50),
    'preventionPerShot':('prevented','faced',50)
})
KEEP += ['stopping','preventionPerShot']
FIELD += ['shotQuality','conversion','onFrame','ground','aerial','dribbling']
LOW = ['dispossessed','yellow','fouls']
HIGH = ['goals','nonPenaltyGoals','assists','conversion','onFrame','ground','aerial','dribbling','stopping','preventionPerShot','prevented']
PAIRS = [('LB','RB'),('LW','RW'),('LWB','RWB'),('LM','RM'),('ST','CF')]


def scale(k):
    return 90 if SPECS[k][1]==MIN else 1 if k in ('preventionPerShot','shotQuality') else 100


def usable(r,k):
    a,b,_ = SPECS[k]
    s = r['stats']
    if r['keeper']=='exception' or (k in KEEP and r['keeper']!='specialist') or (k in FIELD and r['keeper']!='outfield'):
        return False
    if 'shot count conflict' in r['flags'] and k in ('conversion','onFrame','total_shots','shotQuality','nonPenaltyGoals'):
        return False
    if not s.get(MIN) or a not in s or b not in s or s[b]<0:
        return False
    return (s[a]>=0 or a=='prevented') and (scale(k)!=100 or s[a]<=s[b])


def sample(g,k):
    a,b,_ = SPECS[k]
    valid = [i for i,r in enumerate(g) if usable(r,k)]
    x = sum(g[i]['stats'][a] for i in valid)
    d = sum(g[i]['stats'][b] for i in valid)
    return dict(used=valid, numerator=x if valid else None, exposure=d if valid else None,
                minutes=sum(g[i]['stats'][MIN] for i in valid), starts=sum(g[i]['starter'] for i in valid),
                apps=len(valid), coverage=len(valid)/len(g) if g else None,
                raw=scale(k)*x/d if d else None)


def quantile(xs,p):
    i = (len(xs)-1)*p
    j = int(i)
    return xs[j]+(i-j)*(xs[min(j+1,len(xs)-1)]-xs[j])


def describe(xs):
    if not xs:
        return {}
    q = {f'p{p}':quantile(xs,p/100) for p in (5,10,25,50,75,90,95,99) if p!=99 or len(xs)>=100}
    mu,sd = mean(xs),pstdev(xs)
    return dict(**q,mean=mu,sd=sd,iqr=q['p75']-q['p25'],mad=median(abs(x-q['p50']) for x in xs),
                minimum=xs[0],maximum=xs[-1],zeroShare=xs.count(0)/len(xs),
                skew=mean(((x-mu)/sd)**3 for x in xs) if sd else None)


def corr(pairs):
    if len(pairs)<10:
        return None
    x,y = zip(*pairs)
    return correlation(x,y) if pstdev(x) and pstdev(y) else None


def percentile(xs,x,inverse=False):
    if len(xs)<20 or xs[0]==xs[-1] or x is None:
        return None
    rank = 50*(bisect_left(xs,x)+bisect_right(xs,x))/len(xs)
    return 100-rank if inverse else rank


def qualifies(m,k):
    return m['raw'] is not None and m['apps']>=3 and m['minutes']>=180 and m['coverage']>=.7 and m['exposure']>=SPECS[k][2]/4


def distribution(samples,k):
    good = [m for m in samples if qualifies(m,k)]
    xs = sorted(m['raw'] for m in good)
    stability = corr([m['split'] for m in good if None not in m['split']])
    return dict(n=len(xs), observations=sum(m['apps'] for m in good),minutes=sum(m['minutes'] for m in good),
                stability=stability, **describe(xs)),xs


def comparable(left,right):
    if min(left['n'],right['n'])<5:
        return False
    width = max(left['iqr'],right['iqr'])
    return width>0 and abs(left['p50']-right['p50'])<=width*.35 and abs(left['p75']-right['p75'])<=width*.6


def evaluate(m,k,dist,xs,history):
    x = m['raw']
    direction = 'lower' if k in LOW else 'higher' if k in HIGH else 'volume or context'
    result = dict(direction=direction,history=history,unit={90:'/90',100:'%',1:'/shot'}[scale(k)],
                  confidence='insufficient',reason='',adjusted=None,rank=None,weight=None)
    if x is None:
        result['reason']='no opportunities' if m['apps'] else 'no valid paired evidence'
        return result
    result['confidence']='very low'
    if len(xs)<20 or not dist['sd']:
        result['reason']='small or constant peer group'
        return result
    w = m['exposure']/(m['exposure']+SPECS[k][2])
    z = (x-dist['mean'])/dist['sd']
    result.update(weight=w,adjusted=w*x+(1-w)*dist['mean'],z=z,
                  robust=(x-dist['p50'])/(1.4826*dist['mad']) if dist['mad'] else None,
                  clipped=max(dist['p5'],min(dist['p95'],x)),
                  log=log1p(x) if dist['minimum']>=0 and x>=0 and dist['skew']>1 else None)
    if not qualifies(m,k):
        result['reason']='below exposure, minutes, appearance or completeness floor'
        return result
    stable = (dist['stability'] or 0)>=.3
    level = 1+int(w>=.4 and m['minutes']>=360)+int(w>=.65 and m['starts']>=6 and m['coverage']>=.9 and stable and len(xs)>=40)
    if level==3 and history and w>=.8 and m['minutes']>=900 and len(xs)>=80 and dist['stability']>=.6:
        level=4
    if not stable or k in ('progression','preventionPerShot','shotQuality') or k.startswith('adv.'):
        level=min(level,2)
    result.update(rank=percentile(xs,x,k in LOW),confidence=['very low','low','moderate','high','very high'][level],
                  reason='weak or unknown split stability' if not stable else 'peer mean regularization')
    return result
