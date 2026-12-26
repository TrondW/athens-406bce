// What hides him where he is looked at (src/life/wear/sight.js), from where the lens looks at a stall (mirror.js), and who nods there (room.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,PlaneGeometry,Vector3} from 'three';
import {Sight} from '../src/life/wear/sight.js';
import {Mirror} from '../src/life/wear/mirror.js';
import {Room} from '../src/life/wear/room.js';

const X0=-344,Z0=-376,wood=new MeshStandardMaterial(),glassy=new MeshStandardMaterial({transparent:true,opacity:.2});
/** A city that lies somewhere else than its origin, as the real one does: worldRoot is moved, and positions in it are the city's own. */
function town(...things){
  const root=new Group();root.position.set(512,0,-1024);for(const [w,h,d,x,y,z,m=wood] of things){const o=new Mesh(new BoxGeometry(w,h,d),m);o.position.set(X0+x,y+h/2,Z0+z);root.add(o)}root.updateMatrixWorld(true);
  return {worldRoot:root,floatingOrigin:{worldToLocalXZ:(x,z)=>[x+512,z-1024]},camera:{aspect:16/9},sunDir:null};
}
const table=[2.2,.82,.7,0,0,.95],roll=[.5,.3,.2,.1,.82,.9];
const seen=(engine,o={})=>{const s=new Sight(engine,[X0,0,Z0],o);let n=0;while(!s.work(3))assert(++n<900,'it never ends');return s};
const E=(a,r,y=1.12)=>[X0+Math.sin(a)*r,y,Z0+Math.cos(a)*r];

