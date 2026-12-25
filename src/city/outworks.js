// Life at the thirteen gates, repairs along the wall, and the graves, plots
// and shrines on the roads outside. The approaches of a Greek town were lined
// with tombs, and the land by the wall was worked. Which thing stands where is
// conjectural, and nothing may stand in a road, a stream, a passage or against
// something already built. Meshes come and go with distance, one new model a
// frame. No road, plot or wall is moved.
import {waysideShrine} from '../world/base-reliefs.js';
import {setSmall} from '../world/small-places.js';
import {Group,Mesh,MeshStandardMaterial,PlaneGeometry,BackSide,DoubleSide,Vector3} from 'three/webgpu';
import {isInsideThemistocleanWall,ANCIENT_ROADS,ANCIENT_STREAMS,HISTORIC_GATES,LONG_WALLS,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent as near,
  gateOutward,gatePlan,isCivicOrWaterExcluded,roadTrace,roadWidthAt} from './athens_master_plan.js';
import {corners,overlap} from './city-plan.js';
import {onPlannedGround} from './public-places.js';
import {touchesBurialPlot} from './kerameikos-plots.js';
import {outworkModel,spoliaWidth,troughWater} from '../world/outworks-kit.js';
import {kitMaterial,surfaced} from '../world/sanctuary-surface.js';
import {declareFinish} from '../materials/finish.js';
import {courseBed,stoneBed,stoneFaces} from './kerameikos-stone.js';
import {RNG} from '../core/rng.js';
import {tread} from './trodden.js';
import {campSites,campRow,campPoint} from './long-wall-camp.js';
import {buildGateFires} from './gate-fires.js';
import {campNearSites} from './camp-dwellings.js';
import {frameShare} from '../core/frame-share.js';
import {awayKind,kerameikosLife,lifeModel,loadMarbles} from './kerameikos-life.js';

// Half width, half depth and height of the solid part.
export const outworkSize={guard:[1.9,1.2,2.3],watchfire:[1,.8,.7],herm:[.35,.45,2],agyieus:[.5,.6,2],naiskos:[.9,1,2],tombs:[2.4,1,1.6],mound:[1.9,2,1.6],
  goods:[1.5,.65,.8],trough:[1.5,.45,.7],brickyard:[3.8,2.4,.1],stones:[2.6,1.2,1],threshing:[4.1,4.1,.3],hives:[1.6,.4,1.1],well:[1,.95,1.1],kalybe:[1.75,1.4,2.1],
  garden:[5,4.2,.9],stall:[1.45,1.15,2.2],hekate:[.8,.6,1.6],notice:[.8,.25,1.8],shrine:[.8,.6,1.6]};
const reach={tombs:190,mound:190,garden:120,threshing:150,brickyard:150,naiskos:150,herm:110,watchfire:80,hives:110};

