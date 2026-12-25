// People where the city offers them a stage: altars, gates, house courts and
// the harbour. The places are the city's own. Who stands there is conjecture,
// kept to acts that vases and authors show.
import {lostSites,sitePoint} from '../city/lost-sites.js';
import {HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,gateOutward} from '../city/athens_master_plan.js';
import {burialPlots,roadsideMarkers,generatedKerameikosPlots,graveFinder} from '../city/kerameikos-plots.js';
import {atticaGround} from '../world/attica-ground.js';
import {PORT_FEATURES,PORT_STREETS,grid} from '../geo/port-layout.js';
import {portTown} from '../geo/port-town.js';
import {porterPaths} from '../geo/port-quay.js';
import {random} from './folk-wardrobe.js';

const slave={sex:'men',dress:'tunic',bare:true,shod:false},citizen={sex:'men',dress:'himation'};
/** Places given in the frame of an object: u to its right, v before it. */
const framed=(x,z,yaw)=>(u,v,turn,act,who,things=[],more={})=>({x:x+Math.cos(yaw)*u+Math.sin(yaw)*v,z:z-Math.sin(yaw)*u+Math.cos(yaw)*v,yaw:yaw+turn,act,who,things,...more});

/** A small offering: one pours, a girl or boy holds the basket, others pray
 * (Louvre G 496; Boston 95.25). Sanctuary servants sweep, as Ion does (Eur. Ion 112-124). */
function altarPost(x,z,yaw,n,reach=1.25){
  const at=framed(x,z,yaw),h=random(n*7.7+3);
  const people=[at(-.2,reach,Math.PI,'libate',{...citizen,age:h(1)<.4?'elder':'adult',rich:true},['phiale'])];
  people.push(h(2)<.5?at(.85,reach+.25,Math.PI+.5,'idle',{sex:'women',wears:['veil']},['hand-basket']):at(.85,reach+.25,Math.PI+.5,'idle',{sex:'men',age:'youth',dress:'tunic'},['hand-jug']));
  people.push(at(-1.0,reach+1.1,Math.PI-.2,'pray',{...citizen}));
  if(h(3)<.6)people.push(at(.35,reach+1.5,Math.PI,'idle',{sex:'women',wears:h(4)<.7?['veil']:[]}));
  return {x,z,when:'rest',talk:false,people};
}
export function sanctuaryPosts(placed){
  const posts=[];let n=0;
  for(const s of placed)for(const [name,u,v,turn=0] of s.things??[]){
    n++;const h=random(n*3.1);
    if(/^(altar|smallAltar|marbleAltar|greenAltar|aiakosAltar)/.test(name)&&h(1)<.75){const [x,z]=sitePoint(s,u,v);posts.push(altarPost(x,z,s.yaw+turn,n,name==='smallAltar'?.95:1.25))}
    else if(name==='offeringTable'&&h(1)<.5){const [x,z]=sitePoint(s,u,v),at=framed(x,z,s.yaw+turn);posts.push({x,z,when:'work',people:[at(.2,1.5,h(2)*6.28,'sweep',{...slave,age:h(3)<.5?'youth':'adult'},['broom'],{front:.75})]})}
    else if(name==='bench'){const [x,z]=sitePoint(s,u,v),at=framed(x,z,s.yaw+turn);posts.push({x,z,when:'rest',talk:true,people:[at(-.35,1.0,.4,'idle',citizen),at(.4,1.05,-.6,'idle',h(4)<.4?{sex:'women',wears:['veil']}:{sex:'men'})]})}
  }
  return posts;
}

/** Women bring oil and ribbons and tear at their hair, men raise the right hand
 * (white-ground lekythoi; Shapiro, AJA 95, 1991, 629-656). */
export function tombPosts(){
  const posts=[],tombs=[...burialPlots.map(p=>[p.cx,p.cz,p.ry,p.d/2+1.1]),...roadsideMarkers.map(([x,z,a])=>[x,z,a,1.3]),...generatedKerameikosPlots().filter((p,i)=>i%6===0).map(p=>[p.x,p.z,p.rotY,2.2*p.sz+.8])];
  // Where the next tomb stands close they step back from it or to one side.
  const grave=graveFinder(atticaGround),shifts=[[0,0],[0,.35],[.45,.2],[-.45,.2],[0,.8],[.9,.5],[-.9,.5],[0,1.3],[1.5,.3],[-1.5,.3],[0,1.9]];
  for(const [n,[x,z,yaw,v]] of tombs.entries()){
    const place=framed(x,z,yaw),at=(u,w,...more)=>{const spots=shifts.map(([a,b])=>place(u+a,w+b,...more));return spots.find(m=>!grave(m.x,m.z,.4))},h=random(n*6.7+1),veiled={sex:'women',wears:['veil']},list=[];
    // Hand to the face, as on the white oil flasks. Both hands at the head ('mourn') waits until a gown has been
    // simulated for two raised arms: its blouse is carried up with them and stands out like two shells.
    list.push(h(1)<.45?at(-.2,v,Math.PI,'chin',{sex:'women',cap:false}):at(-.2,v,Math.PI,'idle',veiled,['hand-oilFlask']));
    if(h(2)<.6)list.push(at(.75,v+.2,Math.PI+.2,h(3)<.4?'chin':'idle',veiled,h(3)<.4?[]:['hand-basket']));
    if(h(4)<.45)list.push(at(-1.15,v+.35,Math.PI-.25,h(5)<.5?'lean':'pray',{...citizen,age:'elder'},h(5)<.5?['staff']:[]));
    const people=list.filter(Boolean),m=people[0];if(m)posts.push({x:m.x,z:m.z,when:'rest',talk:false,people});
  }
  return posts;
}

