// Worker-side planting along inhabited streets. The measured curb
// projects .37 m on lanes and .46 m on larger streets. Only the outside
// cheeks of the fork are uncurbed. Each patch has one owning tile.
import {RNG} from '../core/rng.js';
import {alleyPlanting,shadeAtFoot} from '../city/alley-planting.js';
import {isInsideKerameikosFarmOrKilns} from './field-reserves.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent,isCivicOrWaterExcluded,
  isInsideThemistocleanWall,roadWidthAt} from '../city/athens_master_plan.js';

export function residentialStreet(s){
  return s.road.style==='lane'||['street_of_marble_workers','koile_road','acharnian_road'].includes(s.id);
}

export function atMeliteFork(s,x,z){
  return (s.id==='street_of_marble_workers'||s.id==='west_melite_street')
    &&x> -555&&z< -105&&Math.hypot(x+555,z+105)<35.5;
}

// Leave clear both shoulders of the actual travelled surface. The
// ceremonial procession has a wider raised kerb than the smaller lanes.
const kerb=s=>s.road.style==='lane'?.37:
  s.road.style==='ceremonial'&&s.id!=='street_of_tripods'?.64:.46;

// Each stem belongs to the tile which contains its root. Generate a halo
// of neighbouring stations so that a long clump can grow across a seam.
// The eight floats are position XZ, spread, height, rotation and linear RGB.
export function streetGrass({ix,iz,seed,houses=[],footings=[]},tile,nearby,clearance,atEntrance){
  const x0=ix*tile,z0=iz*tile,midX=x0+.5*tile,midZ=z0+.5*tile;
  const roots=[],occupied=new Set();
  if((!footings.length&&!nearby.length)||Math.max(Math.abs(midX),Math.abs(midZ))>1125)
    return new Float32Array();
  const room=alleyPlanting(footings);
  function patch(rng,x,z,nx,nz,length,width,count,wall=false){
    const reach=tile*.5+length+width*.35;
    if(Math.abs(x-midX)>reach||Math.abs(z-midZ)>reach)return;
    const moisture=.5+.31*Math.sin(x*.32+z*.23)+.19*Math.cos(x*.17-z*.73);
    const shelter=wall?.56*moisture+.44*shadeAtFoot(nz):moisture;
    const growth=rng.range(.98,1.46)*(.89+.34*shelter);
    const age=.47*rng.random()+.53*(1-shelter),sweep=rng.range(-.35,.35);
    for(let j=0;j<count;j++){
      const [a,b]=rng.disk();
      const along=length*a,across=width*(b+sweep*(1-2*a*a));
      const u=Math.fround(x+along*nz+across*nx),v=Math.fround(z-along*nx+across*nz);
      const density=1-.31*(a*a+b*b);
      const size=growth*density*rng.range(.86,1.32);
      const tall=size*rng.range(.54,1.23)*(.92+.29*shelter),yaw=rng.random()*Math.PI*2;
      const dry=Math.max(0,Math.min(1,age+rng.range(-.24,.24)));
      const gain=rng.range(.71,1.25);
      // Draw every random value before clipping, including the colour.
      // Two threads visiting the same colony must agree on each root.
      if(u<x0||v<z0||u>=x0+tile||v>=z0+tile)continue;
      const bin=Math.floor((u-x0)*5)+128*Math.floor((v-z0)*5);
      if(occupied.has(bin)||!isInsideThemistocleanWall(u,v))continue;
      if(isInsideKerameikosFarmOrKilns(u,v,.44*size)||room(u,v)<.44*size)continue;
      if(nearby.some(s=>clearance(u,v,s)<kerb(s)+.44*size)||
        houses.some(h=>atEntrance(u,v,h))||isCivicOrWaterExcluded(u,v,.6)||
        distToPolylineWithTangent(u,v,ANCIENT_STREAMS.greatDrain.pts).dist<3.4)continue;
      occupied.add(bin);
      roots.push(u,v,size,tall,yaw,gain*(.061+.111*dry),gain*(.263+.074*dry+.048*shelter),gain*(.035+.019*dry));
    }
  }
  for(const s of nearby){
    if(s.road.interurban||s.id==='street_of_tripods'&&s.i===0)continue;
    const stations=Math.max(1,Math.round(s.len/4.2)),step=s.len/stations;
    const mid=(midX-s.x)*s.tx+(midZ-s.z)*s.tz;
    for(let k=Math.max(0,Math.floor((mid-tile)/step));k<stations&&k*step<=mid+tile;k++){
      for(const side of [-1,1]){
        const rng=new RNG([seed,'sward',s.id,s.i,k,side].join('/'));
        if(!rng.chance(.8*Math.min(1,step/3.8)))continue;
        const t=step*(k+rng.range(.06,.94)),x=s.x+t*s.tx,z=s.z+t*s.tz;
        const nx=-side*s.tz,nz=side*s.tx;
        const d=roadWidthAt(s.road,x,z)*.5+kerb(s)+.78+1.92*rng.random()**2.7;
        patch(rng,x+nx*d,z+nz*d,nx,nz,rng.range(1.48,3.08),rng.range(.49,1.23),rng.int(33,54));
      }
    }
  }
  // A yard can be several blocks from the mapped street network.
  // Seed two sheltered pockets along the foot of each house. The final
  // door, wall, stair and lane tests use the solved layout on the main thread.
  for(const {cx,cz,rotY,halfW,halfD} of footings){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const rng=new RNG([seed,'shelter',cx,cz].join('/'));
    for(const sign of [-1,1]){
      const side=rng.chance(.5);
      const nx=sign*(side?c:s),nz=sign*(side?-s:c);
      const d=(side?halfW:halfD)+rng.range(.65,1.98),along=(side?halfD:halfW)*rng.range(-1,1);
      patch(rng.fork(sign),cx+nx*d+nz*along,cz+nz*d-nx*along,nx,nz,rng.range(1.45,2.36),rng.range(.62,1.18),rng.int(26,47),true);
    }
  }
  return new Float32Array(roots);
}

