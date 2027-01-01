"""Reconcile pinned private reports. Run after both report generators and prior:form."""
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

root = Path('.private-data/prior')
revision = root / json.loads((root/'head.json').read_text())['key']
meta = json.loads((revision/'revision.json').read_text())
target = revision/'reports'
baseline = root / meta['baseline'] / 'reports'
clubs = json.loads(Path('src/data/clubs/2026-27.json').read_text())
promoted = {c['id'] for c in clubs if c['promoted']}
roster = {p['id']:p for club in json.loads((root/meta['pin']/'catalogue.json').read_text())
          for p in club['players'] if p['identity'] and p['member']}

def export(name, rows):
    with (target/(name+'.csv')).open('w', newline='', encoding='utf-8-sig') as out:
        writer=csv.DictWriter(out,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

def index(folder):
    by_id, by_provider = defaultdict(list), defaultdict(list)
    with (folder/'catalogue.ndjson').open() as stream:
        for row in map(json.loads,stream):
            brief = {k: row[k] for k in ('pid','id','name','club','league','state','match','date')}
            by_provider[row['pid']].append(brief)
            if row['id']:
                by_id[row['id']].append(brief)
    return by_id, by_provider

old, history = index(target)
now, current = index(baseline)
links = []
def joined(rows,key):
    return ' | '.join(sorted({x[key] for x in rows if x[key]}))

for pid in sorted(history.keys()|current.keys()):
    a,b=history[pid],current[pid]
    ids={r['id'] for r in a+b if r['id']}
    if len(ids)>1:
        raise ValueError('Conflicting canonical mappings')
    state = ('review name' if any(r['state']=='identity conflict' for r in a) else
             'no canonical link' if not ids else 'no supported history' if not a else
             'linked, no current game' if not b else 'linked both seasons')
    links.append(dict(pid=pid,canonical=joined(a+b,'id'),historicalNames=joined(a,'name'),
                      currentNames=joined(b,'name'),priorClubs=joined(a,'club'),currentClubs=joined(b,'club'),
                      priorApps=len(a),currentApps=len(b),state=state))
export('identity',links)

windows=defaultdict(dict)
with (target/'form-2027-01-01.ndjson').open() as stream:
    for w in map(json.loads,stream):
        if w['window'] in ('current','prior','last5','preceding','before'):
            windows[w['id']][w['window']]=w
summary, trends, confidence = [], [], []
for pid in sorted(old.keys()|now.keys()|roster.keys()):
    p=roster.get(pid,{})
    a,b=old[pid],now[pid]
    name=p.get('name') or (b or a)[0]['name']
    key=dict(id=pid,name=name)
    summary.append(dict(**key,member=pid in roster,club=p.get('clubId'),promoted=p.get('clubId') in promoted,
        loan=p.get('loan'),parent=p.get('parent'),emerging=p.get('emerging'),priorClubs=joined(a,'club'),
        priorLeagues=joined(a,'league'),currentClubs=joined(b,'club'),currentLeagues=joined(b,'league'),
        priorApps=len(a),currentApps=len(b),priorMinutes=windows[pid].get('prior',{}).get('minutes'),
        currentMinutes=windows[pid].get('current',{}).get('minutes'),
        movement='different league' if a and b and joined(a,'league')!=joined(b,'league') else
        'different clubs' if a and b and joined(a,'club')!=joined(b,'club') else
        'same' if a and b else 'insufficient evidence',publication=False))
    for period,w in windows[pid].items():
        confidence.append(dict(**key,period=period,apps=w['apps'],timed=w['timed'],minutes=w['minutes'],
            sample=w['sample'],shots=w['metrics']['conversion']['opportunities'],
            passes=w['metrics']['passing']['opportunities'],keeperTargets=w['metrics']['saveRate']['opportunities']))
    if not windows[pid]:
        continue
    for first,second in [('prior','current'),('preceding','last5'),('before','last5')]:
        x,y=windows[pid][first],windows[pid][second]
        # 'before' excludes five current appearances. A short current season can straddle the break.
        if first=='before' and windows[pid]['current']['apps']<6:
            continue
        assert set(x['fixtures']).isdisjoint(y['fixtures'])
        for k,m in x['metrics'].items():
            n=y['metrics'][k]
            ratio=m['opportunities'] is not None
            field='value' if ratio else 'per90'
            u,v=[t[field] if t['complete'] else None for t in (m,n)]
            trends.append(dict(**key,first=first,second=second,metric=k,unit='percent' if ratio else 'per90',
                fromMinutes=m['minutes'],toMinutes=n['minutes'],fromOpp=m['opportunities'],toOpp=n['opportunities'],
                earlier=u,later=v,change=v-u if u is not None and v is not None else None,
                caution='limited' if min(x['minutes'],y['minutes'])<450 else 'review opportunities'))
export('two-season',summary)
export('confidence',confidence)
export('trends',trends)
def fields(folder):
    return {r['key']:r for r in csv.DictReader((folder/'dictionary.csv').open(encoding='utf-8-sig'))}
a,b=fields(target),fields(baseline)
export('schema',[dict(metric=k,historical=a.get(k,{}).get('after'),current=b.get(k,{}).get('after'),
    status='shared key' if k in a and k in b else 'season specific') for k in sorted(a.keys()|b.keys())])
print('Keys',len(a),len(b),'only previous',sorted(a.keys()-b.keys()),'only current',sorted(b.keys()-a.keys()))
print('Provider',len([k for k in history if history[k]]),'union',len(links),Counter(x['state'] for x in links))
print('Canonical union',len(windows.keys() & {i for i in windows if windows[i]}))
for title,sample in [('accepted',[r for r in summary if r['member']]),('promoted',[r for r in summary if r['promoted']]),('loan',[r for r in summary if r['loan']]),('emerging',[r for r in summary if r['emerging']])]:
    print(title,len(sample),Counter((bool(r['priorApps']),bool(r['currentApps'])) for r in sample))
print(Counter(r['movement'] for r in summary))
