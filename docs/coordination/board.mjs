// Atlas hashes are site IDs. Stages share their parent find, not its task suffix.
// Only link a scene that has an unambiguous registered counterpart.
export function atlasRecord(row) {
  if (row.queue === 'archaeology') return row.id.split('/')[0];
  if (row.queue !== 'scene') return null;
  const monuments = {
    'scene-parthenon':'parthenon', 'scene-propylaea':'propylaea',
    'scene-erechtheion':'erechtheion', 'scene-theatre':'theatre_dionysus',
    'scene-odeion':'odeion_pericles', 'scene-hephaistos':'hephaisteion',
    'scene-pnyx':'pnyx_phase_1', 'scene-olympieion':'olympieion_unfinished'
  };
  return Object.hasOwn(monuments, row.id) ? 'monument-' + monuments[row.id] : null;
}

// Offline snapshot. Everything between the data block and the UI is plain text.
export function renderBoard(rows) {
  const data = JSON.stringify(rows).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Athens · Project tasks</title>
<style>
:root{--ink:#192f2c;--muted:#52635d;--line:#d3d6ca;--oxide:#993e27;--paper:#faf9f3;--green:#15594e}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{width:min(94%,1480px);margin:auto;padding:28px 0}
header,nav,.bar,.byline{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 20px}
header{border-top:3px solid var(--green);padding:14px 0}
h1,h2,h3,p,ul,dl{margin:0}
h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.13;letter-spacing:-.025em}
h1{font-size:clamp(30px,4vw,47px)}
h2{font-size:clamp(24px,2vw,32px);margin:12px 0 18px}
small,h3,dt,label{color:var(--muted);font:650 11px/1.5 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.09em}
small{color:var(--oxide)}
a,button{color:var(--green);text-underline-offset:3px}
a:hover,button:hover{color:var(--oxide)}
:focus-visible{outline:3px solid #b24f24;outline-offset:2px}
code{font:13px/1.5 ui-monospace,monospace;overflow-wrap:anywhere}
nav,.bar,footer{font-size:13px;color:var(--muted)}
.bible{font-weight:700}
.evidence{display:flex;flex-wrap:wrap;gap:5px 16px;align-items:baseline;font-size:14px;margin:14px 0}
form{display:grid;grid-template-columns:minmax(12rem,2fr) repeat(5,minmax(0,1fr)) auto;align-items:end;gap:10px;border-block:1px solid var(--line);padding:12px 0}
label,input,select{min-width:0}
input,select{display:block;width:100%;margin:5px 0 0;padding:7px 9px;border:1px solid #abb6ad;border-radius:4px;font:14px system-ui;color:var(--ink);background:#fff;height:38px}
button{padding:0;background:none;cursor:pointer;text-decoration:underline;border:0;font:inherit}
form button{height:38px;padding:0 6px;font-size:14px}
.bar{padding:12px 0}
#count{color:var(--ink);font-weight:650}
.layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:3vw;align-items:start}
#list,article{max-height:70vh;overflow:auto;scrollbar-gutter:stable;overscroll-behavior:contain}
#list h3{position:sticky;top:0;background:var(--ink);padding:8px 12px;color:var(--paper);z-index:1}
.row{display:grid;grid-template-columns:24px minmax(0,1fr) minmax(85px,23%);gap:10px;padding:11px 12px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--ink);overflow-wrap:anywhere;scroll-margin-block:38px 5px}
.row:hover{background:#f1efe3}
.row[aria-current]{background:#e3ede6;box-shadow:inset 3px 0 var(--green)}
.row:focus-visible{outline-offset:-3px}
.row span{display:block}
.row .title{font-weight:600;line-height:1.35}
.row code,.row .person{color:var(--muted);font-size:12px}
.side{text-align:right}
.state{color:var(--muted);font-size:13px;font-weight:650;text-transform:capitalize}
[data-state=blocked],[data-state=stale],[data-state=changes],.urgent{color:var(--oxide)}
[data-state=accepted],[data-state=active]{color:var(--green)}
[data-state=review]{color:#654397}
article{padding:20px 22px;overflow-wrap:anywhere;background:#fff;border-top:3px solid var(--oxide)}
article h3{margin:18px 0 5px}
dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;border-block:1px solid var(--line);padding:12px 0}
dd{margin:1px 0 0;font-size:14px}
ul{padding-left:19px}
li+li{margin-top:5px}
p{white-space:pre-line}
.command{display:block;background:#eff2eb;padding:10px;user-select:all}
footer{padding:14px 0;border-top:1px solid var(--line);margin-top:18px}
@media(max-width:1050px){form{grid-template-columns:repeat(4,minmax(0,1fr))}label:first-child{grid-column:span 2}}
@media(max-width:760px){
  main{padding:12px 0;width:93%}
  .layout{grid-template-columns:minmax(0,1fr);gap:16px}
  form{grid-template-columns:repeat(3,minmax(0,1fr))}
  #list{max-height:43vh}
  article{max-height:none;padding:16px}
  .row{gap:7px;padding:10px 7px;font-size:14px}
  header,nav{gap:8px 12px}
}
@media(max-width:480px){form{grid-template-columns:repeat(2,minmax(0,1fr))}nav{font-size:12px}}
</style>
</head>
<body>
<main>
<header>
<div><small>Summer 406 BCE &nbsp; / &nbsp; Athens</small><h1>Project tasks</h1></div>
<nav aria-label="Project references"><a class="bible" href="../Reconstruction.html#bible" target="_blank" rel="noopener" title="Open the historical bible in a new tab">Historical bible ↗</a><a href="timeline.html">Visual timeline</a><a href="README.md">Agent guide</a><a href="HISTORY.md">History notes</a><a href="LIFE.md">City life</a><a href="RENDERING.md">Rendering</a><a href="CRITICS.md">Critics</a></nav>
</header>
<form id="filters" role="search" autocomplete="off">
<label>Search<input id="query" type="search" placeholder="Find a task, place, file or agent"></label>
<label>Queue<select id="queue"><option value="">All queues</option></select></label>
<label>Status<select id="status"><option value="open">Open</option><option value="">All statuses</option></select></label>
<label>Priority<select id="priority"><option value="">All priorities</option></select></label>
<label>Owner<select id="owner"><option value="">All owners</option></select></label>
<label>Critic<select id="critic"><option value="">All roles</option></select></label>
<button type="reset">Reset</button>
</form>
<div class="bar"><span id="count" role="status"></span><span id="totals"></span><button type="button" id="skip">Go to task brief</button></div>
<div class="layout">
<section id="list" aria-label="Matching tasks" tabindex="0"></section>
<article id="detail" aria-label="Task brief" tabindex="-1"></article>
</div>
<footer>Offline snapshot. Run <code>node tools/athens.mjs board</code> at the project root and reload for current assignments. Share a task by its fragment link within the same checkout.</footer>
<noscript>Enable JavaScript to filter tasks or run node tools/athens.mjs status in the project.</noscript>
</main>
<script type="application/json" id="tasks">${data}</script>
<script>(${taskDesk.toString()})(${atlasRecord.toString()})</script>
</body>
</html>\n`;
}

function taskDesk(atlasRecord) {
  const get = id => document.getElementById(id);
  const rows = JSON.parse(get('tasks').textContent);
  const indexed = new Map(rows.map(row => [row.id, row]));
  const list = get('list'), detail = get('detail'), form = get('filters');
  const links = new Map();
  const queues = {project:'Project', scene:'Scenes', archaeology:'Archaeology'};
  const columns = ['queue','status','priority','owner','critic'];
  const owner = row => row.owner || 'Unassigned';
  const fragment = id => '#' + encodeURIComponent(id);
  const count = status => rows.filter(r => r.status === status).length;
  let current;

  function add(el, tag, text, cls) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    el.append(node);
    return node;
  }
  function link(el, label, href, cls) {
    const a = add(el, 'a', label, cls);
    a.href = href;
    return a;
  }
  function state(el, row) {
    add(el, 'span', row.status, 'state').dataset.state = row.status;
  }
  function sources(el, path) {
    const pieces = path.split('/');
    if (pieces.some(part => !part || part === '.' || part === '..' || /[\\:]/.test(part))) {
      add(el, 'code', path);
    } else {
      link(el, path, '../../' + pieces.map(encodeURIComponent).join('/'));
    }
  }
  for (const key of columns) {
    const values = new Set(rows.map(row => key === 'owner' ? owner(row) : row[key]));
    for (const value of [...values].sort()) {
      const label = key === 'priority' ? 'P' + value : key === 'queue' ? queues[value] : value;
      get(key).add(new Option(label, value));
    }
  }
  get('totals').textContent = [rows.length + ' total', count('review') + ' awaiting review',
    count('blocked') + ' blocked', count('accepted') + ' accepted'].join('   ·   ');
  function show(id, scroll = false) {
    links.get(current)?.removeAttribute('aria-current');
    current = id;
    const row = indexed.get(id);
    detail.replaceChildren();
    detail.scrollTop = 0;
    if (!row) {
      add(detail, 'p', 'No task selected. Adjust the filters to find work.');
      return;
    }
    const active = links.get(id);
    active?.setAttribute('aria-current', 'true');
    if (scroll) active?.scrollIntoView({block:'nearest'});
    const byline = add(detail, 'div', null, 'byline');
    link(byline, id, fragment(id)).title = 'Link to this task';
    state(byline, row);
    add(detail, 'h2', row.title);
    const dl = add(detail, 'dl');
    function field(name, value) {
      const pair = add(dl, 'div');
      add(pair, 'dt', name);
      return add(pair, 'dd', value);
    }
    field('Owner', owner(row));
    field('Reviewer', row.reviewer || 'Unassigned');
    link(field('Critic charter'), row.critic, 'CRITICS.md' + fragment(row.critic));
    field('Queue / priority', queues[row.queue] + ' · P' + row.priority);
    const evidence = add(detail, 'div', null, 'evidence');
    const site = atlasRecord(row);
    function reference(label, hash) {
      const a = link(evidence, label + ' ↗', '../Reconstruction.html' + fragment(hash));
      a.target = '_blank';
      a.rel = 'noopener';
      a.title = label + ' (opens in a new tab)';
    }
    if (site) reference('Site record', site);
    reference('Historical bible', 'bible');
    function section(title, values, write) {
      if (!values?.length) return;
      add(detail, 'h3', title);
      const ul = add(detail, 'ul');
      for (const item of values) write(add(ul, 'li'), item);
    }
    if (row.direction) {
      add(detail, 'h3', 'Coordinator direction', 'urgent');
      add(detail, 'p', row.direction.note);
    }
    section('Open findings', row.issues, (li, item) => { li.textContent = item; });
    add(detail, 'h3', 'What the critic checks');
    add(detail, 'p', row.criteria);
    if (row.note || row.updated) {
      add(detail, 'h3', 'Latest activity' + (row.updated ? ' · ' + row.updated : ''));
      add(detail, 'p', row.note);
    }
    section('Prerequisites', row.needs, (li, item) => {
      if (indexed.has(item)) {
        link(li, item, fragment(item));
        li.append(' · ' + indexed.get(item).status);
      } else li.textContent = item;
    });
    section('Source registers', row.references, sources);
    section('Project files', row.inputs, sources);
    section('Submitted evidence', row.proof, sources);
    if (/^[a-z0-9][a-z0-9_./:-]*$/i.test(id)) {
      add(detail, 'h3', 'Full brief');
      add(detail, 'code', 'node tools/athens.mjs show ' + id, 'command');
    }
  }
  const searchable = rows.map(({needs,pending,digest,revision,...row}) => JSON.stringify(Object.values(row)).toLowerCase());
  function filter() {
    const query = get('query').value.toLowerCase().trim();
    const terms = query.split(/\s+/);
    const exact = indexed.has(query);
    const matches = rows.filter((row,i) => columns.every(key => {
      const value = get(key).value;
      if (!value) return true;
      if (key === 'status' && value === 'open') return row.status !== 'accepted';
      return String(key === 'owner' ? owner(row) : row[key]) === value;
    }) && (exact ? row.id === query : terms.every(term => searchable[i].includes(term))));
    list.replaceChildren();
    links.clear();
    for (const [key, label] of Object.entries(queues)) {
      const group = matches.filter(r => r.queue === key).sort((a,b) => a.priority - b.priority);
      if (!group.length) continue;
      add(list, 'h3', label + ' · ' + group.length);
      for (const row of group) {
        const a = link(list, null, fragment(row.id), 'row');
        links.set(row.id, a);
        add(a, 'code', 'P' + row.priority, row.priority === 0 ? 'urgent' : '');
        const main = add(a, 'span');
        add(main, 'span', row.title, 'title');
        add(main, 'code', row.id + ' · ' + row.critic);
        const side = add(a, 'span', null, 'side');
        state(side, row);
        add(side, 'span', owner(row), 'person');
      }
    }
    get('count').textContent = matches.length + ' matching ' + (matches.length === 1 ? 'task' : 'tasks');
    if (!matches.length) add(list, 'p', 'No matches. Reset filters or try a shorter search.');
    list.scrollTop = 0;
    show(links.keys().next().value);
  }
  function visit() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!id) { show(links.keys().next().value); return; }
    if (!indexed.has(id)) {
      get('count').textContent = 'Task missing from this snapshot. Refresh the board.';
      show(null);
      return;
    }
    if (!links.has(id)) {
      form.reset();
      get('status').value = '';
      filter();
    }
    show(id, true);
    if (window.matchMedia?.('(max-width:760px)').matches) detail.focus();
  }
  function refresh() {
    if (location.hash) {
      // Some local-file viewers restrict the History API.
      try { history.replaceState(null, '', location.href.split('#')[0]); }
      catch { location.hash = ''; }
    }
    filter();
  }
  form.addEventListener('input', refresh);
  form.addEventListener('submit', event => event.preventDefault());
  form.querySelector('button').addEventListener('click', event => {
    event.preventDefault();
    form.reset();
    refresh();
  });
  get('skip').addEventListener('click', () => detail.focus());
  window.addEventListener('hashchange', visit);
  filter();
  if (location.hash) visit();
}
