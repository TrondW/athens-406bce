// Puts the townspeople into the city: which streets they walk, where they
// stand, and who the named residents are.
import {emit} from '../game/bus.js';
import {beachBeasts,beachPosts} from './beach-folk.js';
import {housePosts} from './house-folk.js';
import {hallPosts} from './hall-folk.js';
import {workshopPosts} from '../streaming/workshop-people.js';
import {HERO_ENTERABLE_BUILDINGS} from '../streaming/hero-buildings.js';
import {createTownLife,streetNet} from './folk-life.js';
import {fallingGrain} from './falling-grain.js';
import {loadTownsfolk} from './folk.js';
import {random} from './folk-wardrobe.js';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {fromBank} from '../geo/attic-waters.js';
import {cityPlan} from '../city/city-plan.js';
import {southPosts} from './south-posts.js';
import {shipPosts} from './ship-posts.js';
import {archerPosts,tombPosts,sanctuaryPosts,gatePosts,courtPosts,harbourPosts,porterPosts,portStreets,placedSites} from './folk-stages.js';
import {kerameikosPosts} from '../city/kerameikos-life.js';
import {graveFinder} from '../city/kerameikos-plots.js';
import {atticaGround} from '../world/attica-ground.js';
import {campPosts} from '../city/camp-dwellings.js';
import {createBeasts} from './beasts.js';
import {openGroundBeasts,openGroundPosts} from '../city/open-ground.js';
import {fieldPosts,fieldBeasts,hillBeasts} from './field-work.js';
import {lyceumPosts,lyceumBeasts} from './lyceum-folk.js';
import {innerBeasts,innerPosts} from './inner-folk.js';
import {yardBeasts,yardPosts} from './yard-folk.js';
import {landPosts,flockBeasts} from './land-folk.js';
import {farmBeasts,farmPosts} from './farm-folk.js';
import {roadsOn} from '../world/farmstead-plan.js';
import {lanternLight,marketDogs,marketKeepers,marketWatch} from './market-folk.js';
import {assemblyCrowd,assemblyPosts,assemblyRope,lateWays,ropeEnds,toHill,onHill} from './assembly.js';
import {squarePeople,rampPeople,squareBeasts,squareCord,stubborn} from './square-life.js';
import {summitPeople} from './summit-folk.js';
import {bustle} from './folk-life.js';
import {outdoors} from './outdoors.js';
import {indoors} from '../city/roofed-rooms.js';
outdoors.under=indoors;
import {createThrong} from './throng.js';
import {portBeasts} from '../world/port-animals.js';
import {isHeld} from './cord.js';
import {Vector3} from 'three';
import {afloat} from '../world/boats-afloat.js';

const women=new Set([3,4,7,8,9,11,12,13]),elders=new Set([0,2,6]);
const guard={who:{sex:'men',age:'adult',dress:'tunic',cloth:0x8f3a2a,border:0xe0cfa4,pattern:1,shod:true,wears:['helmet','corslet']},act:'guard'};
const shields=['shieldA','shieldB','shieldC'];

// Two or three stand in a ring and face each other.
const ring=(x,z,n,r,turn,make)=>Array.from({length:n},(_,i)=>{const a=turn+i/n*Math.PI*2;return {x:x+Math.sin(a)*r,z:z+Math.cos(a)*r,yaw:a+Math.PI,...make(i)}});

