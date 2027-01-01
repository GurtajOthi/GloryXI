"""Generate private reports against the active immutable season revision."""
import sys
import csv
import json
import statistics
from collections import Counter, defaultdict
from pathlib import Path

current_root = Path('.private-data/season')
previous = '--previous' in sys.argv
root = Path('.private-data/prior') if previous else current_root
def read(path):
    return json.loads((root / path).read_text())

head = read('head.json')['key']
revision = read(head + '/revision.json')
out = root / head / 'reports'
out.mkdir(exist_ok=True, mode=0o700)
base = root / revision['pin']

def export(name, rows):
    with (out / (name + '.csv')).open('w', newline='', encoding='utf-8-sig') as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

def group(rows, key):
    result = defaultdict(list)
    for row in rows:
        result[row[key]].append(row)
    return result

def total(games, key):
    values = [g['stats'].get(key) for g in games]
    if games and None not in values:
        return sum(values)

def rate(a, b, scale=100):
    if a is not None and b:
        return scale * a / b

def unique(games, field):
    return len({g[field] for g in games if g[field]})

batches = [read('batches/' + key + '.json') for key in revision['batches']]
rows = [r for b in batches for r in b['rows']]
unlinked = [r for r in rows if not r['id']]
linked = [r for r in rows if r['id']]
people = group(linked, 'id')
index = revision['index']
assert len(people) == len(index)
assert len(set((r['match'], r['pid']) for r in rows)) == len(rows)
squads = json.loads((base / 'catalogue.json').read_text())
roster = [p for c in squads for p in c['players']]
members = {p['id']:p for p in roster if p['member'] and p['identity']}
candidates = {r['id'] for r in csv.DictReader((base/'readiness.csv').open()) if r['candidateForMatchReview']=='true'}
clubs = {r['code']:r['club'] for r in csv.DictReader((base/'clubs.csv').open()) if r['club']}
club_names = {c['players'][0]['clubId']:clubs[c['code']] for c in squads}
usable = {i for i,g in people.items() if any(r['stats'].get('minutes_played',0)>0 and 'accurate_passes' in r['stats'] for r in g)}
core = {i for i in usable if index[i]['complete']}
leagues=[]
for b in batches:
    g=b['rows']
    l=b['league']
    n=unique(g,'match')
    k=[r for r in g if r['keeper']=='specialist']
    leagues.append(dict(league=l,clubs=unique(g,'club'),scheduled=380 if l in ['eng-1','ita-1','esp-1'] else 306,
        played=n,basic=n,advanced=n,events=n,shots=n,lineups=n,observed=unique(g,'pid'),linked=unique(g,'id'),
        unmatched=unique(g,'pid')-unique(g,'id'),apps=len(g),linkedApps=sum(bool(r['id']) for r in g),
        unused=len(b['unused']),timed=sum('minutes_played' in r['stats'] for r in g),
        advancedLines=sum('adv.actions' in r['stats'] for r in g),keeperApps=len(k),
        matchedKeeper=sum('faced' in r['stats'] for r in k),shotHolds=len(b['problems'])))
    print(leagues[-1])
export('leagues',leagues)
club_rows=[]
if previous:
    for club, g in sorted(group(rows,'club').items()):
        linked_people = {r['id'] for r in g if r['id']}
        club_rows.append(dict(club=club,league=g[0]['league'],fixtures=unique(g,'match'),
            players=unique(g,'pid'),linked=len(linked_people),currentSameClub=sum(members.get(i,{}).get('clubId')==club for i in linked_people),
            appearances=len(g),heldMinutes=sum('minutes_played' not in r['stats'] for r in g)))
else:
    for c in squads:
        club=c['players'][0]['clubId']
        current={p['id'] for p in c['players'] if p['member'] and p['identity']}
        g=[r for r in rows if r['club']==club]
        played=current & {r['id'] for r in g}
        club_rows.append(dict(club=club_names[club],code=c['code'],league=g[0]['league'],members=len(current),
            appearedForClub=len(played),noLinkedClubGame=len(current-played),usable=len(played&usable),
            completeCore=len(played&core),partial=len(played-core),allPerformers=unique(g,'pid'),unmatched=unique(g,'pid')-unique(g,'id'),
            appearances=len(g),heldMinutes=sum('minutes_played' not in r['stats'] for r in g)))
export('clubs',club_rows)
def summary(i,g,scope):
    m=total(g,'minutes_played')
    row=dict(id=i,name=g[0]['name'],scope=scope,primary=g[0]['role'],apps=len(g),starts=sum(r['starter'] for r in g),
        minutes=m,core=i in core,reviewCandidate=i in candidates,public=False)
    for key in 'goals assists accurate_passes accurate_passes_total total_shots expected_goals interceptions clearances saves goals_conceded'.split():
        row[key]=total(g,key)
    row['passPct']=rate(row['accurate_passes'],row['accurate_passes_total'])
    row['goals90']=rate(row['goals'],m,90)
    row['saves90']=rate(row['saves'],m,90)
    return row
summaries=[summary(i,g,'combined') for i,g in people.items()]
export('players',summaries)
export('spells',[summary(i,lines,scope) for i,g in people.items() for key in ['league','club'] for scope,lines in group(g,key).items()])
export('members',[dict(id=i,name=p['name'],club=p['clubId'],linked=bool(p['pitch']) or i in people,
    games=len(people.get(i,[])),usable=i in usable,core=i in core,conservative=i in candidates,position=p['primary'],public=False) for i,p in members.items()])
