// The stoa in use, in local metres above its floor.
//
// Thompson read the rooms with their off-centre doors as dining rooms of seven
// couches, and proposed that boards of magistrates dined and worked here
// (Hesperia 37, 1968, pp. 43-56). Two more rooms are fitted out like Room V.
// An inscription of the measure-inspectors (metronomoi) of 222/1 BCE was found
// in the building; that their predecessors sat here in 406 is a guess from it.
// Money-changers' tables in the Agora: Plato, Apology 17c. New bronze coins ran
// beside the old silver at this very time (Ar. Frogs 720-726, of 405).
// Lead weights and stamped clay measures: M. Lang and M. Crosby, Weights,
// Measures and Tokens, Agora X (1964), cited from memory.
// Which room, which table and everything on it is conjectural.
import {BoxGeometry,Group,Mesh} from 'three';
import {MeshBuilder} from './geom.js';
import {bowl,couchFrame,diningTable} from './greek-dining.js';
import {lamp,lampstand} from '../sculpt/wares.js';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {paintOf} from '../materials/wool.js';
import {owlSeal} from '../world/owl-mark.js';
import {nearOnly,shade} from './south-forecourts.js';
import {noticeUV,publicNotices} from '../city/civic-notices.js';
import {RNG} from '../core/rng.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],clay=[.46,.20,.093],slip=[.024,.021,.019],lime=[.62,.58,.50],bronze=[.36,.215,.07],
  silver=[.50,.49,.46],lead=[.16,.165,.17],rush=[.24,.20,.085],hide=[.20,.10,.045],grain=[.46,.34,.15],
  dyes=[[.42,.075,.06],[.07,.13,.24],[.47,.29,.075],[.56,.50,.38],[.20,.03,.055]];
export const messRooms=[4,12];
// Where the seven couches of Room V stand, for any other room.
export function messPlan(p){
  return messRooms.map((number,n)=>{
    const r=p.rooms.find(q=>q.number===number),couches=[],south=r.south,north=r.north;
    const at=(x,z,angle)=>couches.push({x,z,angle,width:1.84,depth:.79});
    for(const s of [1.01,2.92]){at(r.east+.47,north-s,Math.PI/2);at(r.west-.47,south+s,-Math.PI/2);at(r.east+s,south+.47,0)}
    at(r.west-.97,north-.47,Math.PI);
    const tables=[[r.x-1.01,south+1.31,0,true],[r.x+.72,south+1.31,0,false],[r.west-1.30,north-1.94,-Math.PI/2,n===0],[r.east+1.30,north-1.39,Math.PI/2,false],[r.east+1.32,south+2.06,Math.PI/2,true]]
      .map(([x,z,angle,jug])=>({x,z,angle,jug,width:.71,depth:.42,height:.48}));
    // Between the couches in the far corner, clear of the way in.
    return {number,room:r,couches,tables,lamp:{x:r.west-.98,z:south+1.18}};
  });
}
// Tables between the inner columns, so that both aisles stay open. Each man
// sits with his back to the rooms and faces those who come up from the square.
export const deskBays=[[3,'bank'],[7,'measures'],[14,'bank'],[17,'clerk']];
export const deskPlan=p=>deskBays.map(([i,kind])=>({kind,x:(p.inner.xs[i]+p.inner.xs[i+1])/2,z:p.inner.z,w:1.72,d:.66,h:.76}));
export const noticeSpots=p=>[1,6,9,11,14].map((n,i)=>{const r=p.rooms.find(q=>q.number===n);return {x:r.door+1.42,y:1.62,z:r.north+.41+.018,leaf:i*2}});
export const lifeSolids=p=>[
  ...messPlan(p).flatMap(m=>[...m.couches.map(c=>({...c,h:.65,tag:'mess-couch'})),...m.tables.map(t=>({...t,h:t.height,tag:'mess-table'})),{...m.lamp,width:.26,depth:.26,angle:0,h:1.3,tag:'lamp'}]),
  ...deskPlan(p).map(d=>({x:d.x,z:d.z,width:d.w,depth:d.d,angle:0,h:d.h,tag:'desk'})),
  ...deskPlan(p).filter(d=>d.kind==='measures').map(d=>({x:d.x+1.22,z:d.z-.05,width:.5,depth:.5,angle:0,h:.55,tag:'desk'})),
];