/** Old crowd positions, already tested against stalls and monuments, become posts. */
export function standingPosts(agents){
  const still=agents.filter(a=>a.x!==undefined&&!a.pre&&!(a.strideAmp>.3||a.stride>.3)),seen=new Set(),posts=[];
  for(const a of still){
    if(seen.has(a))continue;
    const group=[a];seen.add(a);
    if(a.archIdx!==5)for(let i=0;i<group.length&&group.length<5;i++)for(const b of still)
      if(!seen.has(b)&&b.archIdx!==5&&group.length<5&&Math.hypot(b.x-group[i].x,b.z-group[i].z)<2.0){seen.add(b);group.push(b)}
    const cx=group.reduce((n,b)=>n+b.x,0)/group.length,cz=group.reduce((n,b)=>n+b.z,0)/group.length;
    posts.push({x:cx,z:cz,talk:group.length>1,when:a.archIdx===5?'watch':'rest',people:group.map((b,i)=>{
      const place={x:b.x,z:b.z,y:b.fixedY,yaw:b.yaw??0,trusted:true};
      if(b.archIdx===5)return {...place,...guard,things:['spear',shields[(posts.length+i)%3]]};
      const sex=women.has(b.archIdx)?'women':'men',m={...place,act:'idle',who:{sex,age:elders.has(b.archIdx)?(posts.length%2?'elder':'adult'):undefined}};
      if(b.carriedProp==='basket')m.things=['hand-basket'];
      if(b.carriedProp==='amphora'&&sex==='women'){m.act='balance';m.things=['head-hydria']}
      const h=random(b.x*3.1+b.z)(1);
      // Before the altars and temples some stand with both hands raised.
      if(group.length===1&&sex==='men'&&Math.hypot(b.x+30,b.z+20)<95&&h<.35)m.act='pray';
      if(group.length===1){m.yaw+=(h-.5)*1.3;m.open=true}
      if(b.carriedProp==='staff'&&sex==='men'){m.act='lean';m.things=['staff'];m.who.dress='himation'}
      return m;
    })});
    accompany(posts.at(-1),random(a.x*1.7+a.z*2.3));
  }
  return posts;
}
/**
 * Few people stand alone in a square. Beside most of them comes a friend, a
 * child of the house or a dog. The newcomer is not `trusted`: where there is no
 * room he stays away. Conjectural, like the crowd itself.
 */
function accompany(g,h){
  const m=g.people[0];if(g.people.length>1||g.when==='watch'||!/^(idle|lean)$/.test(m.act)||m.y!==undefined&&m.y!==null)return;
  const s=Math.sin(m.yaw),c=Math.cos(m.yaw),side=h(3)<.5?-1:1,k=h(2);
  if(k<.40){g.talk=true;g.people.push({x:m.x+s*.98+c*.12*side,z:m.z+c*.98-s*.12*side,yaw:m.yaw+Math.PI,act:'idle',room:.3,beside:true,who:{sex:m.who.sex,age:h(4)<.3?'elder':'adult'},things:h(5)<.25?['hand-basket']:[]})}
  else if(k<.60)g.people.push({x:m.x+c*.66*side+s*.12,z:m.z-s*.66*side+c*.12,yaw:m.yaw-.7*side,act:'idle',room:.25,beside:true,who:{sex:'men',age:'child',dress:'tunic'},things:[]});
  else if(k<.72)g.dog=[h(5)<.6?'dog_standing':'dog_resting',m.x+c*.85*side,m.z-s*.85*side,m.yaw+(h(6)-.5)*1.4];
}

const seated=(a,stool)=>({x:a.x,z:a.z,y:a.y,yaw:a.yaw,trusted:true,sit:true,act:'sit',who:{sex:'men',dress:'himation',age:a.archIdx===14?'adult':undefined},things:stool?['stool']:[]});
// The audience of the Dionysia. Whether women sat among it is disputed, so the
// seats here hold men and boys.
const spectator=(a,i)=>{const h=random(i*3.77+1);return {x:a.x,z:a.z,when:'show',show:true,people:[{x:a.x,z:a.z,y:a.y,lift:LIFT,yaw:a.yaw,trusted:true,sit:true,act:'sit',
  who:{sex:'men',dress:h(1)<.72?'himation':'tunic',age:h(2)<.16?'youth':h(2)<.40?'elder':'adult',wears:h(3)<.09?['petasos']:[]}}]}};
// The recorded sitter's seat is higher than a theatre bench.
const LIFT=-.15;
export function seatPosts(seats){
  // On the Pnyx the people sat on the ground itself (Aristophanes, Knights 754
  // and 783 speaks of the rock under them).
  return seats.map((a,i)=>a.isTheatre?spectator(a,i):a.seatGroup==='pnyx'?({x:a.x,z:a.z,when:'rest',talk:false,
    people:[{...seated(a),y:undefined,sit:false,act:'ground'}]}):({x:a.x,z:a.z,when:'rest',talk:false,people:[seated(a,a.seatGroup!=='agora'&&a.seatGroup!=='summit')]}));
}

