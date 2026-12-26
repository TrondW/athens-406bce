"""Check the storage76 receipt against the independent desk journal."""
import csv, gzip, json, sys
from pathlib import Path
from collections import Counter
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path('docs/coordination')
path=lambda name:base/('storage76-'+name)
def rows(name):
    f=gzip.open(path(name),'rt') if name.endswith('.gz') else path(name).open()
    with f:yield from csv.DictReader(f)
events=json.load(open('docs/coordination/events.json'))
stats=json.loads(path('meta.json').read_bytes())
assert len(events)>=stats['events']
events=events[:stats['events']]
assert Counter(e['action'] for e in events if e['action'] in ('pass','return','reopen'))==stats['verdict_records']
targets={r['target']:r for r in rows('verdict-targets.csv')}
files={r['file']:r for r in rows('files.csv.gz')}
verdict_files=set()
direct=set();prior=set()
for r in rows('verdicts.csv.gz'):
    i=int(r['event'])
    e=events[i-1]
    assert (e['id'],e['action'],e['who'],e['at'])==(r['task'],r['action'],r['critic'],r['at'])
    assert r['target'] in targets
    if r['via']=='critic-proof':direct.add((i,r['target']))
    if r['via']=='submission':prior.add((i,r['target']))
    if r['scope']=='file':verdict_files.add(r['target'])
last={};history=set()
for i,e in enumerate(events,1):
    a,key=e['action'],e['id']
    if a=='submit':last[key]=set(e['proof'])
    if a in ('pass','reopen','return'):
        history.update((i,p) for p in last.get(key,()) if p.startswith(('out/','docs/coordination/evidence/','docs/coordination/visuals/')))
    if a=='pass':last.setdefault(key,set()).update(e['proof'])
assert prior==history,(prior-history,history-prior)
assert all(files[p]['proposal']=='keep-verdict' for p in verdict_files)
assert {(i,p) for i,e in enumerate(events,1) if e['action']=='pass' for p in e.get('proof',[]) if p.startswith(('out/','docs/coordination/evidence/','docs/coordination/visuals/'))}==direct
assert all(not f['reference_keys'] and f['file'].startswith('out/') and int(f['age_days'])>=2 for f in files.values() if f['proposal'] in ('archive-review','drop-review'))
assert len(set(files)&set(stats['links']))==0 and not stats['missing_direct']
for section in ('root','folder','age','proposal','reference'):
    group=[g for g in rows('groups.csv') if g['section']==section]
    assert sum(int(g['files']) for g in group)==len(files)
    assert sum(int(g['bytes']) for g in group)==sum(int(r['bytes']) for r in files.values())
    assert sum(int(g['verdict_files']) for g in group)==sum(r['proposal']=='keep-verdict' for r in files.values())
print('Verified',len(files),'paths,',len(targets),'file or directory keys and',len(direct),'explicit pass proof pairs.')