function mess(m){
  const k=kit('mess '+m.number),rng=new RNG('mess/'+m.number),mb=Object.fromEntries(['boards','linen','blue','red','clay','slip'].map(n=>[n,new MeshBuilder()]));
  m.couches.forEach((c,i)=>couchFrame(mb,c,i+m.number,0,c.width,c.depth));
  for(const t of m.tables){
    diningTable(mb,t,t.jug,0);
    // Bread on a second place, olives, crumbs.
    const c=Math.cos(t.angle),s=Math.sin(t.angle),on=(u,v)=>[t.x+u*c+v*s,t.z-u*s+v*c];
    const [x,z]=on(.10,.12);k.as('earth',()=>k.ball(.062,[.42,.25,.10],[x,t.height+.026,z],[1.15,.55,1],[0,t.x,0],2));
    if(!t.jug){const [a,b]=on(.22,-.06);bowl(mb,a,t.height,b,.72)}
    for(let i=0;i<9;i++){const [a,b]=on(-.28+.07*Math.cos(i*2.4)*Math.sqrt(i/9),-.13+.07*Math.sin(i*2.4)*Math.sqrt(i/9));k.ball(.009,[.075,.085,.028],[a,t.height+.007,b],[1.3,1,1],[],1)}
  }
  k.as('wood',()=>k.add(mb.boards.geometry(),wood));
  k.as('cloth',()=>{k.add(mb.linen.geometry(),dyes[3]);k.add(mb.blue.geometry(),dyes[1]);k.add(mb.red.geometry(),dyes[0])});
  k.as('clay',()=>k.add(mb.clay.geometry(),clay));k.as('paint',()=>k.add(mb.slip.geometry(),slip));
  // A bronze stand with a two-nozzled clay lamp. Its three feet are paws.
  {const {x,z}=m.lamp;
    k.as('bronze',()=>k.add(lampstand(1.21),bronze,[x,0,z]));k.as('paint',()=>k.add(lamp(.050,{nozzles:2,handle:false}),slip,[x,1.203,z],[0,.5,0]));}
  // Wreaths and a pair of sandals tell that somebody dines tonight.
  for(let i=0;i<2;i++){const x=m.room.x-.5+i*.62,z=m.room.south+.03;k.as('leaf',()=>{for(let j=0;j<26;j++){const a=j*.2417;k.ball(.030,[.095,.16,.055],[x+.15*Math.cos(a),1.72+.15*Math.sin(a),z+.012*(j%3)],[1.3,.5,.4],[0,0,a+(j%2?.5:-.5)],1)}})}
  return k.done();
}

