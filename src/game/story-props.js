// Things the story needs on its own ground: a table of ribbons, two chairs, a
// herm at the wrestling ground, a horse at the stable. Each is put up when the
// player comes near and taken away again. Merged meshes, no lights.
import * as THREE from 'three/webgpu';
import {kit,boxC,cylinder} from '../world/port-kit.js';
import {stoneHerms,hermShaft} from '../arch/stone-herm.js';
import {loadDoorwayHerm} from '../streaming/doorway-herm.js';
import {spots} from './story-acts.js';
import {chests,stele} from './story-bier.js';
import {jug,dish} from './story-vessels.js';

import {holds} from './quests.js';
import {load} from '../living/film-loads.js';
import {goodsMaterial} from '../world/house-fronts.js';
import {spots as side} from './story-side.js';
import {cutStump,oliveLooks} from '../plants/old-olives.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {fires} from '../materials/fire-kit.js';
const post=(k,x,y,z,r0,r1,l,n)=>{k.push().translate(x,y-l/2,z);cylinder(k,r0,r1,0,l,n,{capTop:true,capBottom:true});k.pop()};
const mesh=parts=>{const g=new THREE.Group();for(const p of parts){const m=new THREE.Mesh(p.geometry,p.material);m.receiveShadow=true;m.castShadow=m.userData.castShadow=true;g.add(m)}return g};

// Woven bands hung over a rail and laid in coils on the board.
const dyes=[0xa53a26,0xefe6d2,0x2f4a68,0xc99a3c,0x7a2f45,0x5f6f3f];
function ribbons(){
  const g=mesh(kit(({timber})=>{
    boxC(timber,0,.80,0,1.7,.045,.62,.008);
    for(const x of [-.68,.68])for(const z of [-.2,.2])post(timber,x,.39,z,.024,.024,.80,8);
    for(const x of [-.78,.78])post(timber,x,.86,-.30,.022,.019,1.72,8);
    boxC(timber,0,1.69,-.30,1.72,.03,.03,.006);
  }));
  const pos=[],col=[],nor=[],c=new THREE.Color();
  const quad=(a,b,d,e,n)=>{for(const v of [a,b,d,a,d,e]){pos.push(...v);col.push(c.r,c.g,c.b);nor.push(...n)}};
  for(let i=0;i<19;i++){
    c.set(dyes[(i*5+(i>>2))%6]).multiplyScalar(.86+.2*((i*7)%5)/5);
    const x=-.72+i*.08,w=.030,len=.50+.24*((i*3)%5)/5,sway=.02*Math.sin(i*2.1);
    for(const [side,l] of [[1,len],[-1,len*.82]]){
      let y=1.708,z=-.30+side*.018;
      for(let k=0;k<7;k++){const y2=1.708-l*(k+1)/7,z2=-.30+side*(.018+.022*Math.sin((k+1)*.9+i)),x1=x+sway*k/7,x2=x+sway*(k+1)/7;quad([x1-w/2,y,z],[x1+w/2,y,z],[x2+w/2,y2,z2],[x2-w/2,y2,z2],[0,0,side]);y=y2;z=z2}
    }
  }
  for(let i=0;i<9;i++){
    c.set(dyes[(i*4+1)%6]);const cx=-.66+i*.165,cz=.04+.12*((i%3)-1),n=30;
    for(let k=0;k<n;k++){const a=k*.62,b=(k+1)*.62,r=.018+k*.0013,q=.018+(k+1)*.0013;quad([cx+Math.cos(a)*r,.824,cz+Math.sin(a)*r],[cx+Math.cos(b)*q,.824,cz+Math.sin(b)*q],[cx+Math.cos(b)*q,.853,cz+Math.sin(b)*q],[cx+Math.cos(a)*r,.853,cz+Math.sin(a)*r],[Math.cos(a),.35,Math.sin(a)])}
  }
  const cloth=new THREE.BufferGeometry();cloth.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));cloth.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));cloth.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const m=new THREE.Mesh(cloth,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}));m.receiveShadow=true;g.add(m);return g;
}
// Two diphroi: turned legs, a woven seat.
const chairs=()=>mesh(kit(({timber,canvas})=>{
  for(const [cx,cz] of [[0,0],[1.35,.35]]){
    for(const x of [-.22,.22])for(const z of [-.18,.18]){post(timber,cx+x,.22,cz+z,.021,.030,.44,10);post(timber,cx+x,.05,cz+z,.034,.026,.05,10)}
    for(const z of [-.18,.18])boxC(timber,cx,.43,cz+z,.48,.04,.035,.008);for(const x of [-.22,.22])boxC(timber,cx+x,.43,cz,.035,.04,.38,.008);
    boxC(canvas,cx,.445,cz,.42,.018,.34,.004);
  }
}));
export const victorRibbon=()=>{
  // Round the shaft and tied in a bow at the front.
  const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0xa53a26,roughness:.88,side:THREE.DoubleSide}),strip=(pts,w=.032)=>{
    const p=[],idx=[];pts.forEach(([x,y,z],i)=>{p.push(x,y-w/2,z,x,y+w/2,z);if(i)idx.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1)});
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setIndex(idx);b.computeVertexNormals();const m=new THREE.Mesh(b,mat);m.castShadow=false;m.receiveShadow=true;g.add(m)};
  const r=.172,ring=[[-r,r],[r,r],[r,-r],[-r,-r],[-r,r]];strip(ring.map(([x,z])=>[x,1.12,z]));strip(ring.map(([x,z])=>[x,1.085,z]));
  for(const s of [-1,1]){strip(Array.from({length:13},(_,i)=>{const a=i/12*2*Math.PI;return [s*(.055-.055*Math.cos(a)),1.105+.034*Math.sin(a),r+.012+.012*Math.sin(a/2)]}),.026);strip([[s*.004,1.10,r+.014],[s*.03,1.0,r+.026],[s*.022,.90,r+.012],[s*.05,.80,r+.024]],.03)}
  return g;
};

