// Low grass between the taller oats, trees and washes. The patches
// follow contours parallel to each channel or travelled way. Tussocks
// taper in size towards the broken edges of each patch.
import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Group,
  InstancedMesh,MeshStandardMaterial,Object3D} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,CIVIC_EXCLUSIONS,LONG_WALLS,THEMISTOCLEAN_WALL_RING,
  distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {agraiAbutment} from '../city/agrai.js';
import {campRow,cookSite} from '../city/long-wall-camp.js';
import {atticaGround} from './attica-ground.js';
import {agraiTufts} from './agrai-verge.js';
import {agraiApproach,nearItonianOffering} from './field-reserves.js';
import {filterStaticInstances} from './tree-batches.js';
import {pastureScrub} from './pasture-scrub.js';
import {vitex,vitexMaterial} from './vitex.js';
import {caperBush} from './field-flowers.js';

const roads=Object.fromEntries(ANCIENT_ROADS.map(r=>[r.id,r]));
// The bend at which a road passes through the city wall.
const gateStation=id=>roads[id].pts.findIndex(p=>THEMISTOCLEAN_WALL_RING.includes(p));
const {eridanos,ilissos}=ANCIENT_STREAMS;
const distance=(x,z,pts)=>distToPolylineWithTangent(x,z,pts).dist;
// Parallel to the footpath between the tents and the main road. The
// path widens into a bare yard beside the hearths and the entrances.
const campPath={pts:[[-1196.68,523.19],[-1222.32,538.91],[-1238.56,549.5],[-1255.46,552.73],[-1272.2,567.14]],width:3.2};
// Anchor the grass to the east bank and temple bend. New branches
// uphill of the river must not move the meadow onto the approach.
const agraiStart=roads.olympieion_road.pts.findIndex(([x])=>x>=735);
const agraiEnd=roads.olympieion_road.pts.findIndex(([x])=>x>=789);
const sites=[
  // First and last route stations, distance from the edge, patch density.
  {name:'lyceum',route:roads.lyceum_road,start:gateStation('lyceum_road'),end:gateStation('lyceum_road')+2,reach:167,spread:16,density:.69},
  {name:'dromos',route:roads.demosion_sema,start:0,end:1,reach:180,spread:7,density:.52},
  {name:'eridanos',route:eridanos,start:23,end:28,spread:11,density:.56},
  {name:'ilissos',route:ilissos,start:2,end:4,reach:261,spread:23,density:.84},
  {name:'agrai',route:roads.olympieion_road,start:agraiStart,end:agraiEnd,spread:9,density:.94},
  {name:'peiraic',route:roads.peiraic_road,start:0,end:2,spread:30,density:.87},
  {name:'itonian',route:roads.phaleron_road,start:8,end:9,reach:64,spread:19,density:.91},
  {name:'long-walls',route:campPath,start:0,end:4,spread:14,density:.54},
];

