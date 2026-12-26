"""Read-only scan. Run from the checkout root. Never copy or follow output files."""
from pathlib import Path
from collections import Counter, defaultdict
from datetime import datetime,timezone
import hashlib,csv,json,os,re,stat,subprocess,sys,gzip,posixpath
from urllib.parse import unquote

desk='docs/coordination/'
roots=('out',desk+'visuals',desk+'evidence')
utc=lambda t:datetime.fromtimestamp(t,timezone.utc).isoformat(timespec='seconds')
t0=datetime.now(timezone.utc).timestamp()
own=lambda p:p.startswith(tuple(d+'storage76' for d in (desk,roots[1]+'/',roots[2]+'/')))
def git(*args):return subprocess.check_output(['git',*args]).decode().strip()
destination=Path(desk)
if '--refresh' in sys.argv:
    destination=destination/('storage76-refresh-'+str(int(t0)))
    destination.mkdir()
def csvfile(name,header,rows):
    path=destination/('storage76-'+name)
    with (gzip.open(path,'xt',encoding='utf8',newline='') if name.endswith('.gz') else path.open('x',encoding='utf8',newline='')) as f:
        w=csv.writer(f,lineterminator='\n');w.writerow(header);w.writerows(rows)
def fail(e):raise e
items={};dirs=set();links=[];hardlinks=Counter()
for root in roots:
    for d,ds,fs in os.walk(root,onerror=fail,followlinks=False):
        dirs.add(d)
        for n in sorted(ds+fs):
            p=d+'/'+n
            if own(p):continue
            s=os.lstat(p)
            if stat.S_ISDIR(s.st_mode):continue
            if stat.S_ISLNK(s.st_mode):links.append(p);continue
            assert stat.S_ISREG(s.st_mode),p
            hardlinks[s.st_dev,s.st_ino]+=1
            group=p.split('/')[1] if root=='out' else root
            items[p]=(root,group,s.st_size,s.st_blocks*512,s.st_mtime,s.st_nlink)
print('Scanned',len(items),'regular files,',len(links),'links',flush=True)
if '--measure' in sys.argv:
    for root in roots:
        sel=[r for r in items.values() if r[0]==root]
        print(root,len(sel),sum(r[2] for r in sel),utc(min(r[4] for r in sel)),utc(max(r[4] for r in sel)))
    sys.exit()
# Exclude generated board/timeline indexes, which duplicate their source journals.
tracked=set(git('ls-files','-z').rstrip('\0').split('\0'))
paths=tracked|set(git('ls-files','-o','--exclude-standard','-z','--','docs','src','data','test','tools','pipeline').rstrip('\0').split('\0'))
paths={p for p in paths if not own(p) and not p.startswith('out/')}
byname=defaultdict(list)
for p in sorted(paths|set(items)):
    byname[posixpath.basename(p)].append(p)
events=Path(desk+'events.json').read_bytes()
E=json.loads(events);tasks=json.load(open(desk+'tasks.json'))
inputs={t['id']:t.get('inputs',[]) for t in tasks}
native=json.load(open('data/archaeology/work.json'))
for key,val in native.items():
    if val.get('file'):inputs[key]=[val['file']]
refs=defaultdict(set); verdict=defaultdict(set); missing=[];proof=defaultdict(list);reports=defaultdict(set)
def attach(event,p,kind):
    if p in items or p in dirs or p in links:
        verdict[p].add((event,kind))
    elif p.startswith(tuple(x+'/' for x in roots)):
        missing.append([event,kind,p])
    else:reports[p].add(event)