// Coins lie in stacks and in a spill before the changer.
function coins(k,rng,x,y,z,n,metal,r=.0125){
  for(let s=0;s<n;s++){
    const a=x+(s%4)*.034+rng.range(-.004,.004),b=z+Math.floor(s/4)*.034,h=3+Math.floor(rng.random()*7);
    for(let i=0;i<h;i++)k.turn([[0,0],[r,0],[r*1.02,.0016],[r,.0035],[0,.0035]],metal,[a+rng.range(-.0015,.0015),y+i*.0037,b+rng.range(-.0015,.0015)],[],10);
  }
  for(let i=0;i<13;i++)k.turn([[0,0],[r,0],[r,.0034],[0,.0034]],metal,[x-.10+.075*Math.cos(i*2.4)*Math.sqrt(i/13),y+.0006*i,z+.03+.08*Math.sin(i*2.4)*Math.sqrt(i/13)],[],10);
}
function balance(k,x,y,z){
  k.as('bronze',()=>{k.turn([[0,0],[.07,0],[.07,.012],[.014,.024],[0,.03]],bronze,[x,y,z],[],20);k.rod([x,y+.02,z],[x,y+.36,z],.0065,bronze,8);k.rod([x-.20,y+.352,z],[x+.20,y+.368,z],.0048,bronze,7);
    for(const [s,h] of [[-1,.352],[1,.368]]){const q=x+s*.196,base=y+h-.235;for(let i=0;i<3;i++){const a=i*2.094;k.rod([q,y+h,z],[q+.055*Math.cos(a),base+.012,z+.055*Math.sin(a)],.0011,bronze,4)}
      k.turn([[0,0],[.035,.002],[.057,.013],[.054,.014],[.033,.005],[0,.003]],bronze,[q,base,z],[],22)}});
}
const weight=(k,x,y,z,s)=>k.as('bronze',()=>{k.box(s,s*.22,s,lead,[x,y+s*.11,z],[0,x*9,0]);k.box(s*.5,s*.05,s*.12,lead,[x,y+s*.24,z],[0,x*9,0]);k.box(s*.12,s*.05,s*.5,lead,[x,y+s*.24,z],[0,x*9,0])});
// A clay dry measure: a cylinder with raised bands and a painted band of letters.
function measure(k,x,y,z,r,h,full){
  k.turn([[0,0],[r,0],[r*1.03,.006],[r*1.03,h*.08],[r,h*.10],[r,h*.44],[r*1.03,h*.46],[r*1.03,h*.52],[r,h*.54],[r,h*.90],[r*1.04,h*.92],[r*1.04,h],[r*.92,h],[r*.92,h*.86],[0,h*.85]],clay,[x,y,z],[],30);
  k.turn([[r*1.004,h*.66],[r*1.004,h*.80]],slip,[x,y,z],[],30);
  // Stamped by the city, on both sides.
  for(const a of [0,Math.PI])owlSeal(k,[x+Math.sin(a)*r*1.004,y+h*.30,z+Math.cos(a)*r*1.004],h*.105,a,clay,slip);
  if(full)k.as('earth',()=>k.turn([[0,h*1.05],[r*.5,h*1.02],[r*.92,h*.95]],grain,[x,y,z],[],24));
}
function desks(p){
  const k=kit('stoa desks'),rng=new RNG('stoa/desks');
  for(const [n,{kind,x,z,w,d,h}] of deskPlan(p).entries()){
    // Three boards on two trestles, a cross-bar to each.
    for(let i=0;i<3;i++)k.box(w,.036,d/3-.005,shade(pale,rng.range(.85,1.1)),[x,h-.018,z+(i-1)*d/3],[0,0,0]);
    for(const s of [-1,1]){const a=x+s*(w/2-.22);k.box(.07,.06,d-.05,wood,[a,h-.066,z]);
      for(const t of [-1,1])k.rod([a+s*.05,0,z+t*(d/2-.02)],[a,h-.08,z+t*(d/2-.15)],.024,wood,8,.021);k.rod([a+s*.035,.25,z-d/2+.06],[a+s*.035,.25,z+d/2-.06],.016,wood,7)}
    const y=h+.001;
    if(kind==='bank'){
      balance(k,x-.05,y,z-.06);
      coins(k,rng,x+.28,y,z-.02,9,silver);coins(k,rng,x-.52,y,z+.02,7,[.40,.20,.085],.0115);
      for(let i=0;i<4;i++)weight(k,x-.30+.062*i,y,z-.23,.055-.009*i);
      // Strongbox, purse and tablet.
      k.box(.34,.17,.22,wood,[x+.62,y+.085,z-.17]);k.box(.36,.02,.24,wood,[x+.62,y+.18,z-.17]);k.as('bronze',()=>{for(const s of [-1,1])k.box(.018,.19,.245,bronze,[x+.62+s*.11,y+.098,z-.17])});
      k.ball(.052,hide,[x-.70,y+.042,z-.16],[1.1,.85,1],[],2);k.rod([x-.70,y+.075,z-.16],[x-.69,y+.115,z-.155],.014,hide,8,.024);
    }else if(kind==='measures'){
      measure(k,x-.62,y,z-.04,.105,.17,true);measure(k,x-.36,y,z-.10,.080,.125,false);measure(k,x-.17,y,z+.02,.052,.085,false);
      for(let i=0;i<5;i++)weight(k,x+.10+.105*i,y,z-.12+.02*(i%2),.095-.012*i);
      balance(k,x+.40,y,z+.12);
      // The board of the office stands at the end of the table: board, frame, foot.
      for(const e of [-1,1])k.box(.026,.62,.030,wood,[x+.74+e*.172,y+.35,z+.02]);for(const e of [0,1])k.box(.37,.028,.030,wood,[x+.74,y+.045+e*.605,z+.02]);
      k.box(.40,.035,.15,wood,[x+.74,y+.018,z+.02]);
      // The great measure stands on the floor beside the table, with a strickle.
      measure(k,x+1.22,0,z-.05,.23,.36,true);k.rod([x+1.0,.385,z-.12],[x+1.46,.385,z+.06],.013,pale,8);
      k.basket(.22,.24,rush,[x-1.2,0,z-.1],{fill:grain,lump:.02});
    }else{
      // Tablets of wax, a roll, ink and a reed: the board's accounts.
      for(const [a,b,t] of [[-.42,.02,.1],[.02,-.02,-.16]])for(const s of [-1,1]){const c=Math.cos(t),e=Math.sin(t);k.box(.15,.012,.21,wood,[x+a+s*.079*c,y+.007,z+b-s*.079*e],[0,t,s*.05]);k.as('paint',()=>k.box(.125,.004,.18,[.055,.02,.015],[x+a+s*.079*c,y+.0135,z+b-s*.079*e],[0,t,s*.05]))}
      k.as('cloth',()=>{k.rod([x+.30,y+.024,z-.16],[x+.58,y+.024,z-.11],.022,lime,14);k.box(.20,.003,.20,lime,[x+.45,y+.003,z-.03],[0,-.18,0])});
      k.turn([[0,0],[.032,0],[.036,.02],[.030,.045],[.016,.05],[.014,.03],[0,.03]],slip,[x+.70,y,z-.02],[],18);k.rod([x+.62,y+.006,z+.10],[x+.77,y+.006,z+.05],.0035,pale,6);
    }
  }
  return k.done();
}