// A tuft has short, recurved outer stems and a few distinct seed heads.
// Geometry is shared between all districts. Instancing adds seasonal
// colour, scale, and a common lean within each patch.
function tuft(blades=22){
  const random=new RNG('summer stubble'),positions=[],colours=[],normals=[],indices=[];
  for(let i=0;i<blades;i++){
    const angle=i*2.4,c=Math.cos(angle),s=Math.sin(angle);
    const outer=i/blades,foot=.036*outer,run=.052+.34*outer;
    const height=random.range(.29,.48)*(1-.71*outer);
    const width=random.range(.008,.018)*(blades<22?1.32:1),tone=random.range(.78,1.13);
    function vertex(r,w,h,tint){
      positions.push(c*r-s*w,h,s*r+c*w);
      const v=tint*tone;
      colours.push(v,tint*v*.35+.66*v,.51*v+.48*tint*v);
      const u=.35+.28*outer;
      normals.push(c*u,Math.sqrt(1-u*u),s*u);
      return positions.length/3-1;
    }
    const k=vertex(foot,-width,-.066,.31);
    vertex(foot,width,-.066,.31);
    vertex(foot+run*.36,-width*.69,height*.64,.78);
    vertex(foot+run*.36,width*.69,height*.64,.91);
    vertex(foot+run,0,height*(1-.54*outer**3),1.18);
    indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
    if(i<3){
      vertex(foot+run+.018,-.014,height+.037,1.21);
      vertex(foot+run+.018,.014,height+.041,1.32);
      vertex(foot+run+.051,0,height+.09,1.4);
      indices.push(k+4,k+5,k+6,k+5,k+6,k+7);
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new Float32BufferAttribute(colours,3));
  geo.setIndex(indices);
  return geo;
}

function meadow({name,route,start,end,spread,density,reach=Infinity},soil){
  const random=new RNG('dry grass/'+name),poses=[];
  const water=route===ilissos||route===eridanos;
  const gate=name==='peiraic'||name==='itonian'||name==='lyceum';
  const burial=name==='eridanos'||name==='dromos';
  const {pts,width}=route;
  const clear=(x,z)=>{
    if(distance(x,z,pts)<width*.5+(water?1.58:1.36))return false;
    if(burial&&touchesBurialPlot(x,z,.73))return false;
    if(name==='eridanos'&&distance(x,z,roads.sacred_way.pts)<5.11)return false;
    if(name==='peiraic'&&distance(x,z,LONG_WALLS.north)<6)return false;
    if(name==='itonian'&&distance(x,z,ilissos.pts)<6)return false;
    if(route===campPath){
      if(distance(x,z,LONG_WALLS.south)<6||distance(x,z,roads.piraeus_highway.pts)<7)return false;
      if(Math.hypot(x-cookSite.x,z-cookSite.z)<2.4)return false;
      if(campRow.some(t=>Math.hypot(x-t.x,z-t.z)<5.4*t.scale))return false;
    }
    if(name==='agrai'||name==='ilissos'){
      if(agraiAbutment(x,z,.7)||distance(x,z,ilissos.pts)<6||
          distance(x,z,roads.olympieion_road.pts)<4.36)return false;
      // Preserve the temple podium, staircase and the upper bank path.
      if(agraiApproach(x,z))return false;
      if(name==='ilissos'&&x<646&&z<480&&Math.abs(distance(x,z,pts)-13)<1.47)return false;
    }
    return (!gate&&!burial)||distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist>8;
  };
  for(let j=start;j<end&&reach>0;j++){
    const [x,z]=pts[j],[u,v]=pts[j+1];
    const length=Math.hypot(u-x,v-z),c=(u-x)/length,s=(v-z)/length;
    const span=Math.min(length,reach);
    reach-=length;
    for(let k=0;k<span*density;k++){
      const d=random.range(gate?Math.min(11,span):0,span),side=random.sign();
      const offset=1.6+spread*random.random()**1.65;
      const wet=water&&offset<6.8;
      const tint=wet?random.pick([0x579044,0x688e41,0x89964c]):
        random.pick([0xb79b60,0xad985c,0xbca66b,0x958545,0x827b3e]);
      const scale=random.range(.56,1.23),run=random.range(1.45,4.65);
      // A tall stand carries a distinct crop of seed heads over the
      // stubble. Let the stems reach further on damp ground without
      // enlarging the footprint at the edge of the path.
      const crown=((scale-.56)/.67)**2;
      const rise=.94+(wet ? .72 : .57)*crown;
      const count=random.int(11,28),wind=random.range(-.17,.21);
      for(let i=0;i<count;i++){
        const [a,b]=random.disk();
        const along=d+a*run,across=side*(width/2+offset)+b*run*.36+a*.51;
        const px=x+c*along-s*across,pz=z+s*along+c*across;
        if(!clear(px,pz))continue;
        const y=atticaGround(px,pz,soil);
        if(!Number.isFinite(y))continue;
        const size=scale*(1-.46*(a*a+b*b))*random.range(.69,1.14);
        poses.push({x:px,y,z:pz,size,rise:rise*size*random.range(.69,1.16),wind,
          yaw:random.random()*Math.PI*2,tint,gain:random.range(.74,1.17)});
      }
    }
  }
  if(name==='agrai')agraiTufts(poses,soil);
  if(name==='itonian')return poses.filter(p=>!nearItonianOffering(p.x,p.z));
  return poses;
}

// Outside the hand-fitted bend, carry the same chaste tree in broken
// stands along the bank. Phaedrus 229–230 supports the association of
// plants, not the coordinates of a particular conversation or grove.
export function ilissosThickets(soil,clearGround){
  const patches=[],{pts,width}=ilissos;
  for(let j=1;j<=5;j++){
    const [a,b]=pts[j-1],[u,v]=pts[j];
    const length=Math.hypot(u-a,v-b),c=(u-a)/length,s=(v-b)/length;
    for(const sign of [-1,1]){
      const rng=new RNG('vitex/river/'+j+'/'+sign);
      for(let d=rng.range(3,17);d<length;d+=rng.range(18,57)){
        const depth=sign*rng.range(7.2,9.4);
        const n=rng.int(1,3);
        for(let i=0;i<n;i++){
          const along=d+3.1*i+rng.range(-.21,.21),across=depth+rng.range(-.58,.58);
          const x=a+c*along-s*across,z=b+s*along+c*across;
          const size=rng.range(.89,1.46),yaw=rng.random()*Math.PI*2;
          const rise=size*rng.range(.87,1.34),gain=rng.range(.75,1.18);
          if(x>474&&x<668||agraiAbutment(x,z,2)||agraiApproach(x,z))continue;
          if(distance(x,z,pts)<width*.5+2.4||distance(x,z,THEMISTOCLEAN_WALL_RING)<8)continue;
          if(CIVIC_EXCLUSIONS.some(p=>((x-p.cx)/(p.rx+2))**2+((z-p.cz)/(p.rz+2))**2<1))continue;
          if(patches.some(p=>Math.hypot(p.x-x,p.z-z)<2.56))continue;
          const y=atticaGround(x,z,soil);
          if(!Number.isFinite(y)||y<=0)continue;
          patches.push({x,y,z,yaw,size,rise,gain,wind:0,tint:0xd9e8d2});
        }
      }
    }
  }
  clearGround(patches,1.35,false);
  return patches;
}

export function summerMeadows(soil,clearGround,groves,capers){
  const group=new Group(),geometry=tuft(),pose=new Object3D(),tone=new Color();
  const material=new MeshStandardMaterial({side:DoubleSide,roughness:.94,vertexColors:true});
  material.name='summer-meadow';
  grows(declareFinish(material,{kind:'leaf'}),'grass');
  material.userData.groundFlora=true;
  function stand(name,patches,tufts,reach,surface=material){
    if(!patches.length)return;
    const mesh=new InstancedMesh(tufts,surface,patches.length);
    mesh.name='meadow-'+name;
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=110;
    for(const [i,p] of patches.entries()){
      pose.position.set(p.x,p.y,p.z);
      pose.rotation.set(p.wind,p.yaw,.07);
      pose.scale.set(p.size,p.rise,p.size);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tone.setHex(p.tint).multiplyScalar(p.gain));
    }
    mesh.computeBoundingSphere();
    filterStaticInstances(mesh,.06,false,reach);
    group.add(mesh);
  }
  for(const site of sites){
    const patches=meadow(site,soil);
    clearGround?.(patches,.08,false);
    stand(site.name,patches,geometry,59);
  }
  if(groves?.size){
    // Broken swathes use a sparser, broader tuft which stays legible
    // further upslope and shares one geometry across all the groves.
    const oats=tuft(10);
    for(const [key,patches] of groves)stand('grove-'+key,patches,oats,85);
  }
  if(clearGround){
    group.add(pastureScrub(soil,clearGround,material));
    const bank=ilissosThickets(soil,clearGround);
    if(bank.length)stand('ilissos-vitex',bank,vitex('vitex/river'),93,vitexMaterial(material));
  }
  if(capers?.length)stand('caper',capers,caperBush(),66);
  return group;
}