# Notes sometimes give a bare basename, a relative path or inline markdown.
path_rx=re.compile(r'(?<![\w-])(?:docs/coordination/)?(?:visuals|evidence|out)/[\w.=@%+~/-]+')
base_rx=re.compile(r'(?<![\w-])[\w.-]+\.(?:md|png|jpe?g|webp|jsonl?|mjs|js|py|html|txt|csv|sha256|patch|svg|log|glb)\b',re.I)
def locate(text,source,bare=False):
    found=set()
    for m in path_rx.finditer(text):
        s=unquote(m.group()).rstrip('.,/')
        if s.startswith(('visuals/','evidence/')):s=desk+s
        while s and s not in items and s not in dirs and s not in links:
            s=posixpath.dirname(s)
        if s and s not in roots:found.add(s)
    for m in re.finditer(r'\]\(([^()#?]+)',text):
        s=posixpath.normpath(posixpath.join(posixpath.dirname(source),unquote(m[1].strip())))
        if s in items or s in dirs or s in links:found.add(s)
        elif s in paths and s.endswith('.md'):found.add(s)
    if bare:
        for m in base_rx.finditer(text):
            candidates=byname.get(m.group(),[])
            if len(candidates)==1 and (candidates[0].startswith(desk) or candidates[0] in items):
                found.add(candidates[0])
    return found
for i,e in enumerate(E,1):
    key=e['id'];a=e['action']
    if a=='submit':proof[key]=list(e['proof'])
    paths_here=set(e.get('proof',[]))
    for p in paths_here:
        if p in items:refs[p].add('journal#'+str(i))
    if a in ('pass','return','reopen'):
        for p in proof[key]:attach(i,p,'submission')
        for p in inputs.get(key,[]):attach(i,p,'current-input')
        for p in paths_here:attach(i,p,'critic-proof')
        for p in locate(e['note'],desk+'events.json',True):attach(i,p,'note')
        if a=='pass':proof[key]+=e['proof']
    for p in locate(e['note'],desk+'events.json',True):refs[p].add('journal#'+str(i))
print('Journal processed',len(E),flush=True)
# Find links embedded in reports and literal output roots in programs.
# Do not dereference symlinks or scan inside raw runs and private copies.
text_suffix={'.html','.json','.jsonl','.js','.mjs','.py','.md','.csv','.txt','.sh','.geojson','.zsh','.sha256','.patch','.cc','.cpp','.c','.ts','.rb','.yaml','.yml'}
indexed=0; bytes_scanned=0; document_links={}; milestone_targets=set()
for p in sorted(paths):
    if p in {desk+'events.json',desk+'Board.html',desk+'timeline-data.js'}:continue
    f=Path(p)
    if f.suffix.lower() not in text_suffix or not f.is_file() or f.is_symlink():continue
    data=f.read_bytes()
    if b'\0' in data:continue
    indexed+=1;bytes_scanned+=len(data)
    if not any(s in data for s in (b'out/',b'visuals/',b'evidence/',b'](',b'.md',b'.mjs',b'.png',b'.jpg',b'.json')):continue
    body=data.decode('utf8','replace')
    hits=locate(body,p,p.endswith('.md') or p.startswith(roots[2]+'/') and p.endswith(('.mjs','.py','.sh','.zsh','.js')))
    if p.startswith(desk+'milestones/'):
        mark=json.loads(body)
        for k in ('image','source','before'):
            q=mark.get(k)
            if q in items:milestone_targets.add(q);hits.add(q)
    hits.discard(p)
    if hits:
        document_links[p]=hits
        for q in hits:
            if q in items or q in dirs or q in links:refs[q].add(p)
print('Text files searched',indexed,bytes_scanned,flush=True)
# Trace one level through the original evidence and a further report hop.
# Do not expand a report into a path merely because it appears on the board.
for p,tags in list(verdict.items()):
    reports[p].update(idx for idx,kind in tags)
for p,tags in list(reports.items()):
    for q in document_links.get(p,()):
        if q in items or q in dirs or q in links:
            for index in tags:verdict[q].add((index,'linked'))
        elif q.endswith('.md'):
            for r in document_links.get(q,()):
                if r in items or r in dirs or r in links:
                    for index in tags:verdict[r].add((index,'linked-report'))
