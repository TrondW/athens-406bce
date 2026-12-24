import {declareFinish} from '../materials/finish.js';
import {BufferAttribute,IcosahedronGeometry,InstancedMesh,Matrix4,MeshStandardNodeMaterial} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBuilder,boxC,quadOut} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {festivalCoals} from '../arch/dionysos-court.js';
import {RNG} from '../core/rng.js';
import {wateringTrough} from './gate-shelter.js';
import {ovenSites,troughSites} from './street-supplies.js';
import {addOvenBench} from './oven-bench.js';
import {fire,fireMaterial} from '../materials/fire-kit.js';

// The top of the hearth is a level working surface. Bury the bottom
// course below the steepest downhill corner of the Tripods oven.
function hearth(){
  const m=new MeshBuilder();
  boxC(m,0,-.107,0,1.93,.765,1.93,.026);
  for(let row=0;row<2;row++){
    m.push().rotateY(row*Math.PI/2);
    const y=.422+row*.297;
    for(const side of [-1,1]){
      for(let j=-1;j<=1;j++)boxC(m,j*.64,y,.724*side,.64,.297,.47,.012);
      for(const j of [-1,1])boxC(m,j*.715,y,.244*side,.484,.297,.49,.013);
    }
    m.pop();
  }
  boxC(m,0,.938,0,2.08,.144,2.08,.019);
  return m;
}

const spring=1.185,mouth=.301;
const clay=k=>[.402*k,.151*k,.068*k];
function bakingChamber(domestic=false){
  const m=new MeshBuilder();
  // Radius, height and firing tone. Continue across the lip and down
  // inside the flue to the soot-blackened inner shell of the chamber.
  const rings=[
    [.873,1,.61],[.889,1.053,.93],[.882,spring,1.05],
    [.869,1.275,1.04],[.845,1.35,.97],[.815,1.417,1.09],
    [.79,1.461,1.01],[.768,spring+mouth,.93],[.7,1.571,.95],
    [.605,1.661,1.08],[.491,1.738,1.15],[.385,1.795,1.02],
    [.306,1.834,.9],[.249,1.876,.93],[.222,1.939,.9],
    [.197,2.211,.74],[.209,2.248,.64],[.208,2.29,.59],
    [.191,2.307,.51],[.123,2.307,.21],[.112,2.291,.09],
    [.117,2.201,.06],[.137,1.857,.036],[.19,1.758,.048],
    [.354,1.685,.074],[.489,1.603,.068],[.605,spring+mouth,.072],
    [.644,1.461,.058],[.667,1.417,.06],[.693,1.35,.064],
    [.715,1.275,.07],[.726,spring,.11],[.73,1.068,.16],[.725,1,.15],
  ];
  // A domestic shell is repeated across whole neighbourhoods. Keep
  // the springing, throat, lip and lining, thinning only the body rings.
  if(domestic){
    for(const j of [32,30,28,27,25,21,17,11,9,6,4])rings.splice(j,1);
    for(const ring of rings)if(ring[1]>2)ring[1]+=.58;
  }
  const columns=domestic?24:48;
  let previous;
  for(let j=0;j<rings.length;j++){
    const [r,y,k]=rings[j],row=[];
    const w=Math.sqrt(Math.max(0,mouth*mouth-Math.max(y-spring,0)**2));
    const cut=Math.asin(w/r);
    const [r0,y0]=rings[Math.max(0,j-1)],[r1,y1]=rings[Math.min(j+1,rings.length-1)];
    for(let i=0;i<=columns;i++){
      const a=cut+(Math.PI*2-2*cut)*i/columns;
      const hand=.005*Math.sin(a*5+2*y)+.004*Math.cos(a*3-y*7);
      const radius=r+hand;
      const x=Math.sin(a)*radius,z=Math.cos(a)*radius;
      const stain=z>0?Math.exp(-11*x*x-23*(y-1.49)**2):0;
      const tone=k*(1-stain*.72)*(1+.085*Math.sin(a*7-y*9)+.052*Math.cos(a*4+y*15));
      row.push(m.v(x,y,z-.08,Math.sin(a)*(y1-y0),r0-r1,Math.cos(a)*(y1-y0),clay(tone)));
      if(previous&&i)m.q(previous[i-1],previous[i],row[i],row[i-1]);
    }
    previous=row;
  }

  // Carry the reveal past the inner springing so there is no daylight
  // between the front arch and the curved wall, even from below.
  const rng=new RNG('oven');
  const arch=domestic?9:13;
  // Cut a shallow joint between the wedge bricks. Continue the profile
  // straight down to the deck on both sides, including its dark inner face.
  const profile=[[.294,.322,.055],[.294,.911,.094],[.294,.984,.24],
    [.309,1.004,.62],[.4,1.004,1],[.414,.989,.94],[.414,.322,.85]];
  for(let i=-1;i<=arch;i++){
    const lo=Math.max(0,Math.PI*i/arch),hi=Math.min(Math.PI,Math.PI*(i+1)/arch);
    const mid=(lo+hi)/2,out=[Math.cos(mid),Math.sin(mid),0];
    const shade=rng.range(.77,1.1)*(1-.56*Math.sin(mid)**3);
    const section=(t,recess)=>profile.map(([r,z])=>{
      const y=spring+Math.sin(lo)*r-(i<0?.187:0);
      const h=spring+Math.sin(hi)*r-(i===arch?.187:0);
      const x=r*(Math.cos(lo)*(1-t)+Math.cos(hi)*t);
      return [x,y+(h-y)*t,z-(z>.92?recess:0)];
    });
    const seam=(i<0||i===arch) ? .022 : .05;
    let prev=section(0,.005);
    for(const [t,depth,tone] of [[seam,0,.62],[1-seam,0,1],[1,.005,.62]]){
      const next=section(t,depth);
      for(let j=1;j<profile.length;j++){
        const [r,z]=profile[j-1],[s,w,light]=profile[j];
        const axis=[out[0]*(z-w),out[1]*(z-w),s-r];
        quadOut(m,prev[j-1],next[j-1],next[j],prev[j],axis,clay(shade*tone*light));
      }
      quadOut(m,prev[0],next[0],next.at(-1),prev.at(-1),[0,0,-1],clay(.092));
      prev=next;
    }
  }
  const geo=m.geometry(),attr=geo.attributes.aux;
  const rgb=new Float32Array(attr.count*3);
  for(let i=0;i<attr.count;i++)rgb.set(attr.array.subarray(i*4,i*4+3),i*3);
  geo.setAttribute('color',new BufferAttribute(rgb,3));
  return geo;
}