// What each gate is known or likely to have dealt with. The road decides:
// Phaleron sent fish, Acharnai charcoal (Aristophanes, Acharnians 34, 212ff.),
// the Piraeus Gate the traffic of the port, the gate of Diochares the walk to
// the Lykeion past the spring of Panops (Plato, Lysis 203a).
export const gateLife={
  dipylon:   {road:'demosion_sema',god:'',out:['goods'],stalls:['wine','sausage','figurines'],suburb:['tombs','mound','tombs']},
  sacred:    {road:'sacred_way',god:'',out:['goods'],stalls:['onions','lamps'],suburb:['tombs','mound','tombs','hives','garden']},
  eriai:     {road:'eriai_road',god:'agyieus',out:['trough'],stalls:['lamps'],suburb:['tombs','mound','tombs','tombs','garden','mound','hives','well']},
  acharnian: {road:'acharnian_road',god:'herm',out:['goods','trough'],stalls:['charcoal','faggots','onions'],suburb:['tombs','mound','garden','kalybe','tombs','threshing','naiskos','hives','garden']},
  northeast: {road:'northeast_road',god:'agyieus',out:['trough'],stalls:['cheese'],suburb:['tombs','garden','kalybe','hives','threshing','mound']},
  diochares: {road:'lyceum_road',god:'herm',out:['goods','trough'],stalls:['wine','cheese','birds'],suburb:['well','naiskos','tombs','mound','tombs','garden','kalybe','threshing']},
  olympieion:{road:'olympieion_road',god:'hekate',out:['trough'],stalls:['wine','figurines'],suburb:['naiskos','garden','hives','tombs']},
  itonian:   {road:'itonian_road',god:'herm',out:['trough'],stalls:['birds'],suburb:['tombs','garden','kalybe','well','mound','threshing']},
  phaleric:  {road:'phaleron_road',god:'hekate',out:['goods','trough'],stalls:['wine','skins','onions'],suburb:['tombs','garden','well','mound','threshing','naiskos','kalybe']},
  south:     {road:'south_gate_road',god:'agyieus',out:['trough'],stalls:['cheese'],suburb:['tombs','garden','hives','threshing','kalybe']},
  melitides: {road:'melitides_road',god:'herm',out:['trough'],stalls:['lamps'],suburb:['tombs','mound','tombs','hives','naiskos']},
  koile:     {road:'koile_road',god:'hekate',out:['goods'],stalls:['faggots'],suburb:['tombs','mound','kalybe','tombs']},
  piraeus:   {road:'peiraic_road',god:'herm',out:['goods','trough','goods'],stalls:['skins','wine','saddle','onions'],suburb:['tombs','mound','garden','well','tombs','threshing','naiskos','kalybe']},
};

// Stations along a road, measured from the gate and counted up outwards.
export function approach(gate){
  const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx],out=gateOutward(gate.id),road=ANCIENT_ROADS.find(r=>r.id===gateLife[gate.id].road),pts=roadTrace(road);
  const line=[];let s=0;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b);
    for(let u=0;u<l;u+=1)line.push({s:s+u,x:a+(c-a)*u/l,z:b+(d-b)*u/l,tx:(c-a)/l,tz:(d-b)/l});
    s+=l;
  }
  let at=line.reduce((q,p)=>Math.hypot(p.x-x,p.z-z)<Math.hypot(q.x-x,q.z-z)?p:q);
  const ahead=line.find(p=>p.s>=at.s+12)??line.at(-1),way=(ahead.x-at.x)*out[0]+(ahead.z-at.z)*out[1]>=0?1:-1;
  return {road,gap:Math.hypot(at.x-x,at.z-z),at(q){
    const p=line.reduce((b,p)=>Math.abs(p.s-at.s-way*q)<Math.abs(b.s-at.s-way*q)?p:b);
    return Math.abs(p.s-at.s-way*q)>2?null:{...p,tx:p.tx*way,tz:p.tz*way,width:roadWidthAt(road,p.x,p.z)};
  }};
}