export function residentialShoulders({ix,iz,seed,houses=[]},tile,nearby,clearance,atEntrance){
  const x0=ix*tile,z0=iz*tile,patches=[];
  for(const s of nearby){
    if(s.road.interurban||s.id==='street_of_tripods'&&s.i===0)continue;
    const mid=(x0+tile/2-s.x)*s.tx+(z0+tile/2-s.z)*s.tz;
    const stations=Math.max(1,Math.floor(s.len/4.6)),step=s.len/stations;
    for(let k=Math.max(0,Math.floor((mid-tile)/step));k<stations&&k*step<=mid+tile;k++){
      for(const side of [-1,1]){
        const rng=new RNG([seed,'herbs',s.id,s.i,k,side].join('/'));
        const swept=rng.chance(residentialStreet(s)?.39:1-.44*Math.min(1,step/4.6));
        const t=step*(k+rng.range(.07,.93)),x=s.x+s.tx*t,z=s.z+s.tz*t;
        const nx=-s.tz*side,nz=s.tx*side;
        // The two approaches run in opposite survey directions. Their
        // positive normals both point away from the paved central wedge.
        const fork=atMeliteFork(s,x,z);
        if(fork?side<0:swept)continue;
        const curb=fork ? .06 : kerb(s);
        // Boot traffic sweeps much of the kerb clean. Let whole colonies
        // spread out into the quieter ground beside stalls and house walls.
        const gap=fork?rng.range(.12,.35):.17+4.8*rng.random()**1.9;
        const distance=roadWidthAt(s.road,x,z)*.5+curb+gap;
        const cx=x+nx*distance,cz=z+nz*distance;
        if(cx<x0||cz<z0||cx>=x0+tile||cz>=z0+tile||!isInsideThemistocleanWall(cx,cz))continue;
        const span=rng.range(.48,1.94),depth=rng.range(.22,1.14),tone=rng.random();
        const growth=rng.range(.86,1.43),count=rng.int(3,8);
        const stones=rng.int(6,14);
        for(let j=0;j<count+stones;j++){
          const herb=j<count,[a,b]=rng.disk();
          const offset=(b+.43)*depth*(1-.46*Math.abs(a));
          const px=cx+a*span*nz+nx*offset,pz=cz-a*span*nx+nz*offset;
          const size=(herb?growth:1.12)*rng.range(.59,1.33)*(1-.46*Math.abs(a));
          const radius=(herb ? .36 : .121)*size;
          if(nearby.some(edge=>clearance(px,pz,edge)<radius+(edge===s?curb:.35))||
            isCivicOrWaterExcluded(px,pz,.66)||houses.some(h=>atEntrance(px,pz,h))||
            distToPolylineWithTangent(px,pz,ANCIENT_STREAMS.greatDrain.pts).dist<3)continue;
          // Leave space around each stem while letting the outer
          // leaves of neighbouring crowns meet over the gravel.
          const spacing=herb?.45:.69;
          if(patches.some(p=>(px-p.x)**2+(pz-p.z)**2<(spacing*(p.radius+radius))**2))continue;
          patches.push({kind:herb?'herb':'grit',x:px,z:pz,size,radius,tone,
            yaw:rng.random()*Math.PI*2,seed:rng.int(1,0x7fffffff)});
        }
      }
    }
  }
  return patches;
}