// A plain block to sit on beside the door of the Round House, and a lamp.
// The lamps are the plain black one-nozzled kind (Agora IV, types 21-25).
export function lamp(story,id,g,x,y,z){
  const m=new THREE.MeshStandardMaterial({color:0x1d1613,roughness:.32,side:THREE.DoubleSide}),b=new THREE.Mesh(new THREE.LatheGeometry([[.001,0],[.030,0],[.050,.014],[.052,.024],[.040,.036],[.020,.034]].map(p=>new THREE.Vector2(...p)),24),m),n=new THREE.Mesh(new THREE.CylinderGeometry(.013,.017,.052,12),m);
  b.position.set(x,y,z);n.position.set(x+.062,y+.026,z);n.rotation.z=-1.25;b.castShadow=n.castShadow=false;const f=fires([['wick',{x:x+.086,y:y+.036,z,height:.032}]],'story lamp');
  g.add(b,n,f);const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);story.lampAt(id,[g.position.x+c*(x+.09)+s*(z+.40),g.position.y+y+.85,g.position.z-s*(x+.09)+c*(z+.40)]);
}
const block=()=>{const g=mesh(kit(({stone})=>{boxC(stone,0,.215,0,1.75,.43,.46,.02)}));g.lit=S=>lamp(S,'block',g,.0,.43,.06);return g};
// A wooden stand beside the door, with a lamp on it.
const stand=()=>{const g=mesh(kit(({timber})=>{for(let i=0;i<3;i++){const a=i*2.094;timber.push().translate(.10*Math.cos(a),.09,.10*Math.sin(a)).rotateY(-a);boxC(timber,0,0,0,.20,.035,.03,.006);boxC(timber,.09,-.045,0,.03,.09,.03,.006);timber.pop()}post(timber,0,.68,0,.019,.015,1.2,10);boxC(timber,0,1.285,0,.15,.022,.15,.006)}));g.lit=S=>lamp(S,'stand',g,0,1.296,0);return g};
// A small altar before the Stoa of Zeus: a die with a moulded foot and crown.
// That Zeus had one here is certain, its place and shape are ours.
function altar(){
  const g=mesh(kit(({stone})=>{boxC(stone,0,.11,0,1.75,.22,1.35,.02);boxC(stone,0,.30,0,1.16,.16,.82,.018);boxC(stone,0,.70,0,1.0,.66,.66,.012);boxC(stone,0,1.06,0,1.14,.09,.80,.018);for(const s of [-1,1])boxC(stone,s*.50,1.14,0,.12,.09,.78,.02)}));
  const j=jug();j.position.set(.70,.22,.50);g.add(j);const d=dish();d.position.set(.36,.22,.54);g.add(d);return g;
}
// There is one Korax. Until the hero's own horse is there to take the place a
// horse of the city stands in; check() looks again and sends him off.
export function oneKorax(x,z,yaw,at=globalThis){
  const g=new THREE.Group();let own=null,other=null;
  const leave=()=>{const herd=at.__FOLK?.herds?.herd,i=other&&herd?herd.indexOf(other):-1;if(i>=0)herd.splice(i,1);other=null};
  g.check=()=>{
    const horse=at.__GAME?.hero?.horse;
    if(!own&&horse?.expect?.(x,z,yaw,'Korax'))own=horse;
    if(own||horse?.out)leave();
    else if(!other)other=at.__FOLK?.herds?.add?.('horse_standing',x,z,yaw,4.2,{coat:[.045,.024,.015,.92,.8]})??null;
  };
  g.gone=()=>{leave();own?.unexpect(x,z)};g.check();return g;
}
function koraxLed(){
  return oneKorax(...spots.koraxLed);
}
// Olive prunings for the kiln, stacked between two stakes.
function woodpile(){
  return mesh(kit(({timber})=>{
    for(let r=0;r<5;r++)for(let i=0;i<9-r%2;i++){const a=(r*7+i*5)%11/11,b=(r*3+i*8)%13/13;timber.push().translate((a-.5)*.12,.055+r*.092,(i-4+(r%2)*.5)*.108).rotateZ(Math.PI/2+(b-.5)*.07).rotateX((a-.5)*.09);post(timber,0,0,0,.034+.018*b,.030+.016*a,.82+.22*a,8);timber.pop()}
    for(const x of [-.3,.3])for(const z of [-.56,.56])post(timber,x,.34,z,.024,.02,.70,7);
  }));
}
// Korax: the hero's own horse stands here until he is mounted. Without him,
// one more of the city's living horses, black.
function korax(){
  return oneKorax(spots.korax[0],spots.korax[1],2.6);
}
// The city's own court herm, at the edge of the sand.
function herm(engine){
  const type=stoneHerms.court,g=new THREE.Group();let marble=null;
  engine.worldRoot.traverse(o=>{if(o.name==='Street:herm-shafts')marble=o.material});if(!marble)return null;
  const add=(geometry,material)=>{const m=new THREE.Mesh(geometry,material);m.receiveShadow=true;m.castShadow=m.userData.castShadow=true;g.add(m);return m};
  add(hermShaft(type),marble).position.y=-.10;
  loadDoorwayHerm().then(s=>{const m=add(s.geometry,s.material);m.position.y=type.seat-.10;m.scale.setScalar(type.faceScale)}).catch(()=>{});
  return g;
}
// A water jar on the step or by the door, and vine cuttings piled on a stump.
const jar=()=>{const m=new THREE.Mesh(load('head','hydria'),goodsMaterial());m.position.y=-.05;m.castShadow=m.receiveShadow=true;return new THREE.Group().add(m)};
// The stump under it: cut twice, dead to look at. The city's own olive bark.
function stump(){const m=new THREE.Mesh(cutStump(false),oliveLooks().bark);m.scale.set(.72,.62,.72);m.castShadow=m.receiveShadow=true;return new THREE.Group().add(m)}
// Dry thorn, the same bushes as in the fold's fence, with room for two horns.
function thorns(){
  const g=new THREE.Group();[[0,0,.95,.2],[.62,.28,.72,2.1],[-.58,.34,.78,4.0],[.12,.62,.85,1.2]].forEach(([x,z,s,yaw],i)=>{
    const m=climberMaterial('myrtle');m.color.setRGB(.98,.66,.42);const o=new THREE.Mesh(climberShape('myrtle','cushion',i%3).near,m);o.position.set(x,-.03,z);o.rotation.y=yaw;o.scale.set(s,s*1.25,s*.9);o.castShadow=o.receiveShadow=true;g.add(o)});
  return g;
}
function brush(){
  const g=new THREE.Group();g.layers3=[0,1,2].map(n=>{const o=mesh(kit(({timber})=>{for(let i=0;i<26-n*3;i++){const a=(i*7+n*5)%13/13,b=(i*11+n*3)%17/17,c=(i*5+n)%7/7;timber.push().translate((a-.5)*.62,.46-n*.13+(b-.5)*.13,(c-.5)*.62).rotateY(a*6.3).rotateZ(Math.PI/2+(b-.5)*.5);post(timber,0,0,0,.009+.006*c,.005,.85+.4*b,5);timber.pop()}}));g.add(o);return o});
  return g;
}
const at=(q,...ids)=>S=>{const i=S.state.step[q];return i!==undefined&&ids.includes(S.quests.byId.get(q).steps[i].id)};
const sites=[
  {id:'jar',act:2,at:side.jar,yaw:.7,when:S=>!S.quests.done('jar')&&(S.state.step.jar===undefined||at('jar','lift')(S)),make:jar},
  {id:'jar-home',act:2,at:side.set,yaw:.7,when:S=>S.quests.done('jar')||at('jar','thanks')(S),make:jar},
  {id:'stump',act:2,at:side.stump,yaw:1.1,make:stump},
  {id:'thorns',act:2,at:[side.goat[0]+Math.sin(.9)*.95,side.goat[1]+Math.cos(.9)*.95],yaw:.9,make:thorns},
  {id:'brush',act:2,at:side.stump,yaw:.3,when:S=>!S.quests.done('stump')&&!at('stump','word','tell')(S),make:brush},
  {id:'ribbons',act:2,at:[spots.philinna[0]+Math.cos(2.09)*1.45,spots.philinna[1]-Math.sin(2.09)*1.45],yaw:2.09,make:ribbons},
  {id:'chairs',act:2,at:spots.chairs,yaw:-1.2,quest:['horse','chairs'],make:chairs},
  {id:'herm',act:2,at:spots.herm,yaw:0,make:herm},
  {id:'block',act:4,until:4,at:spots.benches.tholos.at,yaw:spots.benches.tholos.at[2],make:block},
  {id:'stand',act:4,until:4,at:spots.lampstand,yaw:.4,make:stand},
  {id:'woodpile',act:2,until:3,at:spots.woodpile,yaw:.35,make:woodpile},
  {id:'altar',act:5,until:5,at:spots.altar,yaw:Math.PI/2,make:altar},
  {id:'chests',act:6,at:spots.chests,yaw:spots.chests[2],make:chests},
  {id:'slab',act:6,at:spots.slab,yaw:spots.slab[2],make:stele},
  {id:'korax-led',act:6,at:spots.koraxLed,yaw:0,only:{theodoros:['both','well','horse']},make:koraxLed},
  {id:'horse',act:2,until:5,at:spots.korax,yaw:2.6,make:korax},
];
export class Props{
  constructor(story){this.story=story;this.up=new Map()}
  update(){
    const S=this.story,p=S.xp.walker.worldPos;
    for(const s of sites){
      const d=Math.hypot(s.at[0]-p.x,s.at[1]-p.z),q=s.quest,on=(!s.when||s.when(S))&&S.state.act>=s.act&&S.state.act<=(s.until??9)&&holds(S.state.flags,s.only)&&d<140&&(!q||S.quests.done(q[0])||(S.state.step[q[0]]??-1)>=S.quests.byId.get(q[0]).steps.findIndex(x=>x.id===q[1]));
      if(on)this.up.get(s.id)?.check?.();
      if(on&&!this.up.has(s.id)){
        let g=null;try{g=s.make(S.xp.engine)}catch(e){console.warn('[story] '+s.id,e)}
        this.up.set(s.id,g);if(!g)continue;
        g.name='story:'+s.id;g.position.set(s.at[0],S.cast.ground(s.at[0],s.at[1]),s.at[1]);g.rotation.y=s.yaw;S.xp.engine.addWorld(g);g.lit?.(S);
        if(s.id==='slab'){const n=S.state.notes;if(n.includes('bier/name'))g.carve(true);g.bone.visible=n.includes('bier/ledge')}
      }else if(!on&&this.up.has(s.id)&&d>(q||s.when&&!s.when(S)?0:170)){const g=this.up.get(s.id);g?.gone?.();g?.removeFromParent();S.lamps?.delete(s.id);this.up.delete(s.id)}
    }
    if(this.up.get('herm')&&!this.bow&&S.quests.done('ribbons')){this.bow=victorRibbon();this.up.get('herm').add(this.bow)}
  }
  carve(){this.up.get('slab')?.carve?.(this.story.state.flags.simias==='name')}
  tie(){if(this.up.get('herm')&&!this.bow){this.bow=victorRibbon();this.up.get('herm').add(this.bow)}}
  clear(){this.story.lamps?.clear();for(const g of this.up.values()){g?.gone?.();g?.removeFromParent()}this.up.clear();this.bow=null}
}