direct={'submission','current-input','critic-proof','note'}
def source_paths(p):
    yield p
    d=posixpath.dirname(p)
    while d and d not in roots:
        if d in refs or d in verdict:yield d
        d=posixpath.dirname(d)
def classify(p):
    sources=list(source_paths(p))
    if any(verdict.get(s) for s in sources):return 'keep-verdict'
    if p in milestone_targets:return 'keep-timeline'
    if any(refs.get(s) for s in sources):return 'keep-reference'
    if p in tracked or not p.startswith('out/'):return 'keep-desk'
    if items[p][4]>t0-2*86400:return 'keep-recent'
    if p.endswith(('.DS_Store','.pyc')) or p.endswith('.log') and items[p][2]==0:return 'drop-review'
    return 'archive-review'
decisions={p:classify(p) for p in sorted(items)}
def tuples():
    for p,decision in decisions.items():
        root,group,size,disk,t,nlinks=items[p]
        targets=[q for q in source_paths(p) if q in refs or q in verdict]
        yield [p,size,disk,utc(t),int((t0-t)//86400),nlinks,int(p in tracked),decision,'|'.join(targets)]
csvfile('files.csv.gz',['file','bytes','allocated_bytes','mtime_utc','age_days','link_count','tracked','proposal','reference_keys'],tuples())
csvfile('references.csv.gz',['key','source'],([p,s] for p in sorted(refs) if p in items or p in dirs or p in links for s in sorted(refs[p])))
csvfile('verdicts.csv.gz',['target','scope','event','task','action','critic','at','via'],([p,'tree' if p in dirs else 'link' if p in links else 'file',i,E[i-1]['id'],E[i-1]['action'],E[i-1]['who'],E[i-1]['at'],kind] for p in sorted(verdict) for i,kind in sorted(verdict[p])))
csvfile('verdict-targets.csv',['target','scope','methods','events','bytes_in_scope'],([p,'tree' if p in dirs else 'link' if p in links else 'file','|'.join(sorted({kind for i,kind in verdict[p]})),len({i for i,k in verdict[p]}),items[p][2] if p in items else sum(v[2] for q,v in items.items() if q.startswith(p+'/'))] for p in sorted(verdict)))
def counts(files):
    return [len(files),sum(items[p][2] for p in files),sum(items[p][3] for p in files),utc(min(items[p][4] for p in files)),utc(max(items[p][4] for p in files)),sum(p in tracked for p in files),sum(decisions[p]=='keep-verdict' for p in files)]
groups=defaultdict(list)
for p,(root,group,size,disk,t,nlinks) in items.items():
    age=(t0-t)/86400;band='under 2 days' if age<2 else '2 to under 7 days' if age<7 else '7 to under 14 days' if age<14 else '14 days and older'
    for section,key in [('root',root),('folder','out/'+group if root=='out' else group),('proposal',decisions[p]),('age',root+' / '+band),('reference',root+' / '+decisions[p])]:
        groups[section,key].append(p)
csvfile('groups.csv',['section','key','files','bytes','allocated_bytes','oldest_utc','newest_utc','tracked','verdict_files'],([section,key,*counts(group)] for (section,key),group in sorted(groups.items(),key=lambda v:(v[0][0],-sum(items[p][2] for p in v[1])))))
stats=dict(start=utc(t0),end=utc(datetime.now(timezone.utc).timestamp()),head=git('rev-parse','HEAD'),journal_sha256=hashlib.sha256(events).hexdigest(),events=len(E),verdict_records=Counter(x['action'] for x in E if x['action'] in ('pass','return','reopen')),scanned_text_files=indexed,scanned_text_bytes=bytes_scanned,links=sorted(links),hardlink_repeats=sum(n-1 for n in hardlinks.values()),missing_direct=missing,exact_critic_proof=sum(any(k=='critic-proof' for i,k in tags) for tags in verdict.values()),verdict_targets=len(verdict),milestone_targets=len(milestone_targets))
with (destination/'storage76-meta.json').open('x') as out:json.dump(stats,out,indent=2);out.write('\n')
print(stats)