// A place is free if its outline clears roads, water, the wall and its
// gates, planned ground, and every solid already in the world.
export function outworkClearance(world,ground){
  const roads=ANCIENT_ROADS.map(r=>[r,roadTrace(r)]),streams=Object.values(ANCIENT_STREAMS);
  return function free(o,{wall=3.6,fall=.19}={}){
    const pts=corners({...o,w:o.w+.25,d:o.d+.25});
    for(let i=0,n=pts.length;i<n;i++)pts.push([(pts[i][0]+pts[(i+1)%n][0])/2,(pts[i][1]+pts[(i+1)%n][1])/2]);
    pts.push([o.x,o.z]);
    let lo=Infinity,hi=-Infinity;
    for(const [x,z] of pts){
      const y=ground(x,z);lo=Math.min(lo,y);hi=Math.max(hi,y);
      if(near(x,z,THEMISTOCLEAN_WALL_RING,true).dist<wall)return false;
      if(roads.some(([r,t])=>near(x,z,t).dist<roadWidthAt(r,x,z)/2+.45))return false;
      if(streams.some(s=>near(x,z,s.pts).dist<s.width/2+3))return false;
      if(Object.values(LONG_WALLS).some(w=>near(x,z,w).dist<5))return false;
      if(isCivicOrWaterExcluded(x,z,1)||touchesBurialPlot(x,z,.5))return false;
    }
    if(!Number.isFinite(lo+hi)||hi-lo>fall*2*Math.hypot(o.w,o.d)+.1)return false;
    // The passage and a turning space on either side stay open.
    for(const g of HISTORIC_GATES){
      const [gx,gz]=THEMISTOCLEAN_WALL_RING[g.idx],[a,b]=gateOutward(g.id),r=Math.hypot(o.w,o.d),dx=o.x-gx,dz=o.z-gz;
      if(Math.abs(dx*a+dz*b)<11+r*.5&&Math.abs(dx*b-dz*a)<g.width/2+.6+Math.min(o.w,o.d))return false;
      const {tw,td,offset}=gatePlan(g);
      if(Math.abs(dx*a+dz*b)<td/2+1+o.d&&Math.abs(dx*b-dz*a)<offset+tw/2+1+o.w)return false;
    }
    if(onPlannedGround(o))return false;
    if(!world)return true;
    const r=Math.hypot(o.w,o.d)+.4,box={...o,w:o.w+.3,d:o.d+.3};
    return !world._collect(o.x-r,o.x+r,o.z-r,o.z+r).some(c=>c.kind==='cyl'
      ?overlap(box,{x:c.cx,z:c.cz,yaw:0,w:c.radius,d:c.radius})
      :overlap(box,{x:c.cx,z:c.cz,yaw:Math.atan2(c.sinR,c.cosR),w:c.halfW,d:c.halfD}));
  };
}

export function outworksPlan(free){
  const placed=[];
  const set=(kind,x,z,yaw,seed,limits)=>{
    const [w,d,h]=outworkSize[kind.split(':')[0]],o={kind,x,z,yaw,w,d,h,seed};
    // The dead lie before the walls. Near a corner of the ring "outwards from the gate" can lead back into the city.
    if((kind==='tombs'||kind==='mound')&&corners(o).some(([u,v])=>isInsideThemistocleanWall(u,v)))return null;
    if(!free(o,limits)||placed.some(p=>Math.hypot(p.x-x,p.z-z)<Math.hypot(p.w,p.d)+Math.hypot(w,d)+.5&&overlap({...o,w:w+.35,d:d+.35},p)))return null;
    placed.push(o);return o;
  };
  for(const gate of HISTORIC_GATES){
    const life=gateLife[gate.id],way=approach(gate),rng=new RNG('outworks/'+gate.id);
    // Beside the road, front towards it. Try both sides, then further on.
    const beside=(kind,from,to,first,{gap=1,seed=rng.int(0,4),limits}={})=>{
      const [,d]=outworkSize[kind.split(':')[0]],step=from<=to?1.5:-1.5;
      for(let s=from;step>0?s<=to:s>=to;s+=step)for(const side of [first,-first])for(const more of [0,1.6,3.6,6.5]){
        const p=way.at(s);if(!p)continue;
        const off=side*(p.width/2+gap+more+d),nx=-p.tz,nz=p.tx,yaw=Math.atan2(-side*nx,-side*nz)+rng.range(-.05,.05);
        const o=set(kind,p.x+nx*off,p.z+nz*off,yaw,seed,limits);
        if(o){o.gate=gate.id;return o}
      }
      return null;
    };
    const court=gate.id==='dipylon'||gate.id==='sacred',near0=court?24:9.5;
    if(life.god)beside(life.god,near0-1,near0+16,1,{gap:.7,seed:0});
    beside('guard',near0+1,near0+26,-1,{gap:1.2});
    beside('notice',near0+3,near0+24,1,{gap:.8,seed:0});
    beside('watchfire',near0+2,near0+26,-1,{gap:2});
    for(const [i,kind] of life.out.entries())beside(kind,near0+6,near0+42,i%2?-1:1,{gap:1.1});
    for(const [i,ware] of life.stalls.entries())beside('stall:'+ware,near0+9+i*2,near0+58,i%2?1:-1,{gap:1.3,seed:rng.int(0,4)});
    // The watch also keeps the inner side.
    beside('guard',-near0-1,-near0-30,1,{gap:1.1});
    let s=near0+34;
    for(const [i,kind] of life.suburb.entries()){
      const o=beside(kind,s,s+75,i%2?-1:1,{gap:kind==='tombs'||kind==='mound'||kind==='naiskos'?1.4:4,seed:rng.int(0,4),limits:{fall:.17}});
      if(o)s+=kind==='garden'||kind==='threshing'?11:8;
    }
    // Close the view along the wall on both sides of the gate.
    const [gx,gz]=THEMISTOCLEAN_WALL_RING[gate.idx],[a,b]=gateOutward(gate.id);
    for(const [k,[kind,side]] of [['brickyard',1],['stones',-1],['garden',-1],['garden',1],['kalybe',1],['tombs',-1]].entries())
      search:for(let along=26+k*9;along<115+k*9;along+=4)for(const outward of kind==='brickyard'?[15,19,24]:[8,12,17,24]){
        const o=set(kind,gx+a*outward-b*side*along,gz+b*outward+a*side*along,Math.atan2(a,b)+rng.range(-.12,.12),rng.int(0,4),{wall:4.6});
        if(o){o.gate=gate.id;break search}
      }
  }
  return placed;
}

