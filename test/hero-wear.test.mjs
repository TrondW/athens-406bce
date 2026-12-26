// Lykos is put together from parts, and changes his clothes while he walks (game/hero-parts.js, hero-wear.js,
// life/wear/catalogue.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
import {wear,byId,places,START,PICTURE,GIVEN,outfit,numbers} from '../src/life/wear/catalogue.js';
import {canDraw} from '../src/game/hero-wear.js';
import {dampens} from '../src/life/wear/index.js';
import {LYKOS,wearing} from '../src/living/lykos.js';

const {body,motion}=await dressed(),{root,parts,wardrobe}=body;
const colour=m=>[m.material].flat()[0].color.getHex(),drawn=()=>{const l=[];root.traverse(o=>{if(o.isMesh)l.push(o)});return l};
let z=0;const go=(n,v=1.5)=>{for(let i=0;i<n;i++){z+=v/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:v,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});body.follow(1/60,motion);body.pose.write()}};
const points=(m,every=7)=>{root.updateMatrixWorld(true);m.skeleton?.update();const v=new T.Vector3(),l=[];for(let i=0;i<m.geometry.attributes.position.count;i+=every)l.push(m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).clone());return l};
const apart=(a,b)=>Math.max(...a.map((p,i)=>p.distanceTo(b[i])));