/** The planned squares: water, shade and gossip. */
function squarePosts(squares){
  const posts=[],lady=(h,i)=>i%3===0?{act:'balance',things:[h(20+i)<.7?'head-hydria':'head-darkHydria'],who:{sex:'women'}}:i%3===1?{act:'idle',things:['hand-jug'],who:{sex:'women'}}:{act:'idle',who:{sex:'women'}};
  for(const [n,s] of squares.entries()){
    if(s.use==='precinct')continue;
    const [x,z]=s.centre,groups=s.use==='well'||s.use==='market'?7:4;
    for(let k=0;k<groups;k++){
      const h=random(n*41.3+k*7.1),a=h(1)*6.283,r=2.4+h(2)*6.5,cx=x+Math.sin(a)*r,cz=z+Math.cos(a)*r,turn=h(3)*6.283,m=h(4);
      const make=s.use==='well'&&k<4?i=>lady(h,i+k):m<.3?()=>({act:'squat',things:[],who:{sex:'men',age:'child',dress:'tunic'}}):i=>({act:'idle',who:{sex:h(9+i)<.35?'women':'men'},things:h(12+i)<.25?['hand-basket']:[]});
      const count=h(5)<.45?2:3;
      const people=ring(cx,cz,count,count===2?.48:.64,turn,i=>({room:.3,...make(i)}));
      posts.push({x:cx,z:cz,talk:true,when:people.every(p=>p.who.sex==='women')?'water':people.some(p=>p.who.sex==='women'||p.who.age==='child')?'daylight':k<3?'street':'rest',people});
    }
    // After dusk it belongs to a few men: two who are still talking, and somebody's boy sent for water.
    if(s.use==='well'||s.use==='market'){
      const h=random(n*29.9+3),a=h(1)*6.283,r=2.8+h(2)*3,cx=x+Math.sin(a)*r,cz=z+Math.cos(a)*r;
      posts.push({x:cx,z:cz,talk:true,when:'evening',people:ring(cx,cz,2,.5,h(3)*6.283,()=>({room:.3,act:'idle',who:{sex:'men',dress:'himation'}}))});
      if(s.use==='well'){const x1=x-Math.sin(a)*2.3,z1=z-Math.cos(a)*2.3;posts.push({x:x1,z:z1,when:'evening',people:[{x:x1,z:z1,yaw:a,room:.3,act:'idle',who:{sex:'men',age:'youth',dress:'tunic'},things:['hand-jug']}]})}
    }
  }
  return posts;
}

