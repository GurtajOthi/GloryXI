"""Freeze a stratified private selection using only the reviewed checkpoint."""
import csv, json, glob, collections, pathlib, hashlib
root = pathlib.Path('.private-data/performance')
pin = 'ef812f009a0c72b6c5fb305dd9a3f3fe9b128b54927c97824d5ecb8def59607b'
base = root / pin
eligible = {r['id'] for r in csv.DictReader((base/'readiness.csv').open()) if r['candidateForMatchReview']=='true'}
assert len(eligible)==1847
players = {p['pitch']:dict(id=p['id'],name=p['name'],role=p['primary'],club=p['clubId'],code=c['code'],pitch=p['pitch']) for c in json.load((base/'catalogue.json').open()) for p in c['players'] if p['id'] in eligible and p['ready']}
assert len(players)==1847
apps=collections.defaultdict(list)
for f in sorted(glob.glob('.private-data/modern/*-1.json')):
 for row in json.load(open(f)):
  if row['appearance']: apps[row['player']].append(row)
def resource(path):
 return json.load(open('.private-data/pitch/'+hashlib.sha256(path.encode()).hexdigest()+'.json'))['data']
past={}
for s in json.load(open('.private-data/pitch/sample.json')):
 if s['season']=='2025/2026':
  for side in ['home','away']:
   for r in resource('/matches/'+s['match']+'/lineups')[side]['starters']: past[r['player_id']]=s['match']
sample={}
for clubs in ['ARS AVL COV','BAR ALA RAY','UDI INT MON','BVB AUG BAY','LMS PSG MAR']:
 pool=[i for i,p in players.items() if p['code'] in clubs.split() and apps[i]]
 chosen=[]
 def add(options):
  if options:
   i=options[0]
   chosen.append(i)
   pool.remove(i)
 add([i for i in pool if len(set(a['team'] for a in apps[i]))>1])
 for role in 'GK CB RB LB RWB LWB CDM CM CAM LW RW LM RM ST CF'.split():
  add(sorted([i for i in pool if players[i]['role']==role],key=lambda i:(i not in past,-len(apps[i]))))
 for code in clubs.split():
  add(sorted([i for i in pool if players[i]['code']==code],key=lambda i:sum(1+5*a['starter'] for a in apps[i])))
  add([i for i in pool if players[i]['code']==code and players[i]['role']=='GK'])
 if len(pool)+len(chosen)<25: raise ValueError('Insufficient candidates')
 while len(chosen)<25:
  counts=collections.Counter(players[i]['code'] for i in chosen)
  add(sorted(pool,key=lambda i:(counts[players[i]['code']],abs(sum(a['starter'] for a in apps[i])-([2,8,16][len(chosen)%3])))))
 for i in chosen: sample[i]=players[i]
matches=sorted({a['match'] for i in sample for a in apps[i]}|{past[i] for i in sample if i in past})
plan=json.dumps(dict(pin=pin,players=sample,matches=matches))
dest=root/'plan.json'
if dest.exists(): assert dest.read_text()==plan
else: dest.write_text(plan)
print(len(matches),len(sample),collections.Counter(p['role'] for p in sample.values()),len(set(sample)&set(past)))
# Prior-season exposure control, 24 fixtures from one club plus four league checks.
previous=resource('/leagues/l_4WFCIZ/matches?season=2025%2F2026&status=played')
control=sorted([m for m in previous['matches'] if m['status']=='finished' and 't_1gkhxH' in (m['home_team']['id'],m['away_team']['id'])],key=lambda m:m['date'])[-24:]
extended=json.dumps(dict(pin=pin,players=sample,matches=sorted(set(matches)|{m['id'] for m in control})))
dest=root/'exposure.json'
if dest.exists(): assert dest.read_text()==extended
else: dest.write_text(extended)