function near(geometry,name,reach,x,z){
  const mesh=new Mesh(geometry.translate(-x,0,-z),kitMaterial());mesh.name='South Stoa I:'+name;mesh.receiveShadow=true;
  Object.assign(mesh.userData,{noMerge:true,walkable:false,castShadow:false});
  return nearOnly(mesh,reach,x,z);
}
export function stoaLife(p){
  const g=new Group();g.name='South Stoa I · in use';g.position.y=p.floor;
  for(const m of messPlan(p))g.add(near(mess(m),'mess-'+m.number,46,m.room.x,(m.room.north+m.room.south)/2));
  g.add(near(desks(p),'desks',95,0,p.inner.z));
  // Athena's owl on both faces of the measurers' board.
  for(const {x,z,h} of deskPlan(p).filter(d=>d.kind==='measures')){
    const b=new BoxGeometry(.33,.575,.012),uv=b.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(162+930*uv.getX(i))/2500,1-(187+1580*(1-uv.getY(i)))/3000);
    const m=new Mesh(b,paintOf('owl-hangings.webp'));m.name='South Stoa I:owl-board';m.position.set(x+.74,h+.351,z+.02);m.receiveShadow=true;Object.assign(m.userData,{noMerge:true,walkable:false,castShadow:false});g.add(m);
  }
  // Whitened boards of the tribes, hung between the doors.
  const frames=kit('stoa notices'),map=typeof document==='undefined'?null:publicNotices();
  for(const {x,y,z,leaf} of noticeSpots(p)){
    frames.box(.70,.05,.035,wood,[x,y+.44,z]);frames.box(.70,.05,.035,wood,[x,y-.44,z]);for(const s of [-1,1])frames.box(.05,.93,.035,wood,[x+s*.34,y,z]);
    for(const s of [-1,1])frames.cord([[x+s*.24,y+.46,z+.02],[x+s*.12,y+.56,z+.02],[x,y+.64,z+.015]],.005,rush,8,5);frames.rod([x,y+.64,z-.03],[x,y+.65,z+.06],.011,bronze,7);
    if(!map)continue;
    const board=noticeUV(new BoxGeometry(.016,.83,.63),leaf);const m=new Mesh(board,map);m.rotation.y=-Math.PI/2;m.position.set(x,y,z);
    m.name='South Stoa I:notice';m.receiveShadow=true;Object.assign(m.userData,{noMerge:true,walkable:false,castShadow:false});g.add(m);
  }
  g.add(near(frames.done(),'notice-frames',95,0,0));
  return g;
}