// The old roads carry carts between their kerbs, however narrow they are.
const ruts=new Set(ANCIENT_ROADS.map(r=>r.id));
/** Work, talk and play along the edges of every street. Conjectural throughout. */
export function streetPosts(net,level=()=>true){
  const posts=[];
  for(const s of net.streets){
    if(s.open)continue;
    for(let d=9;d<s.total-6;d+=15){
      const h=random(s.i*17.3+d),wide=s.width>5.5;
      if(h(1)>(wide?.46:.44)*Math.min(1.5,s.weight))continue;
      // Nobody sets his stool down on a flight of steps: he goes on to the landing.
      // Nor beside a bridge, where the edge of the road lies in the river: he goes on to the bank.
      const edge=(h(3)<.5?-1:1)*(s.width/2-.62),dry=q=>fromBank(q.x-q.tz*edge,q.z+q.tx*edge)>1.6;
      const spot=d+4*h(2),shift=[0,2.5,-2.5,5,-5,7].find(k=>{if(spot+k<3||spot+k>s.total-3)return false;const q=net.at(s,spot+k);return dry(q)&&level(q.x,q.z)});
      if(shift===undefined)continue;
      const p=net.at(s,spot+shift),side=h(3)<.5?-1:1,nx=-p.tz*side,nz=p.tx*side,off=s.width/2-.62;
      // Potters worked by the Dipylon and Eridanos, sculptors south-west of the
      // Agora (Young, Hesperia 20, 1951; Agora XXI).
      const potters=Math.hypot(p.x+640,p.z+640)<260,masons=/marble/.test(s.id??'')||Math.hypot(p.x+520,p.z+250)<170;
      const put=(o,b=0)=>({x:p.x+nx*(o??off)+p.tx*b,z:p.z+nz*(o??off)+p.tz*b,yaw:Math.atan2(-nx,-nz)});
      // On a cart road nobody sets his work down in the wheel ruts: he keeps to the verge behind the kerb.
      // The old lanes have a narrow verge before the houses. Where the walls stand
      // on the lane itself he sits against one and works along it.
      const verge=wide||ruts.has(s.id)?1.15:s.basis?.52:0,k=h(4),turn=h(5)*6.28,bench=s.width/2+(verge||-.42);let g;
      const along=verge>1?0:(h(10)<.5?-1:1)*1.35;
      const work=(act,things,who,front=.55,extra={})=>({when:'work',whole:true,people:[{...put(act==='sweep'&&verge<1?undefined:bench),yaw:put().yaw+along+(h(6)-.5)*(along?.3:.7),act,things,who,front,...extra}]});
      const talk=(n,sex)=>{const r=n===2?.46:.60,o=put(s.width/2-r-.42);return {when:'rest',talk:true,people:ring(o.x,o.z,n,r,turn,i=>({act:'idle',who:{sex:sex??(h(7+i)<.3?'women':'men')},room:.3}))}};
      if(potters&&k<.34)g=work('wheel',['wheel','stool'],{sex:'men',dress:'tunic',bare:true},.6,{sit:true,span:.34});
      else if(masons&&k<.34)g=work('chisel',['mallet','chisel','block'],{sex:'men',dress:'tunic',bare:true},.62,{span:.36});
      else if(k<.10)g=work('spin',['spindle','distaff'],{sex:'women'},0);
      else if(k<.19)g=work('sweep',['broom'],h(8)<.5?{sex:'men',dress:'tunic',bare:true}:{sex:'men',dress:'tunic',age:'youth'},.75,{span:.25});
      else if(k<.27)g=work('pound',['pestle','mortar'],{sex:'men',dress:'tunic',bare:h(8)<.6},.5,{span:.24});
      else if(k<.34)g=work('knead',['trough','dough'],{sex:'women'},.45,{span:.36});
      else if(k<.43&&!wide){
        const o=put(off-.35);
        g={when:'rest',talk:true,people:ring(o.x,o.z,3,.62,turn,i=>({act:'squat',things:i?[]:['bones'],who:{sex:'men',age:'child',dress:'tunic'},room:.28}))};
      }// Where carts pass, an old man has his stool behind the kerb, and whoever talks to him stands at its edge.
      else if(k<.52)g={when:'rest',talk:true,people:[{...put(verge>1?bench+.3:off),act:'sit',sit:true,things:['stool'],who:{sex:'men',age:'elder',dress:'himation'}},
        ...(h(9)<.7?[{...put(verge>1?bench-.55:off-.95,verge>1?.75:.35),yaw:put().yaw+Math.PI-(verge>1?.7:.3),act:'idle',who:{sex:'men'}}]:[])]};
      else if(k<.60)g={when:'rest',people:[{...put(verge>1?bench:off),act:'lean',things:['staff'],who:{sex:'men',age:h(9)<.7?'elder':'adult',dress:'himation'}}]};
      else if(k<.70)g=talk(2,'women');
      else if(k<.88)g=talk(2);
      else g=talk(3,'men');
      posts.push({...g,x:p.x,z:p.z});
    }
  }
  return posts;
}

// Where crowds crossed open ground. Straight walks from edge to edge.
const open=[[-366,-478,30,9],[-355,-450,44,16],[-335,-385,46,16],[-290,-340,32,8],[-375,-335,26,6],[-320,-430,36,10],
  [-88,-24,18,5],[-52,-30,16,4],[-8,-34,15,4],[42,-8,14,3],[96,146,24,5],[-664,-770,20,5],[-700,-810,20,5]];