/** Guards watched the gates in the war's last years (Thuc. 8.69; Xen. Hell. 1.1.33).
 * A market due was taken on goods brought in; the clerk's stool is a guess. */
export function gatePosts(guard){
  const posts=[],shields=['shieldA','shieldB','shieldC'];
  for(const [n,g] of HISTORIC_GATES.entries()){
    const [x,z]=THEMISTOCLEAN_WALL_RING[g.idx],[a,b]=gateOutward(g.id),yaw=Math.atan2(a,b),at=framed(x,z,yaw),w=g.width/2,h=random(n*9.1+2),d=g.major?8.5:6.5;
    const one=(when,m)=>posts.push({x:m.x,z:m.z,when,people:[m]});
    for(const s of g.major?[-1,1]:[1])for(const v of g.major?[d,-d]:[-d])
      one('watch',at(s*(w-.15),v,v>0?0:Math.PI,'guard',guard.who,['spear',shields[(n+(s>0?1:0))%3]]));
    const toll=at(-(w+1.1),-d-3.2,Math.PI/2,'sit',{...citizen,age:'elder'},['stool'],{sit:true,room:.4});
    posts.push({x:toll.x,z:toll.z,when:'work',people:[toll]});
    const o=at(-(w+.1),-d-2.6,-Math.PI/2+.3,'restLoad',{...slave,bare:h(1)<.5},['sack']);one('rest',o);
    // Hawkers, mostly women (Ar. Wasps 497, Lys. 456-8).
    for(let i=0;i<(g.major?5:2);i++){
      const s=i%2?1:-1,v=(i<2?-1:1)*(d+5+3.2*i),m=at(s*(w+1.0+.5*h(9+i)),v,-s*Math.PI/2+.5*(h(20+i)-.5),i%3===2?'balance':'idle',i%3===1?{sex:'men',dress:'tunic',wears:['pilos']}:{sex:'women'},
        i%3===2?['head-figs']:i%3===1?['hand-skin']:['hand-basket']);
      posts.push({x:m.x,z:m.z,when:'street',talk:true,people:[m,...(h(30+i)<.55?[{...m,x:m.x+Math.sin(m.yaw)*.95,z:m.z+Math.cos(m.yaw)*.95,yaw:m.yaw+Math.PI,act:'idle',who:{sex:h(40+i)<.4?'women':'men'},things:[]}]:[])]});
    }
  }
  return posts;
}

const tasks={weave:['spin',{sex:'women'},['spindle','distaff']],food:['idle',{sex:'women'},['hand-basket']],bake:['idle',{sex:'women'},['hand-jug']],
  study:['squat',{sex:'men',age:'child',dress:'tunic'},[]],worship:['pray',{sex:'men',dress:'himation',age:'elder'},[]],play:['squat',{sex:'men',age:'child',dress:'tunic'},['bones']]};
/** Whoever left the loom, dough or toys in a court is there beside them. */
export function courtPosts(root){
  const posts=[],found=[];
  root.traverse(o=>{const k=/household-life-(\w+)$/.exec(o.name??'')?.[1];if(k&&tasks[k]&&o.isInstancedMesh)found.push([k,o])});
  for(const [k,o] of found){
    const e=o.instanceMatrix.array,[act,who,things]=tasks[k];
    for(let i=0;i<e.length/16;i++){
      const x=e[16*i+12],y=e[16*i+13],z=e[16*i+14];if(!x&&!z)continue;
      // The collision world has each house as one block, so ask the plan instead:
      // every object stands in the middle of a clear square (household-life.js pads).
      const h=random(x*1.7+z),turn=Math.atan2(e[16*i+8],e[16*i+10]);
      const corner=(n,act,who,things)=>{const a=turn+Math.PI*(.25+.5*n);return {x:x+Math.sin(a)*.92,z:z+Math.cos(a)*.92,y,yaw:a+Math.PI,act,who,things,trusted:true,court:true}};
      const n=Math.floor(h(4)*4),people=[corner(n,act,who,things)];
      if(k==='play'||h(1)<.55)people.push(corner(n+1,k==='play'&&h(2)<.6?'squat':'idle',k==='play'?{sex:'men',age:'child',dress:'tunic'}:h(2)<.6?{sex:'women'}:{sex:'men',age:h(3)<.5?'child':'elder'},[]));
      posts.push({x,z,when:'rest',talk:true,people});
    }
  }
  return posts;
}

