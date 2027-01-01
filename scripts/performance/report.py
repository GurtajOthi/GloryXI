"""Offline quality reports for the local active pilot. No network or credentials."""
from pathlib import Path
import json,csv,collections,re,hashlib
root=Path('.private-data/performance')
key=json.loads((root/'explorer.json').read_text())['key']
assert re.fullmatch('[a-f0-9]{64}',key)
base=root/key
data=json.loads((base/'snapshot.json').read_text())
rows=data['rows']
players=data['players']
def output(name,records):
    with (base/(name+'.csv')).open('w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,fieldnames=list(records[0]))
        w.writeheader()
        w.writerows(records)
def resource(path):
    file=hashlib.sha256(path.encode()).hexdigest()+'.json'
    for folder in [root/'cache',Path('.private-data/modern/pitch'),Path('.private-data/pitch')]:
        if (folder/file).exists():return json.loads((folder/file).read_text())['data']
    raise ValueError('Missing evidence')
def who(x):return players[x['pid']]['name']
output('minutes',[dict(name=who(x),**x) for x in data['clocks']])
output('unused',data['unused'])
known={p['id']:p for p in players.values()}
summary=[]
coverage=[]
for item in data['sums']:
    p=known[item['id']]
    line=dict(name=p['name'],id=item['id'],role=p['role'],season=item['season'],league=item['league'],appearances=item['appearances'],starts=item['starts'],substitutes=item['appearances']-item['starts'])
    for k,m in item['metrics'].items():coverage.append(dict(**line,metric=k,**m))
    for k in 'minutes_played goals assists accurate_passes accurate_passes_total passing total_shots expected_goals expected_assists saves saveRate cleanSheet'.split():
        m=item['metrics'].get(k,{})
        line[k]=m.get('value') if m.get('complete') else None
    summary.append(line)
output('summary',summary)
output('coverage',coverage)
keepers=[]
for r in rows:
    s=r['stats']
    if r['role']!='GK' and 'saves' not in s:continue
    shots=[x for period in resource('/matches/'+r['match']+'/shots')['periods'] for x in period['shots'] if (x.get('keeper') or {}).get('id')==r['pid']]
    penalties=[x for x in shots if x['situation']=='Penalty']
    keepers.append(dict(name=who(r),role=r['role'],fixture=r['fixture'],match=r['match'],starter=r['starter'],linkedPenalties=len(penalties),penaltyEvents=' '.join(x['event_type'] for x in penalties),**{k:s.get(k) for k in 'minutes_played saves goals_conceded saved_penalties faced verifiedSaves prevented expected_goals_on_target_faced goals_prevented cleanSheet keeper_high_claim punches keeper_sweeper accurate_passes accurate_passes_total'.split()}))
output('keepers',keepers)
counts=collections.Counter(k for r in rows for k in r['stats'])
derived={'aboveExpected':'Matched goals minus the sum of shot xG','attempts':'Shots matching reported volume and goals','onTarget':'Explicit on-target flag within matched shots','shotGoals':'Goal events within matched shots','shotXg':'Sum of known xG within a complete matched shot set','penaltyAttempts':'Penalty shots within matched shots','penaltyGoals':'Scored penalties within matched shots','nonPenaltyGoals':'Matched goals less scored penalties','cleanSheet':'Uninterrupted 90-minute starter without dismissal or concession','verifiedSaves':'Keeper-linked saves reconciled to basic line','faced':'Matched keeper saves plus on-target goal events','prevented':'Complete linked post-shot xG less matched concessions'}
pairs={'passing':'accurate_passes / accurate_passes_total','longAccuracy':'long_balls_accurate / long_balls_accurate_total','ground':'ground_duels_won / ground_duels_won_total','aerial':'aerials_won / aerials_won_total','takeOns':'dribbles_succeeded / dribbles_succeeded_total','conversion':'shotGoals / attempts','accuracy':'onTarget / attempts','xgPerShot':'shotXg / attempts','saveRate':'verifiedSaves / faced'}
fields=[]
for k in sorted(set(counts)|set(pairs)|{'appearances','starts','substituteAppearances','goalsConcededPer90'}):
    adv=k.startswith('adv.')
    derivedField=k in derived or k in pairs or k in ('appearances','starts','substituteAppearances','goalsConcededPer90')
    provider=k.removeprefix('adv.')
    endpoint='advanced/players' if adv else 'events' if k in ('red','yellow') else 'players'
    if derivedField:endpoint='lineups + events + players' if k in ('appearances','starts','substituteAppearances','cleanSheet','goalsConcededPer90') else 'shots + players' if k in derived or k in ('accuracy','conversion','xgPerShot','saveRate') else 'players'
    if not adv and provider.endswith('_total'):provider=provider[:-6]+'.total'
    if k in ('red','yellow'):provider=k+'card'
    keeper=bool(re.search('keeper|goalkeeping|saves|prevented|conceded|saved_penalties|_faced|punches|cleanSheet|verifiedSaves|^faced|saveRate|goalsConceded',k)) and k!='conceded_penalties'
    pop=[r for r in rows if not keeper or r['role']=='GK']
    count=sum(k in r['stats'] for r in pop)
    if k in pairs:
        a,b=pairs[k].split(' / ')
        count=sum(a in r['stats'] and r['stats'].get(b,0)>0 for r in pop)
    elif k in ('appearances','starts','substituteAppearances','goalsConcededPer90'):count=len(pop)
    unit='count'
    if 'minutes' in k:unit='minutes'
    if k=='goalsConcededPer90':unit='goals per 90'
    if 'expected' in k or 'xg' in k.lower() or 'xag' in k or 'prevented' in k or 'possession_value' in k:unit='model units'
    if 'physical_metrics' in k or 'distance' in k or 'length' in k:unit='provider scale unconfirmed'
    if (k in pairs and k!='xgPerShot') or k.endswith(('accuracy','_pct','claim_rate')) and k!='shot_accuracy':unit='%'
    uncertain=bool(re.search('physical_metrics|fantasy|adv.minutes|avg_pass_length|shot_accuracy|variant',k))
    cls='insufficiently reliable' if uncertain else 'reliably derivable' if derivedField else 'partially available' if count<len(pop) else 'directly available'
    definition=derived.get(k,pairs.get(k,{'appearances':'Starter or confirmed entrant','starts':'Confirmed starter','substituteAppearances':'Confirmed entry from bench','goalsConcededPer90':'90 × conceded / keeper minutes','adv.creation.sca':'Shot creating actions','adv.creation.gca':'Goal creating actions','adv.creation.xag':'Expected assisted goals, separate from basic xA','yellow':'Yellow events','red':'Red events'}.get(k,'Provider '+provider.replace('_',' ').replace('.total',' attempts').replace('.',' '))))
    method='ratio of sums' if k in pairs or k=='goalsConcededPer90' else 'inspect only' if uncertain or unit=='%' else 'sum reported rows only'
    fields.append(dict(canonical=k,provider='' if derivedField else provider,endpoint=endpoint,definition=definition,type='number',unit=unit,roles='GK' if keeper else 'all sampled',method=method,missing='null unless explicitly observed, undefined at zero denominator',reported=count,population=len(pop),percent=round(100*count/len(pop),2),classification=cls,future='withhold' if uncertain else 'keeper review' if keeper else 'model validation' if adv or unit=='model units' else 'role-specific exposure review'))
for k in ['short passes','forward passes','passing under pressure','total possession losses','ball retention','successful tackles','tackle success percentage','high intensity running','successful goalkeeper distributions','direct attacking movement','direct physical strength','pace','stamina','complete penalty exposure','shootout outcomes','combined progressive actions','unified attacking contribution','unified defensive contribution']:
    line=dict.fromkeys(fields[0],'')
    line.update(canonical=k,classification='unavailable',definition='No compatible verified measure in pilot',missing='null',future='withhold')
    fields.append(line)
output('dictionary',fields)
print(len(counts),'normalized match keys',len(fields),'dictionary entries',len(coverage),'coverage rows')
print('Specialist linked penalties',sum(k['linkedPenalties'] for k in keepers if k['role']=='GK'))
print('Reports in',base)
# Audit raw source key presence independently of the numeric projection.
raw=collections.defaultdict(collections.Counter)
def visit(obj,prefix=''):
    for k,v in obj.items():
        if k in ('player','team_id'):continue
        if isinstance(v,dict):visit(v,prefix+k+'.')
        else:raw['advanced/players',prefix+k,'provider scalar'][type(v).__name__]+=1
for match,games in __import__('itertools').groupby(rows,key=lambda r:r['match']):
    active={r['pid'] for r in games}
    for ep in ['players','advanced/players']:
        for p in resource('/matches/'+match+'/'+ep)['players']:
            if p['player']['id'] not in active:continue
            if ep=='advanced/players':visit(p);continue
            for group in p['stats']:
                for label,entry in group['stats'].items():
                    stat=entry.get('stat') or {}
                    for attr in ('value','total'):
                        if attr in stat:raw[ep,(entry.get('key') or label)+'.'+attr,stat.get('type')][type(stat[attr]).__name__]+=1
output('raw-fields',[dict(endpoint=k[0],field=k[1],type=k[2],observed=sum(v.values()),explicitNull=v['NoneType'],numeric=v['int']+v['float'],boolean=v['bool']) for k,v in sorted(raw.items())])
