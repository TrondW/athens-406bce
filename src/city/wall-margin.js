// Keep ground contact, broken limestone and late summer oat clumps on
// the actual curtain alignment. The dry verge is an interpretation.
import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {THEMISTOCLEAN_WALL_RING as ring,HISTORIC_GATES,LONG_WALLS,gatePlan,gateClosure,wallTowers,
  ANCIENT_ROADS,ANCIENT_STREAMS,roadWidthAt,distToPolylineWithTangent} from './athens_master_plan.js';
import {streetSegments} from './house-approaches.js';
import {bankAprons} from './road-sections.js';
import {campFootprints} from './long-wall-camp.js';
import {gateCarts} from './barrow.js';
import {touchesBurialPlot} from './kerameikos-plots.js';
import {yard} from './kerameikos-yard.js';
import {oatTussock} from '../world/street-flora.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {mulberry32} from '../core/rng.js';
import {itonianOffering} from '../world/field-reserves.js';
import {yardHerb} from './yard-herbs.js';

const half=1.89; // 3.2 m curtain and .29 m projection at the base
const gates=new Map(HISTORIC_GATES.map(g=>[g.idx,g]));
function* stretches(){
  for(const [i,[x,z]] of ring.entries()){
    const next=(i+1)%ring.length;
    const [u,v]=ring[next],len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len;
    const gate=gates.get(i),last=gates.get(next);
    const start=gate?gatePlan(gate).cut:0,end=last?gatePlan(last).incoming:0;
    yield {i,x,z,tx,tz,rotY:-Math.atan2(tz,tx),gate,start,stop:len-end,
      towers:wallTowers(ring,i,start,end)};
  }
}

// Use small footprints so the contact rasterizer need not visit the
// bounding box of an entire diagonal length. Never cross the gate sill.
export function* wallFootprints(){
  yield* campFootprints();
  // The bed shelters the soil even when the whole yard is in shade.
  // Keep the stronger contact narrow under each wheel and shaft rest.
  for(const {id,idx,major} of HISTORIC_GATES)if(major){
    for(const {x,z,rotY} of gateCarts(id,...ring[idx])){
      const c=Math.cos(rotY),s=Math.sin(rotY);
      yield {cx:x,cz:z,rotY,halfW:.52,halfD:.89,exposure:.42,fade:1.45};
      for(const w of [-.94,.94])
        yield {cx:x+w*c,cz:z-w*s,rotY,halfW:.10,halfD:.28,exposure:.82,fade:.74};
      yield {cx:x+1.72*s,cz:z+1.72*c,rotY,halfW:.09,halfD:.09,exposure:.66,fade:.67};
    }
  }
  // Deep occlusion at the curtain, lighter dappled shade where plants
  // interrupt the open ground. The scatter shares this exact patch plan.
  for(const {cx,cz,rotY,spread,vigor} of patches())
    yield {cx,cz,rotY,halfW:.42*spread,halfD:.11,exposure:.24*vigor,fade:1.36*vigor};
  for(const {cx,cz,rotY,vigor} of plinthPockets())
    yield {cx,cz,rotY,halfW:.77*vigor,halfD:.24,exposure:.64*vigor,fade:1.58*vigor};
  yield* curtainBases();
}

// Solid foundations only. These same rectangles reserve the ground for
// the masonry when placing trees, grasses and verge stones.
export function* curtainBases(){
  const {x:cx,z:cz,halfW,halfD,rotY}=itonianOffering;
  yield {cx,cz,halfW,halfD,rotY};
  for(const {x,z,tx,tz,rotY,start,stop,towers,gate} of stretches()){
    for(let a=start;a<stop;a+=12){
      const b=Math.min(stop,a+12),d=(a+b)/2;
      yield {cx:x+d*tx,cz:z+d*tz,rotY,halfW:(b-a)/2,halfD:half};
    }
    for(const t of towers)yield {cx:t.x,cz:t.z,rotY,halfW:t.half,halfD:t.half};
    if(!gate)continue;
    const {offset,tw,td}=gatePlan(gate);
    for(const side of [-1,1])yield {cx:x+side*offset*tx,cz:z+side*offset*tz,rotY,halfW:tw/2+.8,halfD:td/2+.8};
    const closure=gateClosure(gate);
    if(!closure)continue;
    for(const {a,b,width} of closure.sides){
      const dx=b[0]-a[0],dz=b[1]-a[1];
      yield {cx:a[0]+.5*dx,cz:a[1]+.5*dz,rotY:-Math.atan2(dz,dx),halfW:Math.hypot(dx,dz)*.5,halfD:width*.5};
    }
    for(const {x,z,w,d} of closure.towers){
      const [cx,cz]=closure.point(x,z);
      yield {cx,cz,rotY:closure.rotY,halfW:w/2,halfD:d/2};
    }
  }
  // The battered base of the Long Walls projects .64 m outside and
  // .32 m inside. Carry that offset through the turns and tower feet.
  for(const pts of Object.values(LONG_WALLS))for(let i=0;i<pts.length-1;i++){
    const [x,z]=pts[i],[u,v]=pts[i+1],dx=u-x,dz=v-z;
    const length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
    const rotY=-Math.atan2(dz,dx),r=pts===LONG_WALLS.phaleric?1.6:1.8;
    const overhang=r*.58;
    for(let a=-overhang;a<length+overhang;a+=18){
      const b=Math.min(length+overhang,a+18),d=.5*(a+b);
      yield {cx:x+d*tx+.16*tz,cz:z+d*tz-.16*tx,rotY,halfW:(b-a)/2,halfD:r+.48};
    }
    for(const t of wallTowers(pts,i,0,0))yield {cx:t.x,cz:t.z,rotY,halfW:t.half,halfD:t.half};
  }
}

