#!/usr/bin/env python3
"""Add primary sources to the owner's Gemini Notebook.

  python3 tools/notebook-sources.py list
  python3 tools/notebook-sources.py add URL ["Title"]
  python3 tools/notebook-sources.py sync FILE   # lines of: URL <tab> title

Needs `gcloud auth application-default login` by the notebook's owner. The
token stays in memory. Sources already present are skipped. The service has no
delete tool, so open the page and read it before you add it. Successful adds
are recorded in data/history/notebook-sources.tsv.
"""
import itertools, json, os, pathlib, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

BOOK = os.environ.get('ATHENS_NOTEBOOK', 'notebooks/df6847c5-dec5-47a6-a216-598451b4962d')
PROJECT = os.environ.get('ATHENS_NOTEBOOK_PROJECT', 'notebook-app-trondw')
LOG = pathlib.Path(__file__).resolve().parent.parent/'data/history/notebook-sources.tsv'
ids = itertools.count(1)
_token = None

def token():
    global _token
    if not _token:
        r = subprocess.run(['gcloud', 'auth', 'application-default', 'print-access-token'], capture_output=True, text=True)
        if r.returncode: sys.exit('Not signed in. The owner runs: gcloud auth application-default login')
        _token = r.stdout.strip()
    return _token

def call(tool, args):
    body = {'jsonrpc': '2.0', 'id': next(ids), 'method': 'tools/call', 'params': {'name': tool, 'arguments': args}}
    for wait in (0, 15, 45):
        time.sleep(wait)
        req = urllib.request.Request('https://notebook.googleapis.com/mcp', json.dumps(body).encode(), {
            'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream',
            'MCP-Protocol-Version': '2026-07-28', 'Authorization': 'Bearer ' + token(), 'x-goog-user-project': PROJECT})
        try: text = urllib.request.urlopen(req, timeout=60).read().decode()
        except urllib.error.HTTPError as e:
            if e.code == 429: continue
            return None, f'HTTP {e.code} ' + e.read().decode()[:300]
        if text.lstrip().startswith(('event:', 'data:')): text = [l[5:] for l in text.splitlines() if l.startswith('data:')][-1]
        out = json.loads(text)
        r = out.get('result', {})
        note = ' '.join(c.get('text', '') for c in r.get('content', []))
        if out.get('error') or r.get('isError'):
            why = json.dumps(out.get('error') or note)
            if 'RESOURCE_EXHAUSTED' in why and 'per minute' in why.lower(): continue
            return None, why[:400]
        if r.get('structuredContent'): return r['structuredContent'], ''
        try: return json.loads(note), ''
        except ValueError: return {'text': note}, ''
    return None, 'rate limit'

def sources():
    out, page = [], None
    while True:
        a = {'parent': BOOK, 'pageSize': 100}
        if page: a['pageToken'] = page
        d, why = call('list_sources', a)
        if d is None: sys.exit(why)
        out += d.get('sources', []); page = d.get('nextPageToken')
        if not page: return out

norm = lambda u: urllib.parse.unquote(u.strip()).replace('https://www.', 'https://').rstrip('/').lower()
known = lambda: {norm(l.split('\t')[0]) for l in LOG.read_text().splitlines()[1:]} if LOG.exists() else set()

def add(url, title=''):
    src = {'webContent': {'url': url}}
    if title: src['displayName'] = title
    d, why = call('create_source', {'parent': BOOK, 'source': src})
    if d is None: return False, why
    new = not LOG.exists()
    with LOG.open('a') as f:
        if new: f.write('url\ttitle\tsource\tadded\n')
        f.write(f"{url}\t{title or d.get('displayName', '')}\t{d.get('name', '').split('/')[-1]}\t{time.strftime('%Y-%m-%d')}\n")
    return True, d

if __name__ == '__main__':
    cmd, *rest = sys.argv[1:] or ['help']
    if cmd == 'list':
        for s in sources(): print(s.get('state', s.get('status', '')), s.get('displayName', ''), s.get('name', '').split('/')[-1], sep='\t')
    elif cmd in ('add', 'sync') and rest:
        rows = [rest[:2]] if cmd == 'add' else [l.split('\t') for l in pathlib.Path(rest[0]).read_text().splitlines() if l.strip()]
        seen = known() | {norm(s['originalUrl']) for s in sources() if s.get('originalUrl')}
        for row in rows:
            url, title = row[0], (row[1] if len(row) > 1 else '')
            if norm(url) in seen: print('present', url); continue
            ok, r = add(url, title); seen.add(norm(url))
            print('added' if ok else 'FAILED', url, '' if ok else r, flush=True)
            if not ok and 'limit' in str(r).lower() and 'rate' not in str(r).lower(): break
            if len(rows) > 1: time.sleep(3.2)
    else: print(__doc__)
