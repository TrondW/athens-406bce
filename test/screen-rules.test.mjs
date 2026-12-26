// What holds for every screen together: who may speak, the sizes of letters,
// and that each work of the hands can be done with a gamepad, held and let go.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {RANK,may,stays,survey} from '../src/life/hud/priority.js';
import {Queue} from '../src/life/hud/queue.js';
import {PadHeld,forPad} from '../src/life/inputs.js';
import {Coach} from '../src/ui/coach.js';
import {emit} from '../src/game/bus.js';
const none=()=>({whole:false,line:false,chase:false,prompt:false,note:null,arrival:false,voice:false,lesson:false});
const on=o=>({...none(),...o});
test('story, danger, prompt, note, lesson: one asks and one tells',()=>{
  assert.deepEqual(Object.keys(RANK).sort((a,b)=>RANK[b]-RANK[a]),['story','danger','prompt','note','lesson']);
  for(const k of Object.keys(RANK)){assert.equal(may(k,on({whole:true})),false,k+' in a scene');assert.equal(may(k,on()),true,k+' alone')}
  for(const k of ['danger','note','lesson'])assert.equal(may(k,on({line:true})),false,k+' over a line');
  assert.equal(may('danger',on({note:'note'})),true);assert.equal(may('note',on({note:'danger'})),false);assert.equal(may('note',on({arrival:true})),false);assert.equal(may('note',on({voice:true})),false);
  assert.equal(may('note',on({prompt:true})),true);assert.equal(may('lesson',on({prompt:true})),false);assert.equal(may('lesson',on({prompt:true}),true),true);
  assert.equal(may('lesson',on({note:'note'})),false);assert.equal(may('note',on({chase:true})),false);
  assert.equal(stays('note',on({note:'danger'})),false);assert.equal(stays('note',on({note:'note'})),true);assert.equal(stays('danger',on({chase:true})),true);assert.equal(stays('danger',on({line:true})),false);
});
test('danger cuts a note short, and the note is said afterwards',()=>{
  const said=[],q=new Queue({show:n=>said.push(n.text),hide(){}});
  q.push({kind:'note',text:'news',weight:9});for(let i=0;i<10;i++)q.update(.1);assert.deepEqual(said,['news']);
  q.push({kind:'note',text:'gates',danger:true});for(let i=0;i<150;i++)q.update(.1);assert.deepEqual(said,['news','gates','news']);
});
const page=(o={})=>{globalThis.document??={createElement:()=>({append(){},setAttribute(){},style:{},classList:{add(){}}})};
  const x={t:1000,visiting:true,visible:true,modal:false,map:{isOpen:false},about:{on:false},touch:{on:false},moments:{near:null},arrival:{hidden:true},hint:{hidden:true,replaceChildren(){}},settings:{hints:true,taught:{move:true,look:true,run:true,about:true,more:true,map:true}},set(k,v){this.settings[k]=v},walker:{active:true,yaw:0,velocity:{x:0,z:0},worldPos:{x:0,z:0},hero:{_hold:()=>null}},...o};
  x.coach=new Coach(x);x.coach.begin();x.coach.last=-600;return x};