// Fitted stones and older pieces on the foot of the wall, near the walker.
// The courses run in lengths of about 26 m with a straight joint between.
// Such joints would suit gangs working side by side, but are conjectural.
export function wallCells(courses){
  const cells=[],spolia=[],posterns=[];
  for(const [c,{stations,half,nx,nz,towers}] of courses.entries()){
    const rng=new RNG('socle/'+c),n=4;
    // The country face has a counterfort every 26 m, 13 m from the start.
    const pier=d=>Math.abs((((d-stations[0].d)%26)+26)%26-13);
    for(let i=0;i<stations.length-1;i+=n){
      const part=stations.slice(i,Math.min(stations.length,i+n+1));if(part.length<2)continue;
      const mid=part[part.length>>1],old=[],first=part[0].d,long=part.at(-1).d-first;cells.push({part,half,old,x:mid.x,z:mid.z,seed:71000+c*211+i});
      const turned=Math.sign((part[0].z-part.at(-1).z)*nx+(part.at(-1).x-part[0].x)*nz);
      const count=rng.int(0,2);
      for(let j=0;j<count;j++){
        const t=rng.range(.12,.88)*(part.length-1),f=Math.floor(t),p=part[f],q=part[f+1],u=t-f,d=p.d+(q.d-p.d)*u;
        if(towers.some(w=>Math.abs(w.at-d)<w.half+1.8)||pier(d)<2.4)continue;
        // The country face is the one a reader of Thucydides would search.
        const side=j%2&&rng.random()<.5?1:-1,x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u;
        // Column drums lie in few places only: one stretch of wall in nine has them.
        let kind=rng.int(0,3);if((c+i/n)%9===4&&!j)kind=0;else if(!kind)kind=1+(c+i/n+j)%3;
        // It fills a whole course of the socle between the soil and the brick, flush with its neighbours (B279).
        const wide=spoliaWidth[kind]/2,s=d-first,near=part.filter(p=>Math.abs(p.d-d)<wide+(long/(part.length-1))).map(p=>p.y),low=Math.min(...near),high=Math.max(...near);
        let row=Math.ceil((high+.06)/courseBed);if(rng.random()<.4&&(row+2)*courseBed<low+stoneBed-.02)row++;
        if((row+1)*courseBed>low+stoneBed-.02||s-wide<.4||s+wide>long-.4)continue;
        const X=x+nx*side*(half+.04),Z=z+nz*side*(half+.04);
        // Two of a kind are never seen together.
        if(spolia.some(o=>{const l=Math.hypot(o.x-X,o.z-Z);return l<6||l<60&&o.kind==='spolia'+kind}))continue;
        old.push({side:side*turned,row,from:s-wide,to:s+wide});
        spolia.push({kind:'spolia'+kind,x:X,z:Z,y:(row+.5)*courseBed,yaw:Math.atan2(nx*side,nz*side),seed:0,far:95});
      }
    }
    // One small door in every third long stretch, clear of the towers.
    const long=stations.at(-1).d-stations[0].d;
    if(long>95&&c%3===1){
      const s=stations.find(p=>p.d>stations[0].d+long*.55&&pier(p.d)>2.6&&!towers.some(w=>Math.abs(w.at-p.d)<w.half+2.6));
      if(s)for(const side of [-1,1])posterns.push({kind:'postern',x:s.x+nx*side*(half+.07),z:s.z+nz*side*(half+.07),face:side,yaw:Math.atan2(nx*side,nz*side),seed:0,far:140});
    }
  }
  return {cells,spolia,posterns};
}

