import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {Group,Matrix4,PerspectiveCamera,Vector3} from 'three';
import {mountReliefs,placeRelief,reach,readRelief,reliefLevel,reliefSites} from '../src/sculpt/relief-library.js';
import {inscription,strokesOf} from '../src/sculpt/relief-letters.js';
import {reliefTypes} from '../src/data/relief-types.js';
import {onReliefStand,reliefPlaces,reliefPlan} from '../src/data/relief-places.js';
import {graveStones,gravePlan} from '../src/data/grave-reliefs.js';
import {familyGraves,roadsideGraves} from '../src/world/grave-reliefs.js';
import {basePictures} from '../src/world/base-reliefs.js';
import {cutSlabs,isCut} from '../src/data/relief-cut.js';
import {generatedKerameikosPlots} from '../src/city/kerameikos-plots.js';

const dir=new URL('../assets/reliefs/',import.meta.url),files=readdirSync(dir),bytes=f=>{const b=readFileSync(new URL(f,dir));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const info=JSON.parse(readFileSync(new URL('reliefs.json',dir),'utf8')),names=Object.keys(info).filter(n=>!info[n].round);

test('every composition has its files, its type and its place in the common picture',()=>{
  assert.ok(names.length>=60,names.length+' compositions');
  // What is shown must be there whole. Slabs of the older cut are only in the list (their sizes serve the stands); nothing asks for their files.
  for(const n of Object.keys(info).filter(isCut))for(const end of ['.bin','-colour.ktx2','-normal.ktx2'])assert.ok(files.includes(n+end),n+end);
  assert.deepEqual(names.filter(n=>!reliefTypes[n]),[]);
  for(const [n,t] of Object.entries(reliefTypes))assert.ok(['attested','plausible','ours'].includes(t.state)&&t.title&&t.after,n);
  const seen=new Set();for(const n of names){const [x,y,w,h]=info[n].at,k=x+'/'+y;assert.ok(!seen.has(k)&&x>=0&&y>=0&&x+w<=1&&y+h<=1,n);seen.add(k)}
});
test('all files together stay under 35 MB',()=>{   // the friezes of the Erechtheion lie in the same folder, but count with the statues
  const all=files.filter(f=>!/^(far-)?frieze/.test(f)).reduce((s,f)=>s+statSync(new URL(f,dir)).size,0);assert.ok(all<35e6,(all/1e6).toFixed(1)+' MB');
});
test('the pressed meshes open whole, face the eye and keep their depth',async()=>{
  for(const n of Object.keys(info)){
    const r=await readRelief(bytes(n+'.bin'));assert.equal(r.levels.length,2,n);
    for(const [i,g] of r.levels.entries()){
      const p=g.attributes.position,ix=g.index.array,count=p.count;let up=0;assert.ok(ix.every(k=>k<count),n);assert.ok(ix.length/3<=(i?3300:19000),n+' '+ix.length/3);
      if(info[n].round)continue;
      const {min,max}=g.boundingBox,wide=r.bend?2*r.bend*Math.sin(r.w/2/r.bend):r.w;assert.ok(Math.abs(max.x-min.x-wide)<(r.bend?.09:.03)&&max.y<r.h+.02&&min.y>-.02,n+' '+[max.x-min.x,r.w,min.y,max.y,r.h]);
      assert.ok(max.z>(n==='horos-agora'?.003:.018)&&max.z<.24,   // a boundary stone bears words, no figures
        n+' stands out '+max.z);assert.ok(min.z<0&&min.z>-.2,n);
      // The stone is closed and not turned inside out: it has the volume of a slab.
      const a=new Vector3(),b=new Vector3(),c=new Vector3();for(let k=0;k<ix.length;k+=3){a.fromBufferAttribute(p,ix[k]);b.fromBufferAttribute(p,ix[k+1]);c.fromBufferAttribute(p,ix[k+2]);up+=b.cross(c).dot(a)/6}
      assert.ok(up>r.w*r.h*r.back*.5&&up<r.w*r.h*(r.back+.14),n+' '+up);
    }
  }
});
test('nothing carved is ever turned round like a mirror image',()=>{
  assert.throws(()=>placeRelief({name:'decree-samos',x:0,y:0,z:0,scale:-1}));assert.throws(()=>placeRelief({name:'decree-samos',x:0,y:0,z:0,wide:-1}));
  for(const o of reliefPlan())assert.ok(o.scale>0&&(o.wide??1)>0);
  for(const p of gravePlan(generatedKerameikosPlots()))for(const o of p.list??[])assert.ok(o.scale>0&&o.wide>0);
  // An object that is itself mirrored refuses too.
  const from=reliefSites().length,parent=new Group(),root=new Group();parent.scale.x=-1;root.add(parent);placeRelief({name:'decree-samos',x:0,y:0,z:0,parent});
  const steps=[],engine={worldRoot:root,camera:new PerspectiveCamera(),renderer:{},addWorld:o=>root.add(o),onUpdate:f=>steps.push(f)};
  const {fetch}=globalThis;globalThis.fetch=()=>Promise.reject(Error('offline'));
  try{mountReliefs(engine);assert.equal(steps.length,1)}finally{globalThis.fetch=fetch;reliefSites().splice(from)}
});
test('words run from left to right and stand upright, in the old letters where the state writes',()=>{
  // Gamma: its foot is at the left in the new letters; the old one is a lambda turned over, with its foot at the left too.
  const middle=l=>{const s=strokesOf(l,false).flat();return s.reduce((a,[x])=>a+x,0)/s.length};assert.ok(middle('Γ')<middle('Τ')+.2);
  const row=t=>{const g=inscription(t,[0,0,0,1,.1]),p=g.attributes.position;let lo=9,hi=-9;for(let i=0;i<p.count;i++){lo=Math.min(lo,p.getX(i));hi=Math.max(hi,p.getX(i))}return [lo,hi]};
  assert.ok(row('Ι')[0]>-.2);const [a,b]=row('ΑΣΚΛΗΠΙΩΙ ΚΑΙ ΥΓΙΕΙΑΙ');assert.ok(a>-.501&&b<.501&&b-a>.6);
  // First letter left of the last: measured on the strokes of a word whose ends differ in width.
  const g=inscription('ΙΜ',[0,0,0,1,.1]),p=g.attributes.position;let left=0,right=0;for(let i=0;i<p.count;i++)p.getX(i)<(row('ΙΜ')[0]+row('ΙΜ')[1])/2-.02?left++:right++;assert.ok(right>left*1.8,'iota stands before mu');
  for(const letter of 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ')for(const attic of [false,true])assert.ok(strokesOf(letter,attic).length,letter+attic);
  assert.notDeepEqual(strokesOf('Λ',true),strokesOf('Λ',false));
});
test('slabs stand on their own feet, apart from each other and reserved in the plan of the ground',()=>{
  const plan=reliefPlan();assert.ok(plan.length>=120);
  for(const p of reliefPlaces)assert.ok(p.why?.length>20,p.id);
  const feet=plan.filter(o=>['pillar','block','decree'].includes(o.stand));
  for(const [i,a] of feet.entries()){
    assert.ok(info[a.name],a.name);assert.ok(onReliefStand(a.x,a.z,0),a.name);
    for(const b of feet.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1,a.name+' '+b.name);
  }
  assert.ok(!onReliefStand(plan[0].x+6,plan[0].z+40,.25));
  assert.ok(new Set(plan.map(o=>o.name)).size>=34,'kinds in the shrines and along the ways');
});
test('no two gravestones in view carry the same picture',()=>{
  const spots=generatedKerameikosPlots(),plan=gravePlan(spots),all=[];assert.equal(plan.length,spots.length);
  plan.forEach((p,i)=>{for(const o of p.list??[{name:'statue '+spots[i].isNaiskos+p.variant}]){all.push({...spots[i],name:o.name});if(p.list)assert.ok(graveStones[o.name]&&info[o.name],o.name)}});
  for(const [i,a] of all.entries())for(const b of all.slice(i+1))if(a.name===b.name)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>25,a.name);
  const kinds=Object.keys(graveStones).filter(isCut).length;assert.ok(new Set(all.map(o=>o.name)).size>=Math.min(24,kinds+3));
  // The sizes the plan goes by are those of the carved slabs.
  for(const [n,[w,h]] of Object.entries(graveStones)){const [W,H]=info[n].size;assert.ok(Math.abs(w-W)<.02&&Math.abs(h-H)<.02,n+' '+[w,W,h,H])}
  const family=familyGraves(()=>0);assert.ok(family.length<=24);
  for(const [i,a] of family.entries())for(const b of family.slice(i+1))if(a.plan.list[0].name===b.plan.list[0].name)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>12);
});
test('a slab keeps its level at the border and small ones give up their detail sooner',()=>{
  assert.deepEqual([1,9,60,400].map(d=>reliefLevel(d,1)),[0,1,2,3]);
  assert.equal(reliefLevel(reach[0]*1.05,1,0),0);assert.equal(reliefLevel(reach[0]*1.05,1,1),1);
  assert.ok(reliefLevel(5,.5)>reliefLevel(5,1.4));
});
test('only slabs cut as one stone with their ground are set out',()=>{
  assert.deepEqual([...cutSlabs].sort(),names.filter(n=>info[n].one).sort());assert.ok(cutSlabs.size>=7);
  const shown=[...basePictures(()=>0,[]),...familyGraves(()=>0).flatMap(f=>f.plan.list),...roadsideGraves(()=>0,()=>0),...gravePlan(generatedKerameikosPlots()).flatMap(p=>p.list??[])];
  assert.deepEqual([...new Set(shown.map(o=>o.name))].filter(n=>!isCut(n)),[]);
  const older=names.find(n=>!isCut(n));if(older)assert.equal(placeRelief({name:older,x:0,y:0,z:0}),null);
});
test('a curved slab closes the ring round a well',()=>{
  const {bend,size:[w]}=info['well-dancers'];assert.ok(Math.abs(6*w-2*Math.PI*bend)<.02,'six pieces go once round');
});