const run=(x,s)=>{for(let i=0;i<s*4;i++){x.t+=.25;x.coach.notice()}};
test('climbing is told at the first wall, the satchel at the first purchase, ten minutes apart, never in a scene',()=>{
  let x=page();x.walker.hero._before=()=>({kind:'up',high:1.4});run(x,2);assert.equal(x.coach.now?.id,'climb');run(x,12);assert.equal(x.coach.now,null);
  emit('life:coin',{by:-2});run(x,60);assert.equal(x.coach.now,null,'too soon after the last');
  x=page();emit('life:coin',{by:-2});x.modal=true;run(x,5);assert.equal(x.coach.now,null,'the stall is still open');x.modal=false;run(x,1);assert.equal(x.coach.now?.id,'satchel');
  emit('satchel',{});assert.equal(x.coach.now,null);assert.ok(x.settings.taught.satchel);
  x=page();x.walker.hero._before=()=>({barred:true});run(x,3);assert.equal(x.coach.now,null,'a sacred wall');
  x=page();x.walker.hero._before=()=>({kind:'up'});x.game={on:true,holds:new Set(['scene']),quests:{tracked:null,done:()=>true}};run(x,3);assert.equal(x.coach.now,null,'in a scene');
});
const styles=[];for(const d of ['src/ui',...readdirSync('src/life',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>'src/life/'+e.name)])for(const f of readdirSync(d))if(f.endsWith('.css')&&f!=='athens.css')styles.push(d+'/'+f);
// Words, reading, speech, heads, titles; the clock on a bench and the name of the game stand apart.
const SCALE=[16,18,21,26,34],TITLES=[44,84];
test('five sizes of letters on every screen, and all of them grow with the setting',()=>{
  const odd=[];for(const f of styles){const css=readFileSync(f,'utf8').replace(/\/\*[^]*?\*\//g,'');
    for(const m of css.matchAll(/(?:font|font-size):([^;}]*?)(\d+(?:\.\d+)?)px([^;}]*)/g)){if(/clamp|max\(/.test(m[0])||TITLES.includes(+m[2]))continue;if(!SCALE.includes(+m[2]))odd.push(f+': '+m[0].slice(0,70));else if(!/var\(--words/.test(m[0])&&!/loading|lost-picture/.test(css.slice(Math.max(0,m.index-260),m.index)))odd.push(f+' does not grow: '+css.slice(Math.max(0,m.index-50),m.index+40).replace(/\s+/g,' '))}}
  assert.deepEqual(odd,[]);
});
test('no two parts of the page give the same class to different things',()=>{
  assert.ok(!/night-dark/.test(readFileSync('src/life/home/home.css','utf8')+readFileSync('src/life/home/night.js','utf8')));
});
const stick=()=>{const p={buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]};Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[null,p]}});return p};
test('a gamepad button is held as long as it is held, and the stick has a dead middle',()=>{
  const p=stick(),h=new PadHeld(),log=[],rd=()=>h.read(n=>log.push('+'+n),n=>log.push('-'+n));
  p.buttons[0].pressed=true;rd();assert.deepEqual(log,[],'what opened the work is not its first press');p.buttons[0].pressed=false;rd();log.length=0;
  p.buttons[0].pressed=true;rd();rd();rd();p.buttons[0].pressed=false;rd();assert.deepEqual(log,['+act','-act']);log.length=0;
  p.axes[0]=-.8;rd();p.axes[0]=-.4;rd();p.axes[0]=-.1;rd();assert.deepEqual(log,['+left','-left']);assert.equal(forPad('Hold Space.'),'Hold A.');
});
test('each drawn work hears the gamepad, held, and says so in its words',async()=>{
  const {lifeHost}=await import('./support/life-host.mjs'),p=stick();
  for(const f of ['home/works/brick','home/works/tiles','home/works/well','home/works/ridge','grain/works/caulk','grain/works/haul','grain/works/lamp','grain/works/lever','grain/works/measure','grain/works/ration','grain/works/chorus','days/works/boat','days/works/torch','sets/chain','sets/jugs','sets/steps']){
    assert.ok(existsSync('src/life/'+f+'.js'),f);const {life,host}=lifeHost();host.device=()=>'gamepad';const K=Object.values(await import('../src/life/'+f+'.js')).find(k=>typeof k==='function'&&k.prototype?.padHit);assert.ok(K,f+' is a bench');
    let w;try{w=new K(life,{case:'fire',mode:'dance'},()=>{})}catch(e){assert.fail(f+': '+e.message)}
    assert.ok(!/\b[Ss]pace\b|arrow/i.test(w.line.text),f+': '+w.line.text);w.step=()=>{};w.press=()=>{};
    w.update(.02);for(const [i,n] of [[0,'act'],[14,'left'],[15,'right'],[12,'up'],[13,'down']]){p.buttons[i].pressed=true;for(let k=0;k<40;k++)w.update(.02);assert.ok(w.down.has(n),f+' '+n);p.buttons[i].pressed=false;w.update(.02);assert.ok(!w.down.has(n),f+' lets go of '+n)}
  }
});
test('his map: house, shops with their hours, neighbours he knows, never more than two dozen',async()=>{
  const {lifeHost}=await import('./support/life-host.mjs'),{marks,hoursOf}=await import('../src/life/hud/marks.js'),{plugins}=await import('../src/life/plugins.js'),{neighbours}=await import('../src/life/people/neighbours.js');
  const {life,host}=lifeHost({plugins});host.setHour(10);let all=marks(life,{knows:()=>false});assert.deepEqual(all,[]);
  life.flags['home:deed']='half';life.mine('home').stage=2;for(const n of neighbours)life.mine('people').nb[n.id]={met:3,n:1,m:'',at:3,self:0,news:0};
  all=marks(life);assert.equal(all[0].kind,'home');assert.ok(all.length<=24);assert.ok(all.some(m=>m.kind==='seller')&&all.some(m=>m.kind==='person'));
  for(const m of all){assert.ok(m.name&&Number.isFinite(m.at[0])&&m.line,m.id);assert.ok(!/\d/.test(m.line),'no numbered hours: '+m.line)}
  assert.equal(new Set(all.map(m=>m.id)).size,all.length);assert.equal(hoursOf([6,12]),'From first light until noon');
});
test('ways to what is done leave the map, and his walked ground is counted once',async()=>{
  const {MapMemory}=await import('../src/ui/map-memory.js'),store={getItem:()=>null,setItem(){}},m=new MapMemory(store);
  m.told('a',[],[[0,0],[9,9]]);m.told('b',[],[[0,0],[9,9]]);m.forget(r=>r.name==='a');assert.deepEqual(m.routes.map(r=>r.name),['b']);
  for(let i=0;i<30;i++)m.step(i*60,0);const one=m.ground([]);assert.ok(one(600,0)&&!one(4000,0));m.step(4000,0);const two=m.ground([]);assert.ok(two(600,0)&&two(4000,0));
});
test('looking about: no name on the hour, on a person or on another name, wherever he turns',async()=>{
  const {LookAbout}=await import('../src/ui/look-about.js'),{touch,LOOK}=await import('../src/life/hud/priority.js');
  assert.ok(LOOK.hour>LOOK.person&&LOOK.person>LOOK.place);
  globalThis.innerWidth=1024;globalThis.innerHeight=768;let turn=0;
  const vec={x:0,y:0,z:0,clone(){return {...this}},set(x,y,z){this.x=x;this.y=y;this.z=z;return this},project(){this.x=Math.sin(this.x+turn)*.9;this.y=this.y/20;this.z=0;return this}};
  const pool=Array.from({length:14},(_,i)=>({el:{style:{}},wide:120+i*9,p:{name:'n'+i,far:i<9?'x':'',person:i>8,x:i*.23,y:(i*7)%19,z:0}}));
  const me={pool,low:190,xp:{settings:{text:1},engine:{camera:{position:vec,updateMatrixWorld(){}},floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]}}}};let seen=0;
  for(let f=0;f<400;f++){
    turn+=.021;LookAbout.prototype._put.call(me,1/60);
    const up=pool.filter(q=>!q.out).map(q=>{const [,u,y]=q.put.match(/3d\(([-\d.]+)px,([-\d.]+)px/);return {u:+u,y:+y,w:q.wide,t:q.p.far?46:22}});seen+=up.length;
    for(const a of up){assert.ok(a.y-a.t/2>=188.8,'under the hour');for(const b of up)assert.ok(a===b||!touch(a,b,0),'names apart in frame '+f)}
  }
  assert.ok(seen/400>5,'and still enough names: '+seen/400);
});
test('a new view has three seconds of nothing, and a page closed on the spot has none',async()=>{
  const {survey,may,LULL}=await import('../src/life/hud/priority.js'),xp={t:10,visible:true,walker:{active:true,worldPos:{x:0,z:0}},modal:true,map:{}},on={};
  survey(xp,on);xp.modal=null;survey(xp,on);assert.ok(may('note',on),'closed where he stood');
  xp.modal=true;survey(xp,on);xp.walker.worldPos={x:300,z:0};xp.modal=null;survey(xp,on);
  assert.ok(!may('note',on)&&!may('lesson',on)&&!may('prompt',on)&&may('story',on));xp.t+=LULL+.1;survey(xp,on);assert.ok(may('note',on)&&may('prompt',on));
});
test('in the square the square is named first, and what stands in it only where he stands at it',async()=>{
  const {titleHere}=await import('../src/life/hud/priority.js'),{visitable}=await import('../src/data/places.js'),sq=visitable.find(p=>p.id==='agora'),leos=visitable.find(p=>/daughters of Leos/.test(p.name));
  assert.equal(titleHere(leos,sq,-363,-482,null,1e4),sq);assert.equal(titleHere(leos,sq,-363,-482,sq,30),sq);
  const [x,z]=leos.at,wide={...sq,r:200};assert.equal(titleHere(leos,wide,x+2,z,sq,90),leos);assert.equal(titleHere(leos,wide,x+40,z,sq,90),wide);assert.equal(titleHere(leos,sq,900,900,null,90),leos);
});
test('the morning says in one line why the date has jumped',async()=>{
  const {lifeHost}=await import('./support/life-host.mjs'),{plugins}=await import('../src/life/plugins.js'),{gone}=await import('../src/life/home/night.js'),{date,slot}=await import('../src/life/calendar.js'),{life}=lifeHost({plugins});
  const a=gone(life,date(slot('Metageitnion',24)),[]);assert.match(a,/^Six days have gone by since the 18th\. .*six days of every month/);
  assert.match(gone(life,date(slot('Metageitnion',30)),[{kind:'work',text:''}]),/^Six days have gone by since the 24th\. He worked all through them\.$/);assert.equal(gone(life,date(slot('Boedromion',1)),[]),null);
});
test('what is told never shares a place with the prompt, at any size of letters',()=>{
  const css=readFileSync(new URL('../src/ui/experience.css',import.meta.url),'utf8')+readFileSync(new URL('../src/ui/story.css',import.meta.url),'utf8');
  const [,vh,least,step]=css.match(/--line:max\((\d+)vh,(\d+)px\);--over:calc\(var\(--line\) \+ (\d+)px\*var\(--words\)\)/).map(Number);
  assert.match(css,/\.xp \.prompt\{[^}]*bottom:var\(--line\)/);
  for(const what of ['\\.voice','\\.aside','\\.hint,\\.toast','\\.large \\.arrival'])assert.match(css,new RegExp('(^|\\n)'+what+'\\{[^}]*bottom:var\\(--over\\)'),what);
  assert.match(css,/\n\.touch \.xp :is\(\.aside,\.voice\)\{bottom:auto;top:/,'with thumbs the words are at the top, at every width');
  for(const H of [540,768,844])for(const words of [1,1.25,1.5,2]){
    const line=Math.max(vh*H/100,least),prompt=16*words+21*1.3*words+4,over=line+step*words;assert.ok(over-(line+prompt)>=12,H+' '+words);
  }
});
test('what he looks at is named above the prompt, never across the screen, and not at all under a thumb',()=>{
  const css=readFileSync(new URL('../src/ui/experience.css',import.meta.url),'utf8'),rule=s=>css.match(new RegExp('(?:^|\\n|\\})'+s+'\\{([^}]*)\\}'))?.[1]??'';
  assert.match(rule('\\.visiting #context-pill'),/top:[^;]+;bottom:auto/,'one edge only, or the box is drawn out between the two');
  assert.match(rule('\\.visiting #context-pill\\.tps'),/top:auto;bottom:calc/);
  assert.match(css,/\.visiting\.touch #context-pill,[^{]*\.voice[^{]*\{display:none/,'on a telephone the button says it, and while someone speaks or a place is announced the small line waits');
});
test('the prompt says the new name when only the place has changed',async()=>{
  globalThis.location??={search:'',hostname:'localhost'};const {Moments}=await import('../src/ui/moments.js');const said=[],classes={add(){},remove(){},contains:()=>false,toggle(){}};
  const m=Object.create(Moments.prototype),near={id:'label',kind:'label',text:'Read the label',name:'',title:'Dipylon Gate'};
  Object.assign(m,{xp:{t:1,touch:{on:false},walker:{activeInputDevice:'keyboard',velocity:null}},still:0,key:null,early:null,chooser:{now:null,pick:()=>near},_gather(){},prompt:{hidden:true,classList:classes,replaceChildren(...k){said.push(near.title)},offsetWidth:0}});
  const was=globalThis.document;globalThis.document={body:{classList:classes},createElement:()=>({append(){},setAttribute(){},style:{},classList:classes,dataset:{}})};
  try{m.notice();m.notice();near.title='Royal Stoa';m.notice()}finally{globalThis.document=was}
  assert.deepEqual(said,['Dipylon Gate','Royal Stoa']);
});
