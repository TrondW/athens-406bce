import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import vm from 'node:vm';
import {checkTimeline, entries, milestone, publish, publishReplaced} from '../tools/athens-timeline.mjs';
import {definitions, desk, read, root} from '../tools/athens-board.mjs';
import {renderBoard} from '../docs/coordination/board.mjs';
import {needs, present} from './support/evidence.mjs';

const timeline=desk+'timeline.html';
const rows=[{id:'timeline'},{id:'scene-market'},{id:'plot/plan'}];
const args=['timeline','atlas','Two matched views','The approach changed. The route still needs a walk.',
  'docs/visual-review/rounds/quarry/parthenon.jpg','West court','docs/CITY_PLAN.md','docs/visual-review/rounds/ink/parthenon.jpg'];
const temp=t=>{
  const dir=mkdtempSync(join(tmpdir(),'athens-timeline-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  mkdirSync(join(dir,'milestones'));
  return dir;
};
test('one paragraph, existing tasks and local evidence required across all queues',()=>{
  for(const row of rows) assert.equal(milestone(rows,[row.id,...args.slice(1)]).task,row.id);
  for(const [i,bad] of [[0,'unknown'],[1,'A B'],[2,' '],[3,'A\nB'],[3,'A\u2029B'],[3,'a'.repeat(651)],
    [4,'https://example.org/a.jpg'],[4,'external_assets/study.png'],[4,'docs/visual-review/../../outside.png'],
    [4,'docs/visual-review/unknown.jpg'],[4,'docs/CITY_PLAN.md'],[5,''],[6,'out/probe.md'],[6,'docs/../README.md'],
    [6,desk+'Board.html'],[6,desk+'events.json'],[7,args[4]]])
    assert.throws(()=>milestone(rows,args.with(i,bad)),String(bad));
  assert.throws(()=>milestone(rows,args,'yesterday'));
  assert.throws(()=>milestone(rows,args.slice(0,6)));
  assert.throws(()=>milestone(rows,[...args,'extra']));
});
test('concurrent processes retain all reports, sort by UTC and ignore partial files',async t=>{
  const dir=temp(t);
  const run=promisify(execFile);
  const code="import {publish} from './tools/athens-timeline.mjs'; await publish([{id:'timeline'}],process.argv.slice(2),process.argv[1]);";
  await Promise.all(['gamma','beta','alpha'].map(who=>run(process.execPath,
    ['--input-type=module','-e',code,dir,...args.with(1,who)],{cwd:root})));
  writeFileSync(join(dir,'milestones','unrelated.tmp'),'{');
  const list=entries(dir);
  assert.deepEqual(list.map(e=>e.who).sort(),['alpha','beta','gamma']);
  assert.ok(list[0].at>list[1].at && list[1].at>list[2].at);
  assert.equal(checkTimeline(rows,dir),3);
  await assert.rejects(publish(rows,args.with(1,'alpha'),dir),/Already logged/);
  assert.deepEqual(entries(dir),list);
});
test('preserve plain text and restore a missing index without rewriting evidence',async t=>{
  const dir=temp(t),path=join(dir,'timeline-data.js');
  const title='</script><img src=x onerror=alert(1)>';
  await publish(rows,args.with(2,title),dir);
  const saved=readFileSync(path,'utf8');
  assert.doesNotMatch(saved,/<\/script>/);
  let received;
  vm.runInNewContext(saved,{showMilestones:list=>received=list});
  assert.equal(received[0].title,title);
  rmSync(path);
  assert.throws(()=>checkTimeline(rows,dir));
  await publish(rows,null,dir);
  assert.equal(readFileSync(path,'utf8'),saved);
  const [item]=entries(dir);
  const record=join(dir,'milestones',item.at.replace(/[-:.]/g,'')+'-timeline.json');
  writeFileSync(record,JSON.stringify({...item,hash:'changed'}));
  assert.throws(()=>checkTimeline(rows,dir),/Stale visual index/);
  await assert.rejects(publish(rows,null,dir),/image changed/);
  await assert.rejects(publish(rows,args.with(1,'reader'),dir),/image changed/);
  assert.equal(readFileSync(path,'utf8'),saved);
});
test('an overwritten picture blocks the check until a correction names its old and present fingerprint',async t=>{
  const dir=temp(t);
  // The tool only takes pictures of the project, so this one lives there for the length of the test.
  const shots=mkdtempSync(join(root,'docs/visual-review/timeline-test-'));
  t.after(()=>rmSync(shots,{recursive:true,force:true}));
  const picture=join(shots,'shot.jpg'), path=picture.slice(join(root,'/').length);
  const [a,b]=[args[4],args[7]].map(p=>join(root,p));
  copyFileSync(a,picture);
  await publish(rows,args.with(4,path),dir);
  await publish(rows,args.with(1,'reader').with(4,path),dir);
  const id=e=>e.at.replace(/[-:.]/g,'')+'-timeline';
  const [second,first]=entries(dir), posted=JSON.stringify(first);
  await assert.rejects(publishReplaced(rows,[id(first),'atlas','Nothing happened.'],dir),/as posted/);
  writeFileSync(picture,Buffer.concat([readFileSync(b),Buffer.from([0])]));
  assert.throws(()=>checkTimeline(rows,dir),e=>e.message.includes(id(first)) && e.message.includes(id(second)));
  // One correction alone leaves the other entry unexplained: nothing is written.
  await assert.rejects(publishReplaced(rows,[id(first),'atlas','Overwritten by a later shot.'],dir),/image changed/);
  assert.equal(entries(dir).length,2);
  assert.equal(await publishReplaced(rows,[id(first),'atlas','Overwritten by a later shot.',id(second)],dir),4);
  assert.equal(checkTimeline(rows,dir),4);
  assert.equal(JSON.stringify(entries(dir).at(-1)),posted);
  await assert.rejects(publishReplaced(rows,['unknown','atlas','Text.'],dir),/Unknown milestone/);
  writeFileSync(picture,Buffer.concat([readFileSync(b),Buffer.from([1])]));
  assert.throws(()=>checkTimeline(rows,dir),/image changed/);
});
test('the offline board and the guide lead to the timeline',()=>{
  assert.match(renderBoard([]),/href="timeline.html"/);
  assert.match(read('AGENTS.md'),/athens.mjs milestone/);
});
test('the timeline page reads offline, refreshes itself and writes plain text only',needs(timeline),()=>{
  const html=read(timeline);
  assert.match(html,/href="Board.html"/);
  assert.match(html,/setInterval\(refresh,30000\)/);
  assert.match(html,/@media\(max-width:760px\)/);
  assert.doesNotMatch(html,/innerHTML|https?:\/\//);
});
test('the index lists exactly the dated reports',needs(desk+'timeline-data.js',desk+'milestones'),()=>{
  let listed;
  vm.runInNewContext(read(desk+'timeline-data.js'),{showMilestones:list=>listed=list});
  assert.ok(listed.length>0);
  assert.equal(JSON.stringify(listed),JSON.stringify(entries()));
});
// Most posted pictures are too large for the repository, so a clean checkout lacks them.
const posted=present(desk+'milestones')?[...new Set(entries().flatMap(e=>[e.image,e.before]).filter(Boolean))]:[];
const lost=posted.filter(path=>!present(path)).length;
test('the index, the dated reports, their pictures and their sources agree',
  lost?{skip:`${lost} of ${posted.length} posted pictures are not in this checkout`}:needs(desk+'timeline-data.js',desk+'events.json'),()=>{
  assert.ok(checkTimeline(definitions())>0);
});

// Run the page script with a small in-memory DOM fixture. No game, GPU or browser required.
test('the reader keeps its place when a post arrives and supports task links, filtering and comparisons',needs(timeline),()=>{
  function element(){
    return {value:'',children:[],dataset:{},isConnected:true,
      setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},
      scrollIntoView(){this.visited=true;},getBoundingClientRect(){return {top:30,bottom:260};}};
  }
  function selectors(names) {
    const nodes=new Map(names.map(name=>[name,element()]));
    return name=>nodes.get(name);
  }
  const get=selectors(['#feed','form','#author','#search','dialog','#new','#empty button','#close','#entry','#error',
    '#count','#empty','#swap','#large','#largeTitle','#original','#description','#view']);
  const feed=get('#feed');
  feed.replaceChildren=(...items)=>{feed.children=items; for(const a of items) a.parentNode=feed;};
  get('#entry').content={firstElementChild:{cloneNode(){
    const item=element();
    item.querySelector=selectors(['time','.stamp span','.stamp a','.stamp b','h2','p','.task','.proof','img','.frame','figcaption','.compare']);
    item.querySelector('.compare').children=[element(),element()];
    return item;
  }}};
  get('#author').add=()=>{};
  get('dialog').showModal=function(){this.open=true;};
  get('dialog').close=function(){this.open=false;this.onclose();};
  get('form').reset=()=>{get('#author').value=get('#search').value=get('#view').value='';get('form').onreset();};
  const document={querySelector:get,createElement:element,addEventListener(){},head:{append(){}},
    getElementById:id=>feed.children.find(a=>a.id===id)};
  const page={document,location:{hash:''},window:{addEventListener(){}},setInterval(){},Option:class {},
    queueMicrotask:fn=>fn(),scrollY:0,scrollBy(){},scrollTo(){}};
  vm.runInNewContext(read(timeline).match(/<script>([\s\S]+?)<\/script>/)[1],page);
  const older=milestone(rows,args,'2026-12-18T00:00:00.000Z');
  const newer=milestone(rows,['plot/plan','survey','A study','A test.',...args.slice(4,7)],'2026-12-18T00:01:00.000Z');
  page.showMilestones([{...older,who:'editor',at:'2026-12-18T00:02:00.000Z',
    replaces:{entry:'20261218T000000000Z-timeline',image:['posted','present']}},older]);
  assert.match(feed.children[1].querySelector('img').alt,/replaced after posting, see editor, 18 Dec 2026/);
  page.showMilestones([older]);
  const first=feed.children[0];
  assert.doesNotMatch(first.querySelector('img').alt,/replaced/);
  assert.equal(first.querySelector('p').textContent,args[3]);
  first.querySelector('.compare').children[0].onclick();
  assert.equal(first.querySelector('img').src,'../../'+args[7]);
  first.querySelector('.frame').onclick();
  assert.ok(get('dialog').open);
  get('#swap').onclick();
  assert.equal(get('#original').href,'../../'+args[4]);
  get('#close').onclick();
  assert.ok(!get('dialog').open);
  page.scrollY=160;
  page.showMilestones([newer,older]);
  assert.equal(feed.children[1],first);
  assert.equal(get('#new').hidden,false);
  const latest=feed.children[0];
  assert.equal(latest.querySelector('.task').href,'Board.html#plot%2Fplan');
  get('#view').value='compare';
  get('form').oninput();
  assert.ok(latest.hidden && !first.hidden);
  get('#search').value='nothing';
  get('form').oninput();
  assert.equal(get('#empty').hidden,false);
  get('#empty button').onclick();
  get('#author').value='survey';
  get('form').oninput();
  assert.ok(first.hidden && !latest.hidden);
  page.location.hash='#'+first.id;
  page.jump();
  assert.ok(!first.hidden && first.visited);
});