// Domestic ovens open towards the back of the bakery, where the bread
// can be loaded away from the display counter. The mouth projects over
// the hearth slab and the rear shell just keys into the plaster.
export function bakeryChamber(x,z,deck){
  const geometry=bakingChamber(true);
  geometry.deleteAttribute('aux');
  ensureStoneUV(geometry);
  geometry.rotateY(Math.PI).translate(x,deck-1.01,z);
  geometry.computeBoundingSphere();
  return geometry;
}

function hearthCoals(){
  // Rake the charcoal along the floor instead of leaving the brazier's
  // raised, circular bed on the slab. Tuck the cool edge under the ash.
  const {geometry,material}=festivalCoals(1.19);
  geometry.scale(.79,.84,1.29).translate(0,-.039,.204).deleteAttribute('aux');
  const cinders=new MeshBuilder(),shard=new IcosahedronGeometry(1),rng=new RNG('cinders');
  const colors=[],uv=[];
  for(let i=0;i<33;i++){
    const x=rng.range(-.25,.25),r=rng.range(.007,.032),z=rng.range(.54,.92);
    const grey=rng.range(.072,.25),heat=z<.72&&rng.next()<.3?rng.range(.12,.55):0;
    cinders.push().translate(x,1.01,z).rotateY(rng.range(-3,3)).scale(r,.46*r,1.3*r).merge(shard).pop();
    for(let j=0;j<shard.attributes.position.count;j++){
      colors.push(grey,grey*.88,grey*.77);
      uv.push(.25+.5*heat,.5);
    }
  }
  const flecks=cinders.geometry().deleteAttribute('aux');
  flecks.setAttribute('color',new BufferAttribute(new Float32Array(colors),3));
  flecks.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  return {geometry:mergeGeometries([geometry,flecks]),material};
}

export function addStreetHearths(group,ground,{stone,water,timber=stone}){
  function poses(sites){
    return sites.map(({x,z,rotY})=>new Matrix4().makeRotationY(rotY).setPosition(x,ground(x,z),z));
  }
  const ovens=poses(ovenSites),troughs=poses(troughSites);
  function batch(name,geo,mat,sites,cast=false){
    geo.deleteAttribute('aux');
    ensureStoneUV(geo);
    const mesh=new InstancedMesh(geo,mat,sites.length);
    mesh.name=name;
    sites.forEach((p,i)=>mesh.setMatrixAt(i,p));
    mesh.castShadow=mesh.userData.castShadow=cast;
    mesh.receiveShadow=true;
    mesh.instanceMatrix.needsUpdate=true;
    group.add(mesh);
  }
  const daub=declareFinish(new MeshStandardNodeMaterial({name:'pottery:oven-dome',color:0xfffdf8,roughness:.87,vertexColors:true}),{kind:'pottery'});
  const bed=hearthCoals();
  batch('street-oven-stone',hearth().geometry(),stone,ovens,true);
  batch('street-oven-dome',bakingChamber(),daub,ovens,true);
  batch('street-oven-coals',bed.geometry,bed.material,ovens);
  // The fire is raked to the back of the chamber; its smoke leaves by the vent.
  batch('street-oven-fire',mergeGeometries([fire('oven',{y:1.0,z:.18,bowl:.20}),fire('flue',{y:2.27,z:-.08,bowl:.16})]),fireMaterial(),ovens);
  addOvenBench(group,ground,timber,daub);
  const basin=new MeshBuilder(),surface=new MeshBuilder();
  wateringTrough(basin,surface);
  batch('street-trough-stone',basin.geometry(),stone,troughs,true);
  batch('street-trough-water',surface.geometry(),water,troughs);
}