/** stones(x,z,radius): anything solid there. On the Acropolis the short cuts keep clear of walls, altars and gifts. */
export function crossings(stones=null){
  const out=[],grave=graveFinder(atticaGround);
  const touches=pts=>{let hits=0;for(let k=1;k<pts.length;k++){const [a,b]=pts[k-1],[c,d]=pts[k],n=Math.ceil(Math.hypot(c-a,d-b)/.45);
    for(let j=0;j<=n;j++)if(stones(a+(c-a)*j/n,b+(d-b)*j/n,.36))hits++}return hits};
  const free=pts=>{for(let k=1;k<pts.length;k++){const [a,b]=pts[k-1],[c,d]=pts[k],n=Math.ceil(Math.hypot(c-a,d-b)/.6);
    for(let j=0;j<=n;j++)if(grave(a+(c-a)*j/n,b+(d-b)*j/n,.9))return false}return true};
  for(const [n,[x,z,r,count]] of open.entries())for(let i=0;i<count;i++){
    // Among the tombs people take a way that leads past them.
    const upper=stones&&Math.hypot(x+25,z+20)<90;
    for(let turn=0;turn<(upper?120:24);turn++){
      const h=random(n*53+i+turn*7.3),a=h(1)*6.283,b=a+Math.PI+(h(2)-.5)*2.1;
      const pts=[[x+Math.sin(a)*r,z+Math.cos(a)*r],[x+(h(3)-.5)*r*.5,z+(h(4)-.5)*r*.5],[x+Math.sin(b)*r,z+Math.cos(b)*r]];
      if(!free(pts)||upper&&touches(pts))continue;
      out.push({id:`open-${n}-${i}`,open:true,width:3.2,weight:1.7,pts});break;
    }
  }
  for(const [n,way] of lateWays.entries())out.push({id:`open-late-${n}`,open:true,width:2.6,weight:2.4,pts:way.map(([x,z])=>toHill(x,z))});
  // The shoppers' way between the stalls and the South Stoa.
  for(const [n,pts] of [[[-338,-341],[-326,-325],[-318,-308]],[[-322,-345],[-309,-327],[-299,-309]],[[-300,-343],[-296,-326],[-300,-309]],[[-342,-322],[-322,-329.3],[-306,-329.5],[-292,-319],[-272,-306]],[[-284,-338],[-291,-326],[-300,-314.4],[-326,-314],[-341,-313]]].entries())
    out.push({id:`open-south-${n}`,open:true,width:3,weight:n<2?4.4:2.8,pts});
  out.push({id:'propylaea-ramp',open:true,width:9,weight:1.6,pts:[[-234,-2.8],[-150,-20.9]]});
  return out;
}

// The people with names keep the colours the city already gave them.
const named={
  philon:{sex:'men',age:'adult',head:'A'},damon:{sex:'men',age:'adult',head:'C'},myrto:{sex:'women',age:'adult',cap:false},simos:{sex:'men',age:'elder',head:'B'},
  lykon:{sex:'men',age:'elder',head:'C'},melitta:{sex:'women',age:'adult',cap:true},kleo:{sex:'women',age:'adult',cap:true},thaleia:{sex:'women',age:'adult',cap:false},
  menon:{sex:'men',age:'elder',head:'A'},phila:{sex:'women',age:'adult',cap:true},xenon:{sex:'men',age:'adult',head:'B'},
};

// The men on the ox carts, country people and hired carters. They are seen as
// far as their carts are (living_traffic.js). Conjectural, like the loads.
const carters=[{seed:1201,age:'adult',cloth:0x6e543a,wears:['pilos']},{seed:1202,age:'elder',cloth:0x54392a,border:0x8c7653,pattern:0},{seed:1203,age:'adult',bare:true,cloth:0x8f7a58},
  {seed:1204,age:'adult',cloth:0x7a4a34,wears:['petasos']},{seed:1205,age:'youth',bare:true,cloth:0xa69378},{seed:1206,age:'adult',cloth:0x566050,wears:['pilos']}];