const routes=[...streetSegments([...ANCIENT_ROADS,...bankAprons]),
  ...streetSegments(Object.values(ANCIENT_STREAMS)).map(s=>({...s,water:true}))];
function clear(x,z){
  if(Math.abs(x-yard.x)<19&&Math.abs(z-yard.z)<15)return false;
  if(x<-640&&z<-720&&touchesBurialPlot(x,z,1))return false;
  for(const s of routes){
    if(x<s.minX||x>s.maxX||z<s.minZ||z>s.maxZ)continue;
    const u=x-s.x,v=z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv));
    const limit=s.water?s.radius+3:roadWidthAt(s.road,x,z)*.5+1.3;
    if((u-s.dx*t)**2+(v-s.dz*t)**2<limit*limit)return false;
  }
  return true;
}

function* patches(){
  for(const {i,x,z,tx,tz,rotY,start,stop,towers} of stretches()){
    const rng=mulberry32(406912+i);
    // Leave clear breaks opposite the projecting towers. Alternate
    // sheltered pockets with broad swathes on the sun-baked outer slope.
    for(let a=start+4.8;a<stop-4.8;a+=2.1+rng()*4.3){
      const spread=1.35+1.56*rng(),depth=half+1.19+rng()**1.65*8.6;
      if(towers.some(t=>Math.abs(a-t.at)<t.half+spread+.3&&depth<t.half+3.5))continue;
      const cx=x+a*tx+depth*tz,cz=z+a*tz-depth*tx;
      if(!clear(cx,cz))continue;
      yield {cx,cz,tx,tz,rotY,spread,vigor:.62+.67*rng(),seed:Math.floor(rng()*4294967296)};
    }
  }
}

// Shattered stones accumulate unevenly against the foot of the curtain.
// Keep the roots tight to the larger fragments, with smaller grit spilling
// downhill. The same pockets darken the ground under the heaviest pieces.
function* plinthPockets(){
  for(const {i,x,z,tx,tz,rotY,start,stop,towers} of stretches()){
    const rng=mulberry32(41104+i);
    for(let a=start+5+5*rng();a<stop-5;a+=6+11*rng()){
      if(towers.some(t=>Math.abs(t.at-a)<t.half+2.9))continue;
      const depth=half+.68+.76*rng()**3;
      const cx=x+a*tx+depth*tz,cz=z+a*tz-depth*tx;
      if(!clear(cx,cz))continue;
      yield {cx,cz,rotY,tx,tz,vigor:.72+.46*rng(),seed:Math.floor(rng()*4294967296)};
    }
    // The wide shelves east of the Dipylon and below the western
    // slopes have a second, looser line of wash farther from the wall.
    if(i!==0&&i!==14&&i!==17)continue;
    for(let a=start+9;a<stop-9;a+=9+9*rng()){
      const depth=12+9*rng(),cx=x+a*tx+depth*tz,cz=z+a*tz-depth*tx;
      if(!clear(cx,cz))continue;
      yield {cx,cz,rotY,tx,tz,vigor:.61+.42*rng(),seed:Math.floor(rng()*4294967296),wash:true};
    }
  }
}

