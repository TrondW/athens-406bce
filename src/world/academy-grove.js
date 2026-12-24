// The grove of the Academy. Kimon turned a dry, waterless place into a grove
// with running water, clear tracks and shaded walks (Plutarch, Kimon 13.7).
// Aristophanes names its olives, white poplar, elm and plane (Clouds 1005-1008);
// the olives were sacred. The rows, the glades between them and the course of
// the runnel are conjectural.
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,queryNearestRoad} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {RNG} from '../core/rng.js';
import {fbmPatch} from '../plants/patches.js';

const road=ANCIENT_ROADS.find(r=>r.id==='academy_road').pts,[A,B]=road.slice(-2);
const L=Math.hypot(B[0]-A[0],B[1]-A[1]),d=[(B[0]-A[0])/L,(B[1]-A[1])/L];
/** Metres along the last reach of the road, and to its right. */
export const grovePoint=(s,o)=>[A[0]+d[0]*s-d[1]*o,A[1]+d[1]*s+d[0]*o];
export const runnel=[[70,15],[110,16.4],[150,14.6],[195,16],[240,14.2],[282,15.4],[300,20]].map(p=>grovePoint(...p));

/** Rows along the road and a loose grove behind them. `taken` are trees that stand already. */
export function academyTrees(taken=[]){
  const out=[],rng=new RNG('Academy grove');
  const free=(x,z,gap)=>queryNearestRoad(x,z).clearance>2.6&&distToPolylineWithTangent(x,z,runnel).dist>2.2&&
    ![...taken,...out].some(t=>Math.hypot(t.x-x,t.z-z)<gap);
  const add=(x,z,gap,wide)=>{const h=rng.random(),k=rng.range(.88,1.18);if(free(x,z,gap))out.push({x,z,kind:h<wide?'plane':h<.5+wide/2?'oliveA':'oliveB',scale:k})};
  for(let s=0;s<L+4;s+=11.5)for(const side of [-1,1])add(...grovePoint(s+rng.range(-1.2,1.2),side*(10+rng.range(-.7,.7))),7.5,.86);
  for(let s=60;s<350;s+=12)for(let o=-100;o<=100;o+=12){
    const [x,z]=grovePoint(s+rng.range(-3.4,3.4),o+rng.range(-3.4,3.4)),open=fbmPatch(x*.021+4,z*.021-9);
    // Open glades for the runners, and the plot of the gymnasium itself.
    if(Math.abs(o)<17&&s<L+6||open<.44||Math.abs(x+1680)<34&&Math.abs(z+2225)<30)continue;
    add(x,z,8.4,.62);
  }
  return out;
}

// Planes in the gaps between the grave plots, on the road from the Dipylon.
// Shade on this road is conjectural; the state tombs lined it (Thucydides 2.34;
// Pausanias 1.29). No trunk stands on a plot or on the way to one.
export function tombPlanes(taken=[]){
  const out=[],rng=new RNG('Dipylon planes'),pts=ANCIENT_ROADS.find(r=>r.id==='demosion_sema').pts,[[x,z],[u,v]]=pts;
  const l=Math.hypot(u-x,v-z),a=(u-x)/l,b=(v-z)/l,last=[-1e3,-1e3];
  for(let s=34;s<l-3;s+=2)for(const side of [0,1]){
    if(s-last[side]<24)continue;
    for(const o of [10.6,11.6,12.8,14.2]){
      const d=side?o:-o,px=x+a*s-b*d,pz=z+b*s+a*d;
      if(queryNearestRoad(px,pz).clearance<2.6||touchesBurialPlot(px,pz,1.5)||[...taken,...out].some(t=>Math.hypot(t.x-px,t.z-pz)<7))continue;
      out.push({x:px,z:pz,kind:'plane',scale:rng.range(.66,.84)});last[side]=s+rng.range(-3,5);break;
    }
  }
  return out;
}

/** A stone-edged runnel beside the shaded walk. */
export const academyRunnel=surface=>stoneRunnel(surface,runnel,'academy-runnel',new RNG('Academy runnel'));
/** Water along a line of points between two rows of set stones. */
export function stoneRunnel(surface,runnel,name,rng){
  const group=new Group(),rows=[],stones=[];group.name=name;
  for(let i=1;i<runnel.length;i++){
    const [x,z]=runnel[i-1],[u,v]=runnel[i],n=Math.ceil(Math.hypot(u-x,v-z)/1.1);
    for(let j=0;j<n;j++)rows.push([x+(u-x)*j/n,z+(v-z)*j/n]);
  }
  const position=[],normal=[],index=[],bed=[];let fall=Infinity;
  rows.forEach(([x,z],i)=>{
    const [a,b]=rows[Math.max(0,i-1)],[e,f]=rows[Math.min(rows.length-1,i+1)],l=Math.hypot(e-a,f-b),nx=-(f-b)/l,nz=(e-a)/l,y=surface(x,z)+.035;
    for(const s of [-.23,.23]){position.push(x+nx*s,y,z+nz*s);normal.push(0,1,0)}
    if(i){const k=2*i;index.push(k-2,k-1,k,k,k-1,k+1)}
    bed.push([[-.25,.25].map(s=>[x+nx*s,y-.016,z+nz*s]),rng.range(.82,1.1)]);
    for(const s of [-.34,.34]){
      if(rng.chance(.08))continue;
      const g=new BoxGeometry(rng.range(.18,.25),.72,rng.range(.86,1.06)).toNonIndexed();g.deleteAttribute('uv');
      const t=rng.range(.80,1.08),c=[];for(let k=0;k<g.attributes.position.count;k++)c.push(.42*t,.37*t,.285*t);
      g.setAttribute('color',new Float32BufferAttribute(c,3));
      g.rotateY(Math.atan2(e-a,f-b)+rng.range(-.03,.03));g.translate(x+nx*s,y-.295+rng.range(-.012,.018),z+nz*s);stones.push(g);
    }
  });
  // Silt and small stones on the bed: the water over it is clear.
  {const p=[],c=[];for(let i=1;i<bed.length;i++){const [[a,b],s]=bed[i-1],[[d,e],t]=bed[i];for(const [q,k] of [[a,s],[b,s],[d,t],[d,t],[b,s],[e,t]]){p.push(...q);c.push(.165*k,.135*k,.088*k)}}
    const b=new BufferGeometry();b.setAttribute('position',new Float32BufferAttribute(p,3));b.setAttribute('color',new Float32BufferAttribute(c,3));b.computeVertexNormals();stones.push(b)}
  const g=new BufferGeometry();g.setIndex(index);
  g.setAttribute('position',new Float32BufferAttribute(position,3));g.setAttribute('normal',new Float32BufferAttribute(normal,3));
  const wet=new MeshStandardMaterial({color:0x1d2a22,roughness:.24,envMapIntensity:.55});wet.name='runnel-water';declareFinish(wet,{kind:'plain',water:'trough'});
  const poros=new MeshStandardMaterial({vertexColors:true,roughness:.93});poros.name='runnel-poros-stone';declareFinish(poros,{kind:'stone',tinted:true});
  const water=new Mesh(g,wet),edge=new Mesh(mergeGeometries(stones),poros);stones.forEach(q=>q.dispose());
  water.name=name+':water';edge.name=name+':kerbs';
  for(const m of [water,edge]){declareRole(m,{mirrored:false});m.receiveShadow=true;m.userData.castShadow=false;m.userData.streetDetailMaxDist=160;group.add(m)}
  return group;
}