test('the catalogue: every garment has its place, a price, words and numbers for whoever makes it',()=>{
  assert.equal(byId.size,wear.length,'an id twice');
  const kinds={belt:['cord','strap','woven'],feet:['bare','sandal','laced','boot'],head:['pilos','petasos','wreath'],hand:['staff']},cuts=['sack','chiton','exomis','rectangle','chlamys'];
  for(const w of wear){
    assert(places.includes(w.place),w.id);assert(Number.isInteger(w.price)&&w.price>=0,w.id);assert(w.name&&w.words&&w.make&&w.when.book>=1&&w.when.book<=5,w.id);
    if(w.place==='tunic'||w.place==='mantle'){assert(cuts.includes(w.make.cut),w.id);assert(w.make.size.length===2&&w.make.gsm>80&&w.make.gsm<900&&Number.isInteger(w.make.colour),w.id)}else assert(kinds[w.place].includes(w.make.kind),w.id);
    // What somebody gives him is on no stall (life/wear/index.js): it names the giver instead.
    if(w.gift)assert(w.price===0&&!w.from.length,w.id+' is given and sold');
    // What lies on a counter as plain goods becomes his when he puts it on (life/wear/state.js, GOODS).
    else if(w.good)assert(w.price>0&&!w.from.length,w.id+' is a thing of the market and hangs on a rail as well');else if(!GIVEN.includes(w.id)&&w.id!=='h-wreath')assert(w.price>0&&w.from.length>0,w.id+' cannot be bought');
  }
  for(const id of [...Object.values(START),...Object.values(PICTURE)])assert(id===null||byId.has(id),id);
  for(const id of Object.values(START))assert(id===null||GIVEN.includes(id),'he starts with '+id+' and does not own it');
  // Better clothes cost more, and the picture of the owner is not for the first day.
  assert(Object.values(PICTURE).reduce((s,id)=>s+byId.get(id).price,0)>200);
});
test('an outfit out of anything a save may hold',()=>{
  assert.deepEqual(outfit(undefined),START);assert.deepEqual(outfit({tunic:'gone',belt:7,feet:'t-cream',more:1}),START);
  assert.deepEqual(outfit(['t-cream','m-madder']),{...START,tunic:'t-cream',mantle:'m-madder'});assert.equal(outfit({head:null}).head,null);
  assert.equal(outfit({tunic:null,belt:null}).tunic,START.tunic,'never without a tunic');assert.deepEqual(outfit({feet:'f-bare'},PICTURE),{...PICTURE,feet:'f-bare'});
  assert.equal(numbers(START).tunic.id,'t-sack');assert.equal(numbers(START).mantle,null);
});
test('he starts in the brown sack, and so does his double in the scenes',()=>{
  assert.deepEqual(wardrobe.on,START);assert.equal(colour(parts.chiton),byId.get('t-sack').make.colour);assert.equal(LYKOS.wool,byId.get('t-sack').make.colour);
  const c=new T.Color(LYKOS.wool),{h,s,l}=c.getHSL({},T.SRGBColorSpace);assert(h>.03&&h<.12&&s>.15&&s<.5&&l>.25&&l<.5,'brown wool: '+[h,s,l].map(v=>v.toFixed(2)));
});
/** Without the stand-in for a page that another file of tests may have left in this process: a picture is not made on it. */
const plain=f=>{const page=globalThis.document;delete globalThis.document;try{return f()}finally{if(page!==undefined)globalThis.document=page}};
test('every mesh has the marks the engine reads, and its shader can be thinned',()=>{
  const cast=drawn().filter(m=>m.castShadow).map(m=>m.name).sort();
  assert.deepEqual(cast,['chiton','hero-bag','hero-pilos',...drawn().filter(m=>m===parts.body||m===parts.head).map(m=>m.name)].sort());
  for(const m of drawn())for(const q of [m.material].flat()){
    assert(m.receiveShadow&&!m.frustumCulled&&q.userData.keepShader,m.name);assert(q.customProgramCacheKey().endsWith('|keep')&&!q.customProgramCacheKey().includes('|keep|keep'),m.name);
    const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};plain(()=>q.onBeforeCompile(s,null));assert(s.uniforms.heroKeep===body.keep&&s.fragmentShader.includes('heroKeep<.999'),m.name);
  }
});
test('he changes while he walks: nothing else moves, the cloth hangs on, the old piece is gone',async()=>{
  motion.place(0,0,0,0,()=>0);body.reset();z=0;go(90);
  const old=parts.chiton,bones=root.children.length,skin=points(parts.body),bag=points(parts.bag),strap=points(parts.strap),hang=points(old);let dropped=0,linked=[];old.geometry.addEventListener('dispose',()=>dropped++);
  body.link=async l=>{assert(l.every(m=>!m.visible),'it is not seen before it is ready');assert(parts.chiton===old,'the old one is worn until then');linked=l};
  assert.equal(await body.dress({tunic:'t-cream',belt:'b-woven'}),true);
  assert(parts.chiton!==old);assert(linked.includes(parts.chiton)&&parts.chiton.visible);assert.equal(dropped,1);assert(!old.parent);assert.equal(root.children.length,bones,'nothing is left behind');
  assert.equal(colour(parts.chiton),byId.get('t-cream').make.colour);assert.equal([parts.chiton.material].flat()[1].color.getHex(),byId.get('b-woven').make.colour);assert.equal(wearing.cloth,byId.get('t-cream').make.colour);
  assert(apart(points(parts.body),skin)<1e-6);assert(apart(points(parts.bag),bag)<1e-6);assert(apart(points(parts.strap),strap)<.07,'the strap lies on the other cloth, near where it lay: every tunic has its own cut now');
  // Every tunic has its own cut and its own points: each new point has cloth of the old one near it.
  go(1);const gap=Math.max(...points(parts.chiton,61).map(p=>Math.min(...hang.map(q=>q.distanceTo(p)))));assert(gap<.12,'the cloth does not jump: '+gap.toFixed(3));go(60);
  body.link=null;assert(wardrobe.times.swap<50,`changed in ${wardrobe.times.swap.toFixed(0)} ms: a busy Mac can be the cause`);
});
test('of several wishes the last one wins, and holds what the others asked for',async()=>{
  const a=body.dress({tunic:'t-sea'}),b=body.dress({feet:'f-laced'}),c=body.dress(['b-leather']);
  assert.deepEqual(await Promise.all([a,b,c]),[false,false,true]);assert.equal(wardrobe.on.tunic,'t-sea');assert.equal(wardrobe.on.feet,'f-laced');assert.equal(wardrobe.on.belt,'b-leather');
  // All footwear is made now (hero-sandals.js): the travelling hat is what still has nothing.
  assert.deepEqual(wardrobe.missing,[]);await body.dress({head:'h-petasos'});assert.deepEqual(wardrobe.missing,['h-petasos'],'what cannot be drawn says so');await body.dress({head:'h-pilos'});
});
test('a piece can lie ready beside him: put on at the word, or thrown away, and nothing of it is seen before',async()=>{
  const seen=()=>drawn().filter(m=>m.visible&&m.layers.test(new T.Layers())).length,was=wardrobe.on.tunic,n=seen(),count=root.children.length;
  let say,lies=0;const no=body.dress({tunic:'t-fine'},{when:new Promise(r=>{say=r}),ready:()=>lies++});while(!lies){go(1);await new Promise(r=>setImmediate(r))}
  go(5);assert.equal(seen(),n);assert.equal(wardrobe.on.tunic,was);say(false);assert.equal(await no,false);assert.equal(wardrobe.wanted.tunic,was);assert.equal(root.children.length,count,'thrown away whole');
  lies=0;const yes=body.dress({tunic:'t-fine'},{when:new Promise(r=>{say=r}),ready:()=>lies++});while(!lies)await new Promise(r=>setImmediate(r));say(true);assert.equal(await yes,true);assert.equal(wardrobe.on.tunic,'t-fine');assert.equal(seen(),n);await body.dress({tunic:was});
});
test('what no part can make is the same list in the shop and in the parts',async()=>{
  const on={...wardrobe.on};for(const w of wear){await body.dress([w.id]);assert.equal(wardrobe.missing.includes(w.id),!canDraw(w.id),w.id+': see UNDRAWN in hero-wear.js')}await body.dress(on);
});
test('what has been in the vat has the colour of the vat, also where the loom knows a better one than the catalogue',async()=>{
  const on={...wardrobe.on},dyed=numbers({...START,tunic:'t-cream'},{'t-cream':{colour:0x93402f}});assert.equal(dyed.tunic.colour,0x93402f);assert.notEqual(dyed.tunic.id,'t-cream');
  await body.dress({tunic:'t-cream',state:{'t-cream':{dust:0,wear:0,salt:0,mends:0,colour:0x93402f}}});assert.equal(colour(parts.chiton),0x93402f);await body.dress({...on,state:{}});
});
test('without the bag, wet and barefoot: a change keeps all of it',async()=>{
  body.wear(false);body.soak(1);const dry=new T.Color(byId.get('t-work').make.colour);
  await body.dress({tunic:'t-work',feet:'f-bare',head:null});assert.equal(parts.bag.visible,false);assert.equal(parts.strap.visible,false);assert(!parts.shoes&&!parts.cap);
  const wet=[parts.chiton.material].flat()[0].color;assert(wet.r<dry.r*.6,'new cloth is wet as he is');body.soak(0);assert(Math.abs(wet.r-dry.r)<1e-6);
  body.wear(true);assert(parts.bag.visible);go(30);
});
test('one sees the outer side of a belt: every face of it looks the way that its light is reckoned',async()=>{
  const on={...wardrobe.on};for(const id of ['b-woven','b-leather','b-cord']){
    await body.dress({belt:id});const g=parts.belt.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index,a=[0,1,2].map(()=>new T.Vector3()),N=new T.Vector3();let good=0,all=0;
    for(let i=0;i<ix.count;i+=3){a.forEach((v,k)=>v.fromBufferAttribute(p,ix.getX(i+k)));N.fromBufferAttribute(n,ix.getX(i));const f=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0]));if(f.length()<1e-9)continue;all++;if(f.dot(N)>0)good++}
    assert(good>all*.97,id+': '+good+' of '+all);
  }
  await body.dress({...on,state:{}});
});
test('in the rain a piece fresh from the peg keeps the colour that it had in his hands, a dyed one too, and gets wet from then on',async()=>{
  const on={...wardrobe.on},W={damps:new Map([['b-cord',.6]]),soaked:true},tone=()=>[parts.chiton.material].flat()[0].color,dry=new T.Color(byId.get('t-cream').make.colour);
  body.soak(.6);await body.dress({tunic:'t-cream',belt:'b-cord',mantle:null});dampens(W,body);assert(Math.abs(tone().r-dry.r)<1e-6);assert(parts.belt.material.color.r<new T.Color(byId.get('b-cord').make.colour).r*.8,'the old cord stays wet');
  body.soak(.65);W.soaked=true;dampens(W,body);assert(Math.abs(tone().r-dry.r)<1e-6,'after he was soaked again');W.damps.set('t-cream',.4);dampens(W,body);assert(Math.abs(tone().r-dry.r*.8)<1e-6);
  await body.dress({tunic:'t-cream',state:{'t-cream':{dust:0,wear:0,salt:0,mends:0,colour:0x93402f}}});dampens(W,body);assert(Math.abs(tone().r-new T.Color(0x93402f).r*.8)<1e-6,'dyed');body.soak(0);W.damps.clear();W.soaked=true;dampens(W,body);await body.dress({...on,state:{}});
});
test('a piece that cannot be made leaves him as he is',async()=>{
  const was=parts.chiton,{on}=wardrobe,link=body.link,warn=console.warn;console.warn=()=>{};body.link=async()=>{throw Error('lost')};
  assert.equal(await body.dress({tunic:'t-fine'}),false);console.warn=warn;body.link=link;assert(parts.chiton===was);assert(was.visible);assert.equal(wardrobe.on,on);assert.equal(wardrobe.wanted.tunic,'t-work');
  const n=drawn().length;assert.equal(await body.dress(START),true);assert.equal(colour(parts.chiton),LYKOS.wool);assert(drawn().length>n,'sandals and cap are back');
  const count=root.children.length;await body.dress(PICTURE);await body.dress(START);assert.equal(root.children.length,count,'no bone, no mesh too many');
});
test('while a piece is made nothing of it is drawn, and of a piece that fails nothing stays',async()=>{
  const seen=()=>drawn().filter(m=>m.visible&&m.layers.test(new T.Layers())).length,was=seen(),all=root.children.length;let most=0,busy=true;
  const done=body.dress({tunic:'t-fine',feet:'f-laced'}).then(()=>{busy=false});while(busy){go(1);most=Math.max(most,seen());await new Promise(r=>setImmediate(r))}await done;
  assert.equal(most,was,'a second tunic was seen over the first');assert.equal(seen(),was);assert.equal(root.children.length,all);
  await body.dress(START);assert.equal(seen(),was);
});
test('levels of detail go over once, not back and forth',()=>{
  const seen=[];return body.admit({meshes:[],detail:n=>seen.push(n)},'probe').then(()=>{
    seen.length=0;for(let i=0;i<30;i++)body.see(1.0,56,1/60);for(let i=0;i<60;i++)body.see(i%2?2.0:1.8,56,1/60);for(let i=0;i<30;i++)body.see(4,56,1/60);for(let i=0;i<30;i++)body.see(20,56,1/60);for(let i=0;i<60;i++)body.see(i%2?8.6:9.4,56,1/60);
    assert.deepEqual(seen,[0,1,2]);for(let i=0;i<60;i++)body.see(4,14,1/60);assert.equal(body.detail,0,'a long lens is as near as a step');
  });
});
test('the round that prepares the shaders puts every garment on him that can be drawn, and each mantle over something',async()=>{
  const {outfits}=await import('../tools/bake-hero.js'),catalogue=await import('../src/life/wear/catalogue.js'),{canDraw}=await import('../src/game/hero-wear.js'),list=outfits(catalogue,canDraw),worn=new Set(list.flatMap(o=>Object.values(o)));
  assert.deepEqual(catalogue.wear.filter(w=>canDraw(w.id)&&!worn.has(w.id)).map(w=>w.id),[]);for(const o of list)assert.ok(o.tunic&&o.belt&&o.feet,JSON.stringify(o));
});