function plinthScatter(soil,vacant,grass,stone,herb){
  for(const {cx,cz,rotY,tx,tz,vigor,seed,wash} of plinthPockets()){
    const rnd=mulberry32(seed),side=rnd()<.5?-1:1;
    function place(batch,along,outward,size,tone){
      const x=cx+tx*along+tz*outward,z=cz+tz*along-tx*outward;
      const angle=rotY+(rnd()-.5)*2.2,light=tone*(.68+.52*rnd());
      const scale=size*vigor,radius=(batch===stone ? .28 : .42)*scale;
      if(!clear(x,z)||vacant&&!vacant(x,z,radius))return;
      const y=soil(x,z);
      if(y>0&&Number.isFinite(y))batch.push({x,y,z,scale,light,rotY:angle});
    }
    place(stone,0,0,1.82+.32*rnd(),.87);
    place(stone,.66*side,.13,1.16+.53*rnd(),.78);
    place(herb,-.83*side,.06,1.24+.7*rnd(),.73);
    const chips=3+Math.floor(2*rnd());
    for(let i=0;i<chips;i++){
      const reach=.43+1.45*rnd();
      place(stone,side*(rnd()-.29)*3.3,reach,.33+(1.93-reach)*.51*rnd(),.7+.45*rnd());
    }
    const count=wash?10+Math.floor(4*rnd()):3+Math.floor(4*rnd());
    for(let i=0;i<count;i++){
      if(wash){
        const d=(rnd()-.5)*8,b=(rnd()-.5)*3;
        place(grass,d,b+.36*d,(1.47-.18*Math.abs(d))*(.72+.46*rnd()),.62+.56*rnd());
        if(i%3===0)place(herb,d+.38,b+.32*d,.65+.51*rnd(),.61+.52*rnd());
        continue;
      }
      const sideRun=-side*(1.27+.49*i),size=1.86-.15*i;
      place(grass,sideRun,.18+.92*rnd(),size*(.83+.48*rnd()),.73+.36*rnd());
    }
  }
}

export function marginSites(soil,vacant){
  const grass=[],stone=[],herb=[];
  for(const {cx,cz,tx,tz,spread,vigor,seed} of patches()){
    const rng=mulberry32(seed),count=9+Math.floor(rng()*10);
    const ochre=.72+.32*rng(),sheltered=rng()<.4;
    for(let j=0;j<count;j++){
      const reach=Math.sqrt(rng()),angle=rng()*Math.PI*2;
      const along=Math.cos(angle)*reach*spread,across=Math.sin(angle)*reach*.86;
      const x=cx+along*tx+across*tz,z=cz+along*tz-across*tx;
      if(!clear(x,z))continue;
      const y=soil(x,z);
      if(!Number.isFinite(y)||y<=0)continue;
      const choice=rng(),scale=(1-.45*reach)*(.72+rng()*.58)*vigor;
      const spot={x,y,z,scale,rotY:rng()*Math.PI*2,light:(.72+.49*rng())*ochre};
      // Check the full clump after drawing its random profile, so an
      // occupied corner never reseeds the rest of a verge.
      if(vacant&&!vacant(x,z,.49*scale))continue;
      if(choice<.29)grass.push(spot);
      else if(choice<(sheltered ? .84 : .62))herb.push(spot);
      else stone.push(spot);
    }
  }
  plinthScatter(soil,vacant,grass,stone,herb);
  return {grass,stone,herb};
}

// Low tufts of grey-green leaves with a central fold and curled outer
// tips. A darker heart lets the clump read against dry pale limestone.
function rosette(){
  const rng=mulberry32(472),pos=[],col=[],n=[],ix=[];
  for(let i=0;i<21;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),t=i/21;
    const extent=.11+.37*t,rise=(.4-.27*t)*(.78+.42*rng());
    const width=.032+.029*rng(),shade=.8+.27*rng();
    const k=pos.length/3;
    const leaf=(r,w,h,light)=>{
      pos.push(c*r-s*w,h,s*r+c*w);
      const tone=shade*light;
      col.push((.17+.08*t)*tone,(.21+.035*t)*tone,.085*tone);
      n.push(.5*c,.8660254,.5*s);
    };
    leaf(0,0,-.028,.29);
    leaf(.61*extent,-width,.79*rise,.84);
    leaf(.59*extent,0,.72*rise,.64);
    leaf(.63*extent,width,.83*rise,1);
    leaf(extent,0,rise*(1-.45*t),1.38);
    ix.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  return g.setIndex(ix);
}

function limestone(){
  const g=new T.DodecahedronGeometry(1,0),p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x*(1-.17*y),y+.18*Math.sin(x*4+z),z+.12*x*x);
    const shade=.36+.58*T.MathUtils.smoothstep(y,-.6,.55);
    colors.push(shade,shade,.92*shade);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