/** The Scythian archers, public slaves with bow and whip, kept order at the
 * assembly and in the Agora (Andocides 3.5; Aristophanes, Ach. 54, Eccl. 143).
 * Their exact places are conjectural. */
export function archerPosts(){
  const who={sex:'men',age:'adult',dress:'tunic',cloth:0x7d5a30,border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true};
  return [[-640,-34],[-598,-52],[-378,-452],[-338,-404]].map(([x,z],i)=>{
    const a=i*2.3,X=Math.sin(a),Z=Math.cos(a);
    return {x,z,when:'work',talk:true,people:[{x:x-X*.6,z:z-Z*.6,yaw:a+.35,act:'idle',who,things:[]},{x:x+X*.6,z:z+Z*.6,yaw:a+Math.PI-.3,act:'idle',who:{...who,cloth:0x6e3a26},things:[]}]};
  });
}

/** Streets, wharves and wharf work of Piraeus. */
export function portStreets(){
  const lines=portTown().streets.map((s,i)=>({id:'port-'+i,pts:[grid(...s.from),grid(...s.to)],width:Math.min(8,s.width),weight:s.width>6?.8:.45}));
  for(const s of PORT_STREETS)lines.push({id:'port-way-'+s.id,pts:s.pts,width:Math.min(8,s.width),weight:1});
  for(const f of PORT_FEATURES)if(f.kind==='quay')for(const [i,v] of [-6.2,-13.2].entries()){
    const at=framed(...f.shore,f.yaw),e=f.span/2-2,p=[-e,-e/3,e/3,e].map(u=>{const m=at(u,v);return [m.x,m.z]});
    lines.push({id:`open-quay-${f.id}-${i}`,open:true,quay:true,pts:p,width:4.2,weight:2.4});
  }
  return lines;
}
export function harbourPosts(){
  const posts=[];
  for(const f of PORT_FEATURES)if(f.kind==='quay')for(let j=0;j<f.count;j++){
    const u=6*j-f.span/2+3.4,h=random(j*5.3+f.shore[0]),at=framed(...f.shore,f.yaw),k=h(1);
    const m=(...a)=>at(...a);
    if(k<.30){const o=m(u,-3.4,0,'idle',{});posts.push({x:o.x,z:o.z,when:'work',talk:true,people:[m(u,-3.4,0,'restLoad',{...slave,dark:h(2)<.25},[h(3)<.5?'sack':'amphora']),m(u+.3,-2.4,Math.PI,'idle',{sex:'men',dress:'himation'})]})}
    else if(k<.52){const o=m(u,-8.4,0,'idle',{});posts.push({x:o.x,z:o.z,when:'rest',talk:true,people:[0,1,2].map(i=>{const a=h(5)*6+i*2.09;return {x:o.x+.62*Math.sin(a),z:o.z+.62*Math.cos(a),yaw:a+Math.PI,act:'squat',who:{sex:'men',age:i?'adult':'youth',dress:'tunic',bare:h(6+i)<.7,wears:h(9+i)<.4?['pilos']:[]},things:i?[]:['bones']}})})}
    else if(k<.66){const o=m(u,-15.4,Math.PI,'idle',{});posts.push({x:o.x,z:o.z,when:'work',talk:false,people:[m(u,-15.4,Math.PI,'sweep',slave,['broom'],{front:.75})]})}
  }
  return posts;
}
/** Porters of the Emporion, between the ships' side and the goods on the front. What they carry is conjecture. */
export function porterPosts(){
  return porterPaths().map((pts,i)=>{
    const h=random(i*6.1+2),load=i%2?'sack':'amphora',[a,b]=[pts[0],pts.at(-1)],mid=pts.slice(1,-1),[c,d]=pts[pts.length-2];
    // On the jetty he faces the ship, whose deck lies towards the front's -u; at the goods he faces along his way.
    const out=Math.atan2(pts[1][0]-a[0],pts[1][1]-a[1]),stop=(p,yaw,freight,wait,via)=>({x:p[0],z:p[1],yaw,act:'hip',trade:'porter',freight:freight&&load,wait,via});
    const round=[stop(a,out+Math.PI/2,true,[3,7],mid),stop(b,Math.atan2(b[0]-c,b[1]-d),false,[3,6],[...mid].reverse())];
    return {x:mid.at(-1)[0],z:mid.at(-1)[1],when:'work',talk:false,people:[{...round[0],round,pace:.9,trusted:true,things:[],
      who:{sex:'men',dress:'tunic',bare:h(1)<.75,age:h(2)<.25?'youth':'adult',dark:h(3)<.14,wears:h(4)<.25?['pilos']:[],shod:false}}]};
  });
}
/** Every sanctuary the city has placed, with its position. */
export const placedSites=sites=>[...sites.filter(s=>s.things),...lostSites.filter(s=>s.at).map(s=>({...s,x:s.at[0],z:s.at[1],yaw:s.at[2]}))].filter((s,i,l)=>Number.isFinite(s.x)&&l.findIndex(o=>o.id===s.id)===i);
export {altarPost};