export const cartDrivers=seats=>seats.map((from,i)=>({x:from.x,y:from.y,z:from.z,yaw:from.yaw,from,sit:true,far:205,act:i%2?'sitClasp':'sit',who:{sex:'men',dress:'tunic',...carters[i%carters.length]}}));

/** Within a walk-in house or shop. Its floor lies above the ground, and whoever chats in the street would stick out of it. */
export const insideShop=({x,z})=>HERO_ENTERABLE_BUILDINGS.some(b=>{const c=Math.cos(b.rotY),s=Math.sin(b.rotY),dx=x-b.x,dz=z-b.z;return Math.abs(dx*c-dz*s)<b.w/2&&Math.abs(dx*s+dz*c)<b.d/2});

/**
 * crowd: what crowds.js left for us. Returns the group and its hooks.
 */
export async function peopleTheCity(engine,{crowd,residents,collision,ground,folk,beasts,placed,visitor,wish,drivers=[]}){
  folk=await folk;beasts=await beasts;
  const lines=[...ANCIENT_ROADS.map(r=>({...r,weight:r.id==='piraeus_highway'||r.id==='peiraic_road'?.35:1})),...cityPlan().streets.map(s=>({...s,weight:s.level===0?1:.8})),...crossings((x,z,r)=>collision.resolveCapsule(x,z,ground(x,z),r,1.6).hitCount>0),...portStreets(),...roadsOn.map(r=>({id:'on-'+r.id,pts:r.pts,width:2.6,weight:.35}))];
  const net=streetNet(lines);for(const s of net.streets)s.open=/^open-|ramp$/.test(s.id??'');
  const people=[...crowd.heroes.filter(h=>h.resident).map((h,i)=>({
    x:h.x,y:residents.get(h.resident).y,z:h.z,yaw:h.yaw,from:residents.get(h.resident),
    who:{seed:900+i*13.7,cloth:h.chiton,border:h.him,...named[h.resident]},
    act:named[h.resident]?.age==='elder'?'lean':'idle',things:named[h.resident]?.age==='elder'?['staff']:[]})),...cartDrivers(drivers),...afloat().people];
  const extra=crowd.heroes.filter(h=>!h.resident&&!h.stride).map(h=>({x:h.x,z:h.z,fixedY:h.fixedY,yaw:h.yaw,archIdx:[0,1,2,3,4,6,8,9][h.hi]??0}));
  const posts=[...standingPosts([...crowd.standing,...extra]),...seatPosts(crowd.seats),...streetPosts(net,(x,z)=>{const y=[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]].map(([a,b])=>ground(x+a,z+b));return Math.max(...y)-Math.min(...y)<.26}).filter(g=>!g.people.some(insideShop)),...squarePosts(cityPlan().squares),
    ...sanctuaryPosts(placedSites(cityPlan().sites)),...gatePosts(guard),...tombPosts(),...archerPosts(),...southPosts(),...shipPosts(),...courtPosts(engine.worldRoot),...housePosts(),...hallPosts(),...workshopPosts(),...harbourPosts(),...beachPosts(),...porterPosts(),
    ...squarePeople(),...openGroundPosts(),...rampPeople(),...summitPeople(ground),...assemblyPosts(),
    ...kerameikosPosts(window.__OUTWORKS?.userData.life?.plan??[]),...campPosts(),...fieldPosts(),...landPosts(),...innerPosts(),...yardPosts(),...farmPosts(ground),...marketKeepers(),...marketWatch(),...lyceumPosts()];
  // The hill outside the hours of the Assembly keeps a few of its old idlers.
  for(const [i,g] of posts.entries())if(g.when!=='assembly'&&onHill(g.x,g.z)){g.when='quiet';if(i%3)g.people.length=0}
  const root=engine.worldRoot,eye=new Vector3(),way=new Vector3();
  const place={x:0,y:0,z:0};let life=null;
  const herds=beasts?createBeasts(beasts,{placed,ground,hit:(x,z,y,r,h)=>collision.resolveCapsule(x,z,y,r,h),avoid:(x,z)=>life?.inFrame(x,z,.5)}):null;
  for(const b of herds?[...fieldBeasts(),...squareBeasts(),...lyceumBeasts(),...openGroundBeasts(),...farmBeasts(),...marketDogs()]:[])herds.add(...b);
  // No donkey or dog of the port stands in the same spot as somebody with a place there.
  const apart=([id,x,z])=>{const r=/^donkey/.test(id)?1.2:/^pigeon/.test(id)?.35:.7;return !posts.some(g=>Math.abs(g.x-x)<20&&g.people.some(m=>Math.hypot(m.x-x,m.z-z)<r))};
  for(const b of herds?[...hillBeasts(),...flockBeasts(),...innerBeasts(),...yardBeasts(),...portBeasts().filter(apart),...beachBeasts().filter(apart),...posts.flatMap(g=>g.dog?[g.dog]:[])]:[])if(!collision.resolveCapsule(b[1],b[2],ground(b[1],b[2]),.6,1.2).hitCount)herds.add(...b);
  life=createTownLife(folk,{net,herds,posts,residents:people,collision,ground,
    throng:engine.params?.get('film')==='1'?2.4:engine.light?.5:1,
    hour:()=>engine.dateSpec?.localSolarHour??10,
    player:()=>place,camera:()=>way,bump:e=>emit('bump',e)}); // told to the hero and to the street (jostle.js)
  // The Assembly itself, two thousand men.
  const hit=(x,z,y,r)=>collision.resolveCapsule(x,z,y,r,1.6),men=engine.light?[]:assemblyCrowd({ground,hit});let turnout=0;
  const throng=men.length?createThrong(folk,men,{present:p=>p.dice<turnout}):null;
  if(throng)engine.addWorld(throng.group);
  // A rope is there while both its ends are held.
  const ropes=[[assemblyRope(ground),['ropeL','ropeR'],...toHill(...ropeEnds[0])],...(herds?[[squareCord(ground),['draw'],...stubborn.hands]]:[])];
  for(const [m] of ropes){m.visible=false;engine.addWorld(m)}
  const held=all=>{for(const [m,acts,x,z] of ropes)m.visible=Math.hypot(place.x-x,place.z-z)<240&&isHeld(all,acts,x,z)};
  engine.addWorld(folk.group);if(herds)engine.addWorld(herds.group);
  const grain=fallingGrain();engine.addWorld(grain.mesh);
  engine.movers?.add(life.movers);
  collision.addDynamicProvider(life.colliders);if(throng)collision.addDynamicProvider(()=>throng.solid(place));
  collision.addDynamicProvider(()=>afloat().solid(place));
  collision.peopleNear=life.near; // the horse looks further than arm's length
  const lanterns=lanternLight();
  engine.onUpdate((t,dt)=>{
    engine.camera.getWorldPosition(eye).sub(root.position);const v=visitor?.()??eye;place.x=v.x;place.y=v.y;place.z=v.z;place.horse=v.horse??null;place.r=v.r;place.busy=v.busy;place.wish=wish?.()??null; // the man, not the lens behind him
    engine.camera.getWorldDirection(way);const n=Math.hypot(way.x,way.z)||1;way.x/=n;way.z/=n;
    life.update(dt);herds?.update(dt,place);{const p=life.pouring();grain.show(p&&Math.min(Math.hypot(p.x-place.x,p.z-place.z),Math.hypot(p.x-eye.x,p.z-eye.z))<34?p:null,dt)}
    const all=life.everyone(place);held(all);lanterns(all,engine.nightLights);turnout=bustle.assembly(engine.dateSpec?.localSolarHour??10);
    if(throng)all.push(...throng.update(Math.min(dt,.1),engine.camera,engine.renderer.domElement.height,place,root,turnout));
    folk.draw(all,engine.camera,engine.renderer.domElement.height,dt);
    folk.sunlight(engine.renderer,engine.sunLight);
    herds?.draw(engine.camera,engine.renderer.domElement.height,place);
  });
  return {folk,life,net,posts,herds,throng};
}
export {loadTownsfolk};