test('a table before him hides his feet and his knees, from behind the table; from the aisle nothing is hidden',()=>{
  const s=seen(town(table,roll));
  assert.equal(s.hidden(E(0,3),'feet'),1);assert(s.hidden(E(0,3),'all')>.3);assert.equal(s.hidden(E(0,3),'head'),0);
  for(const a of [Math.PI,2.4,-2.4])assert.equal(s.hidden(E(a,3),'all'),0,'from the aisle, '+a);
  assert(s.hidden(E(0,3,1.02),'belt')>0,'the roll of wool on the table hides the belt');assert.equal(seen(town(table)).hidden(E(0,3,1.12),'belt'),0);
});
test('goods that lie in one mesh of many copies count, and so does an awning; what one sees through, what is his own and what is switched off do not',()=>{
  const e=town(),many=new InstancedMesh(new BoxGeometry(.4,1.5,.4),wood,3);[[5,0],[0,1.4],[40,2]].forEach(([x,z],i)=>many.setMatrixAt(i,new Matrix4().makeTranslation(X0+x,.75,Z0+z)));e.worldRoot.add(many);e.worldRoot.updateMatrixWorld(true);
  assert(seen(e).hidden(E(0,3),'all')>.6);assert.equal(seen(e,{skip:[many]}).hidden(E(0,3),'all'),0);many.visible=false;assert.equal(seen(e).hidden(E(0,3),'all'),0);
  assert.equal(seen(town([2,2,.05,0,0,1.2,glassy])).hidden(E(0,3),'all'),0);
  const cloth=new Mesh(new PlaneGeometry(3,1),wood),t=town();cloth.position.set(X0,1.4,Z0+1.5);t.worldRoot.add(cloth);t.worldRoot.updateMatrixWorld(true);const s=seen(t);assert(s.hidden(E(0,3),'tunic')>.7,'a single large face');assert.equal(s.hidden(E(0,3,.4),'feet'),0);
  assert.equal(Sight.of({},[0,0,0]),null);assert.equal(Sight.of(null,[0,0,0]),null);
});
/** He stands before the counter as a buyer does; q is where the lens is when the page opens. at: where he goes and is looked at (wear/aisle.js). */
function lens(engine,from,{people=[],seller=null,sold=[],free=[0,.03,.62,.97]}={}){
  const walker={worldPos:new Vector3(X0,0,Z0),_feetY:0,_groundYAt:()=>0,engine},hero={walker,world:{_collect:()=>[]},body:{height:.955,root:new Group()},motion:{yaw:0},talks:[]};
  const life={host:{hero,folk:people.map(s=>s.p),cast:{people:new Map(people.map(s=>[s.id,s]))}}},m=new Mirror(hero,life);m.seller=seller;m.sells=sold;m.free(...free);
  const [x,y,z]=E(from,2.8,1.7),q={x,y,z,dx:-Math.sin(from),dy:-.1,dz:-Math.cos(from),fov:50};let n=0;assert.equal(m.ready,false,'not before it has looked');while(!m.tried){m.lens(1/60,q);assert(++n<200)}assert(m.shot);
  const s=m.shot,at=m.found?.at??[X0,0,Z0];return {m,s,at,P:[at[0]+Math.sin(s.a)*s.r,s.y,at[2]+Math.cos(s.a)*s.r]};
}
const she=(x,z)=>({id:'m-melitta',live:{nod:3,nodding:null,deep:0},p:{x:X0+x,z:Z0+z,y:0,yaw:Math.PI,shown:true,look:{tall:1},post:{talk:false,story:true},base:'talk'}});
test('at a stall nothing stands between the lens and him, from whichever side he came, and she who sells is beside him in the picture',()=>{
  for(const from of [Math.PI,0,1.6,-1.6,2.7]){
    const e=town(table,roll,[.08,2.3,.08,-1.1,0,1.3],[.08,2.3,.08,1.1,0,1.3]),{m,s,P,at}=lens(e,from,{people:[she(.1,1.75)],seller:'melitta',sold:['feet','belt']}),all=seen(e);
    assert.equal(all.hidden(P,'all',.955,at),0,'from '+from);assert(s.she,'she is in the picture, from '+from);assert(m._beside(P,s,she(.1,1.75).p,[at[0],.9,at[2]]));
  }
  // Where she would stand right behind him or outside the picture he is looked at alone.
  const {m}=lens(town(table),Math.PI,{people:[she(0,1.75)],seller:'melitta'});assert(!m._beside(E(Math.PI,3),{r:3},she(0,1.75).p));assert(!m._beside(E(Math.PI,3),{r:3},she(3.4,1.75).p));
});
test('for shoes the lens goes where his feet are seen, though the sun is on the other side',()=>{
  const e=town(table);e.sunDir=new Vector3(0,.6,.8);const {P,at}=lens(e,0,{sold:['feet']});assert.equal(seen(e).hidden(P,'feet',.955,at),0);
  // Boxes all round him up to his knees: then from above.
  const {P:Q}=lens(town(...[0,1,2,3,4,5,6,7].map(i=>[1.1,.55,.3,Math.sin(i*Math.PI/4)*1.35,0,Math.cos(i*Math.PI/4)*1.35])),0,{sold:['tunic']});assert(Q[1]>1.3);
});
test('it is she who nods, and not a customer who stands nearer; where she is not drawn, nobody nods',()=>{
  const s=she(0,1.7),near={x:X0+.2,z:Z0+1.5,shown:true,look:{},base:'stand'},cast=new Map([['m-melitta',s],['p-theano',{...she(9,9),id:'p-theano'}]]),life={host:{folk:[near,s.p],cast:{people:cast}}},r=new Room(life);
  assert.equal(r.nods('melitta'),s.p);assert.equal(s.live.nodding,0);assert(s.live.deep>.1);assert.equal(s.p.watching,'visitor');assert.equal(near.yes,undefined);assert.equal(near.watching,undefined);
  assert.equal(r.nods('theano'),cast.get('p-theano').p);assert.equal(r.nods('sostratos'),null);s.p.shown=false;assert.equal(r.nods('melitta'),null);s.p.shown=true;s.p.gone=true;assert.equal(r.nods('melitta'),null);
  assert.equal(new Room({host:{folk:[near]}}).nods('melitta'),null);assert.equal(near.yes,undefined);
});
test('what stands about him is looked at while he reads the counter, once; after a step it is looked at anew',async()=>{
  const e=town(table,roll),a=Sight.ahead(e,[X0,0,Z0]);assert.equal(Sight.ahead(e,[X0,0,Z0]),a);for(let i=0;i<200&&!a.done;i++)await new Promise(r=>setTimeout(r,5));assert(a.done);
  assert.equal(Sight.of(e,[X0+.01,0,Z0]),a);assert.notEqual(Sight.of(e,[X0+.4,0,Z0]),a);assert.equal(a.hidden(E(0,3),'feet'),1);assert.equal(Sight.ahead({},[0,0,0]),null);
});
test('before the lens his cloth has its fine folds, though he came with the coarse ones; it is asked for once, and not where he stands farther away',()=>{
  const e=town(),{m}=lens(e,Math.PI),b=m.hero.body;let near=1,n=0;Object.defineProperty(b,'detail',{get:()=>near,configurable:true});b.see=()=>{n++;near=0};
  m.E=[m.M[0],m.M[1],m.M[2]+3.6];m.now={fov:33.3};m._fine(.2,.1);assert.equal(n,0,'still on the way');for(let i=0;i<20;i++)m._fine(1,.1);assert.equal(n,1);near=1;m.now={fov:46};for(let i=0;i<20;i++)m._fine(1,.1);assert.equal(n,1,'too small in the picture');
});
test('in a crowd he is still seen from the front: whoever stands close beside him or behind him is no reason to show his back, whoever stands before him is',()=>{
  for(const [x,z] of [[.05,.06],[0,.5],[.45,-.2]]){const p=she(x,z),{s,P,m}=lens(town(),Math.PI,{people:[p]}),dx=(P[0]-m.M[0])/s.r,dz=(P[2]-m.M[2])/s.r;assert((p.p.x-m.M[0])*dx+(p.p.z-m.M[2])*dz<=.2,'before him: '+[x,z])}
});