def who(r):
    return dict(id=r['id'],pid=r['pid'],name=r['name'],match=r['match'],date=r['date'],fixture=r['fixture'],club=r['club'],league=r['league'],state=r['state'])
export('minutes',[dict(**who(r),**r['clock'],accepted=r['stats'].get('minutes_played'),starter=r['starter'],red=r['stats']['red']) for r in rows])
export('shooting',[dict(**who(r),direct=None if 'total_shots' in r['source'] else r['stats'].get('total_shots'),feed=r['shots'],final=r['stats'].get('total_shots'),source=r['source'].get('total_shots','direct' if 'total_shots' in r['stats'] else 'unknown'),conflict='shot count conflict' in r['flags']) for r in rows])
export('keepers',[dict(**who(r),kind=r['keeper'],flags=' | '.join(r['flags']),**{k:r['stats'].get(k) for k in 'minutes_played red saves goals_conceded faced verifiedSaves expected_goals_on_target_faced prevented cleanSheet linkedPenalties saved_penalties keeper_high_claim punches'.split()}) for r in rows if r['keeper']!='outfield'])
export('transfers',[dict(**who(r),current=members.get(r['id'],{}).get('clubId')) for r in linked if r['state'] in ('historical','different club') or unique(people[r['id']],'club')>1])
export('review',[dict(**who(r),reason=' | '.join(r['flags'])) for r in rows if r['flags'] or r['state'] not in ('linked','same club','different club')])
export('manifest',[dict(**r,status='processed',league=b['league']) for b in batches for r in b['sources']])
keys=sorted({k for r in rows for k in r['stats']})
def applicable(k,r):
    if k.startswith(('keeper_','adv.goalkeeping.','saves')) or k in 'verifiedSaves cleanSheet faced prevented linkedPenalties saved_penalties goals_prevented goals_conceded punches player_throws expected_goals_on_target_faced'.split():
        return r['keeper']=='specialist'
    if k in 'total_shots ShotsOnTarget ShotsOffTarget expected_goals goals assists attempts shotGoals shotXg aboveExpected nonPenaltyGoals penaltyAttempts penaltyGoals onTarget'.split():
        return r['keeper']=='outfield'
    return True
matrix=[]
for scope,games in [('all',rows),*group(rows,'league').items(),*group(rows,'role').items()]:
    for k in keys:
        counts=Counter()
        for r in games:
            if not applicable(k,r):continue
            if k not in r['stats']: counts['missing']+=1
            else:
                counts[r['source'].get(k,'direct')]+=1
        n=sum(counts.values())
        matrix.append(dict(scope=scope,key=k,applicable=n,direct=counts['direct'],event=counts['events'],derived=counts['derived'],corroboratedZero=counts['corroborated zero'],missing=counts['missing'],before=rate(counts['direct'],n),after=rate(n-counts['missing'],n)))
export('coverage',matrix)
dictionary={r['canonical']:r for r in csv.DictReader(next(current_root.glob('da62*/dictionary.csv')).open(encoding='utf-8-sig'))}
fields=[]
for r in matrix[:len(keys)]:
    k=r['key']
    meta=dictionary.get(k,{})
    fields.append(dict(**r,provider=meta.get('provider',k),unit=meta.get('unit','count'),endpoint=meta.get('endpoint','shots' if k=='linkedPenalties' else 'review'),definition=meta.get('definition','Keeper-linked penalties only' if k=='linkedPenalties' else 'Unreviewed provider key'),method=meta.get('method','review'),classification='partial' if r['missing'] else 'observed or derived',missingRule='unknown unless explicit or corroborated'))
export('dictionary',fields)
dist=[]
for scope,games in [*group(rows,'role').items(),*group(rows,'league').items(),('starters',[r for r in rows if r['starter']]),('substitutes',[r for r in rows if not r['starter']])]:
    for k in 'minutes_played accurate_passes total_shots goals assists saves faced interceptions touches expected_goals'.split():
        series=[r['stats'][k] for r in games if k in r['stats'] and applicable(k,r)]
        if series:dist.append(dict(scope=scope,field=k,n=len(series),min=min(series),median=statistics.median(series),mean=statistics.mean(series),max=max(series)))
export('distribution',dist)
with (out/'catalogue.ndjson').open('w') as stream:
    for r in rows:stream.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
print('People',len(people),'usable',len(usable),'core',len(core),'conservative',len(candidates&core),'linked conservative',len(candidates&people.keys()),'members without appearances',len(members.keys()-people.keys()),'historical',sum(r['state'] in ('historical','different club') for r in rows),'multi-club',sum(unique(g,'club')>1 for g in people.values()))
print('Rows',len(rows),len(linked),len(unlinked),'unused',sum(len(b['unused']) for b in batches),'keys',len(keys))
print('Clocks',Counter('missing' if r['clock']['minutes'] is None else 'multiple' if r['clock']['clock'] is None else abs(r['clock']['clock']-r['clock']['minutes']) for r in rows))
print('Flags',Counter(k for r in rows for k in r['flags']))