export function buildOutworks({ground,courses,limestone,world,fire}){
  const root=new Group(),models=new Map(),up=new Vector3(0,1,0),n=new Vector3();root.name='outworks';
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.86,side:DoubleSide});material.name='small-kit';
  // Lit faces must not shade themselves.
  material.shadowSide=BackSide;
  // Goods, tools, stones and the potters' yards in the grain of the finer kit.
  // Beds of plants, museum marbles and the painted pots on the tombs keep their own look.
  const plain=o=>/^(garden|marble:|gifts$)/.test(o.kind);
  let sheet,wet;
  const filled=o=>{
    if(!sheet){sheet=new PlaneGeometry(troughWater.width,troughWater.depth).rotateX(-Math.PI/2).translate(0,troughWater.level,0);
      wet=declareFinish(new MeshStandardMaterial({color:0x26302b,roughness:.07}),{kind:'plain',water:'trough'});wet.name='trough-liquid'}
    // Kept with its site, however often the trough itself is made anew.
    if(!o.water){o.water=new Mesh(sheet,wet);o.water.name='outwork-trough-water';o.water.userData.castShadow=false}
    return o.water;
  };
  const free=outworkClearance(world,ground),life=kerameikosLife(world,ground,free);loadMarbles();
  const plan=outworksPlan(free),{cells,spolia,posterns}=wallCells(courses);
  for(const o of plan){
    const y=ground(o.x,o.z);
    // Beds, drying bricks and grain are low, but nobody treads on them and
    // no weeds are planted through them.
    world?.addOBB({cx:o.x,cz:o.z,halfW:o.w-.12,halfD:o.d-.12,rotY:o.yaw,minY:y-.6,maxY:y+Math.max(.3,o.h),tag:'outwork:'+o.kind,blocksCamera:false});
  }
  // Bare ground round the work, the camp doors and in the two gate courts.
  const feet={brickyard:11,watchfire:4.5,guard:4,goods:3.5,trough:4,stall:4,stones:4.5,threshing:5.5,well:4.5};
  for(const o of plan){const r=feet[o.kind.split(':')[0]];if(r)tread(o.x,o.z,r)}
  for(const o of life.plan)tread(o.x,o.z,o.kind.startsWith('yard:')?6:Math.hypot(o.w??1.5,o.d??1.5)+3.5);
  for(const t of [...campSites().tents,...campRow])tread(...campPoint(t,.6*t.scale,1.6*t.scale),6.6*t.scale);
  tread(-683,-790,24);tread(-706,-768,9);
  const flat={garden:1,brickyard:1,threshing:1,tombs:.5,mound:.3,goods:.9,trough:.9,watchfire:.9,hives:.8,stones:.9,naiskos:0};
  for(const o of plan)if(o.kind==='naiskos')waysideShrine(o,ground,root);
  const sites=[...plan.map(o=>({...o,far:reach[o.kind]??125,lean:flat[o.kind]??.25})),
    ...posterns.map(o=>({...o,lean:0})),...spolia.map(o=>({...o,lean:0}))];
  sites.push(...life.sites,...campNearSites());
  for(const c of cells){c.far=95;sites.push(c)}
  const fires=fire&&buildGateFires({ground,plan});if(fires)root.add(fires);
  let turn=0,lastX=NaN,lastZ=NaN,rush=0;
  root.userData={plan,life,fires,spolia,posterns,cells,update(x,z,all=false,sun=0,makers=null){
    if(fires)fires.userData.lit.visible=sun<5;
    // Fill the first view at once, and the surroundings after a jump across
    // the city within some frames, each with a limit on new models.
    all||=!isFinite(lastX);if(!(Math.hypot(x-lastX,z-lastZ)<40))rush=24;lastX=x;lastZ=z;
    const quick=!all&&rush>0,until=quick?performance.now()+14:0;if(rush>0)rush--;
    let made=false;const step=all||quick?1:8;
    for(let i=turn++%step;i<sites.length;i+=step){
      if(quick&&made&&performance.now()<until)made=false;
      const o=sites[i],d=Math.hypot(o.x-x,o.z-z);
      if(o.mesh&&d>o.far+(o.show||o.far<45?7:18)){root.remove(o.mesh);o.hide?.();if(o.part||o.gift)o.mesh.geometry.dispose();o.mesh=null}
      if(d>o.far||o.mesh||made&&!all)continue;
      if(o.part){
        // Built when first near, and thrown away when far behind.
        const s=stoneFaces(o.seed,{square:true});s.steps(o.part,o.half+.05,{old:o.old});o.mesh=s.finish('near',limestone);o.mesh.name='wall-courses';
        o.mesh.castShadow=o.mesh.userData.castShadow=false;made=true;
      }else if(o.show){
        // One new kind of dwelling a frame. A known kind costs nothing.
        const shown=o.show();o.mesh=shown.mesh;made=shown.made;
      }else{
        const key=o.kind+'/'+(o.key??o.seed);
        // Every tomb has its own gifts. They are made when near and let go after.
        // In play the worker makes them, and the potters' yards.
        const away=makers&&o.life&&awayKind(o);let sent=null;
        if(away&&(o.gift||!models.has(key))){
          sent=makers.take(away);
          if(sent===undefined&&makers.ask(away,d))continue;
        }
        const make=f=>all||quick?f():frameShare.give('outworks',9,f);
        const own=o.gift&&(sent||make(()=>lifeModel(o)));if(own&&!sent)made=true;
        if(o.gift&&!own)continue;
        if(!own&&!models.has(key)){
          const model=sent||make(()=>o.life?lifeModel(o):outworkModel(o.kind,o.seed));
          if(!model)continue;
          models.set(key,plain(o)?model:surfaced(model));made=!sent;
        }
        const mesh=o.mesh=new Mesh(own||models.get(key),plain(o)?material:kitMaterial()),g=(u,v)=>ground(o.x+u,o.z+v);
        mesh.name='outwork-'+key;mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=o.cast??!o.kind.startsWith('spolia');
        if(o.scale)mesh.scale.setScalar(o.scale);
        n.set((g(-1.5,0)-g(1.5,0))*o.lean,3,(g(0,-1.5)-g(0,1.5))*o.lean).normalize();
        mesh.position.set(o.x,o.y??g(0,0),o.z);mesh.quaternion.setFromUnitVectors(up,n);mesh.rotateY(o.yaw);setSmall(o.kind,o,mesh);
        if(o.kind==='trough')mesh.add(filled(o));
      }
      root.add(o.mesh);
    }
  }};
  return root;
}