// Slung gravel and tall windrows collect just outside the cart road.
// Leave gaps between drifts and run them a little off the road axis.
// The same placement index used for the walls excludes camp doorways.
export function highwayMargins(soil,vacant){
  const grass=[],stone=[],herb=[];
  for(const road of ANCIENT_ROADS.filter(r=>r.interurban)){
    const rng=mulberry32(401122+road.width);
    for(let i=1;i<road.pts.length;i++){
      const [x0,z0]=road.pts[i-1],[x1,z1]=road.pts[i];
      const length=Math.hypot(x1-x0,z1-z0),tx=(x1-x0)/length,tz=(z1-z0)/length;
      for(const side of [-1,1])for(let a=4+rng()*6;a<length-3;a+=3.5+10*rng()){
        const centre=x0+tx*a;
        if(centre> -974||centre< -3960)continue;
        const spread=1.6+2.5*rng(),slope=.34*(rng()-.5);
        const drift=.81+6.5*rng()**2,bulk=.91+.51*rng(),count=7+Math.floor(8*rng());
        for(let j=0;j<count;j++){
          const along=(rng()-rng())*spread;
          const d=side*(road.width*.5+drift+slope*along+rng()-rng());
          const x=centre+tx*along-tz*d,z=z0+tz*(a+along)+tx*d;
          const batch=j%4===0?stone:j%3===0?herb:grass;
          const scale=bulk*(.67+.9*rng())*(1-.47*Math.abs(along)/spread);
          const light=.66+.55*rng(),rotY=2*Math.PI*rng();
          const r=(batch===stone ? .32 : .55)*scale;
          if(distToPolylineWithTangent(x,z,road.pts).dist<road.width/2+r+.21||!vacant(x,z,r))continue;
          const y=soil(x,z);
          if(y>.35&&Number.isFinite(y))batch.push({x,y,z,scale,rotY,light});
        }
      }
    }
  }
  return {grass,stone,herb};
}

export function wallMargin(soil,vacant){
  return marginClumps('Themistoclean:outer-verge',marginSites(soil,vacant),72);
}

export function marginClumps(name,{grass=[],stone,herb,mallow},reach){
  const group=new T.Group();
  group.name=name;
  const dummy=new T.Object3D(),tone=new T.Color();
  function add(name,sites,geometry,material,stalk){
    if(!sites.length)return;
    const mesh=new T.InstancedMesh(geometry,material,sites.length);
    mesh.name=group.name+':'+name;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=reach+3;
    if(mallow)mesh.userData.sortedByX=true;
    for(const [i,{x,y,z,rotY,scale,light,vigor=.5}] of sites.entries()){
      dummy.position.set(x,y-(stalk ? .009 : .023)*scale,z);
      dummy.rotation.set(0,rotY,0);
      const patch=.51+.28*Math.sin(.54*x+.27*z)+.19*Math.cos(z*.79-.17*x);
      if(stalk&&mallow)dummy.scale.set(scale,scale*(.88+.17*Math.sin(rotY)+.46*vigor),scale);
      else if(stalk)dummy.scale.set(scale,scale*(1.03+.30*Math.sin(rotY)+.82*patch),scale);
      else if(Math.abs(scale)>1.3){
        dummy.rotation.x=.36*Math.sin(rotY*3);
        dummy.rotation.z=.23*Math.cos(rotY*5);
        dummy.scale.set(.264*scale,(.136+.033*Math.cos(rotY*4))*scale,.182*scale);
      }else dummy.scale.set(.264*scale,.127*scale,.182*scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      // A single limestone seam or patch of sheltered leaves should
      // share its colour across clumps without tinting the whole batch.
      if(stalk&&mallow)tone.setRGB(1.18-.56*vigor,.89+.23*patch+.22*vigor,.76+.47*vigor);
      else if(stalk)tone.setRGB(1.29-.57*patch,.89+.22*patch,.83+.18*patch);
      else tone.setRGB(.81+.23*patch,.78+.27*patch,.69+.36*patch);
      mesh.setColorAt(i,tone.multiplyScalar(light));
    }
    filterStaticInstances(mesh,.09,false,reach);
    group.add(mesh);
  }
  const oats=declareFinish(new T.MeshLambertNodeMaterial({name:'outer-verge-foliage',vertexColors:true,side:T.DoubleSide}),{kind:'leaf'});
  grows(oats,'grass').userData.groundFlora=true;
  if(mallow){
    add('wall-grass',grass,yardHerb('grass'),oats,true);
    add('silver-herbs',herb,yardHerb('sage'),oats,true);
    add('mallow',mallow,yardHerb('mallow'),oats,true);
  }else{
    if(grass.length)add('wild-oats',grass,oatTussock(true),oats,true);
    add('silver-herbs',herb,rosette(),oats,true);
  }
  const rock=declareFinish(new T.MeshStandardMaterial({name:'outer-verge-pebble',color:0xb7a88c,roughness:.89,vertexColors:true}),{kind:'stone'});
  add('limestone-chips',stone,limestone(),rock,false);
  return group;
}