// Low spring rosettes with a folded midrib, curled tips and occasional
// standing seed stalks. Root vertices go into the soil beneath the
// transparent shoulder. The tile fitter lifts the tops to the gravel.
export function waysideHerb(rng,tone,vertex,face){
  const leaf=tone<.32?[.093,.191,.041]:tone<.78?[.13,.249,.049]:[.206,.292,.065];
  const n=rng.int(10,15),stretch=rng.range(.96,1.31),breadth=rng.range(.86,1.18);
  for(let i=0;i<n;i++){
    const outer=i/n,a=i*2.4+rng.range(-.29,.29),c=Math.cos(a),s=Math.sin(a);
    const r=(.128+.203*outer)*rng.range(.76,1.1),height=(.334-.151*outer)*stretch*rng.range(.74,1.17);
    const w=rng.range(.027,.06)*breadth,twist=rng.range(-.06,.06);
    const p=(d,h,v)=>vertex(c*d-s*v,h,s*d+c*v);
    const stem=p(.013,-.025,0),l=p(r*.43,height*.64,w),m=p(r*.61,height*.82,0);
    const right=p(r*.55,height*.57,-w),tip=p(r,height*(1-.66*outer**2),twist);
    const gain=rng.range(.78,1.22);
    face(stem,l,m,leaf,.54*gain);
    face(stem,m,right,leaf,.68*gain);
    face(l,tip,m,leaf,1.13*gain);
    face(m,tip,right,leaf,1.36*gain);
  }
  const flowers=rng.chance(.59)?rng.int(1,3):0;
  for(let i=0;i<flowers;i++){
    const h=rng.range(.346,.481)*stretch;
    const u=Math.cos(i*2.4)*(.058+.049*i),v=Math.sin(i*2.4)*(.058+.049*i);
    // Two crossed ribbons keep the neck connected to the calyx when
    // a stem turns edge-on to the camera. Bury both in the same bed.
    for(const [du,dv] of [[.009,0],[0,.009]]){
      const a=vertex(u-du,h+.006,v-dv),b=vertex(u+du,h+.006,v+dv);
      const l=vertex(-du,-.03,-dv),r=vertex(du,-.03,dv);
      face(l,r,a,leaf,.54);
      face(a,r,b,leaf,.82);
    }
    // A bent stem carries a small, tilted cup. Flower colour follows
    // the colony instead of scattering unrelated species through it.
    const petal=tone<.24?[.46,.27,.82]:tone<.65?[.97,.66,.063]:[.98,.95,.78];
    const cup=vertex(u,h,v),r=rng.range(.029,.046);
    const edge=t=>vertex(u+r*Math.cos(t),h+.016+r*.38*Math.sin(t),v+r*Math.sin(t));
    for(let j=0;j<6;j++)face(cup,edge(j*1.047),edge(j*1.047+.91),petal,rng.range(.76,1.02));
    face(vertex(u-.011,h+.008,v-.009),vertex(u+.014,h+.008,v),vertex(u-.006,h+.012,v+.011),[.98,.48,.025]);
  }
}
