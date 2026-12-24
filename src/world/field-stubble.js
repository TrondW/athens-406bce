import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,InstancedMesh,
  MeshStandardMaterial,Object3D} from 'three';
import {scrubShape,scrubPatch,scrubSurface} from './basin-scrub.js';
import {atticaGround} from './attica-ground.js';
import {grows} from '../plants/year.js';
import {RNG} from '../core/rng.js';
import {clearSacredWayPlants} from '../city/sacred-way.js';
import {onAcropolisWalk} from './way-grading.js';
import {peripatosMainPts} from '../city/peripatos-line.js';
import {filterStaticInstances} from './tree-batches.js';
import {PORT_FEATURES} from '../geo/port-layout.js';
import {sacredWayExtension} from '../city/survey-fortifications.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {declareRole} from '../core/roles.js';

const river=(x,z)=>Math.min(...[ANCIENT_STREAMS.ilissos,ANCIENT_STREAMS.eridanos].map(s=>distToPolylineWithTangent(x,z,s.pts).dist));

const dryness=(x,z)=>Math.min(1,river(x,z)/26);

// The worker knows the original field path, not the extension or the
// clay platform. Resolve these footprints before instancing the roots.
export function treadClearance(){
  const {pts,width,entryWidth}=sacredWayExtension;
  const x0=Math.min(...pts.map(p=>p[0]))-width,x1=Math.max(...pts.map(p=>p[0]))+width;
  const z0=Math.min(...pts.map(p=>p[1]))-width,z1=Math.max(...pts.map(p=>p[1]))+width;
  const landing=PORT_FEATURES.find(f=>f.kind==='landing');
  const [a,b]=landing.pts,c=Math.cos(landing.yaw),s=Math.sin(landing.yaw);
  const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  return (x,z,r)=>{
    const dx=x-cx,dz=z-cz;
    if(Math.abs(dx*c-dz*s)<landing.span/2+r&&Math.abs(dx*s+dz*c)<landing.width/2+r)return false;
    if(x>x1||x<x0||z>z1||z<z0)return true;
    // Match the 38 m flare in drapeRoad and allow for its irregular edge.
    const t=Math.min(1,Math.hypot(x-pts[0][0],z-pts[0][1])/38);
    const span=entryWidth+(width-entryWidth)*t*t*(3-2*t);
    return distToPolylineWithTangent(x,z,pts).dist>span/2+.13+r;
  };
}

// A tall stem and a low spreading offshoot share the same tuft.
// Short, dark lower blades give way to pale, translucent tips.
// All dimensions are local metres before the worker's seasonal scaling.
function stubbleGeometry(){
  const rng=new RNG('Attica / cut sward');
  const positions=[],normals=[],colors=[],indices=[];
  for(let i=0;i<24;i++){
    const low=i>=12,outer=low?(i-12)/12:i/12;
    const a=i*2.4+rng.range(-.28,.28),c=Math.cos(a),s=Math.sin(a);
    const width=rng.range(.009,.019),run=(.069+.29*outer)*rng.range(.72,1.17);
    const rise=(low ? .61 : 1)*(.29-.16*outer)*rng.range(.76,1.18),gain=rng.range(.79,1.24);
    function vertex(r,w,y,light){
      // Arch over rather than fanning radially from a single point.
      const sweep=.19*r*Math.sin(a*3.6)+.078*Math.max(y,0);
      positions.push(c*r-s*(w+sweep)+(low ? .087 : 0),y,s*r+c*(w+sweep));
      normals.push(c*.6,.8,s*.6);
      colors.push(gain*light,gain*light*(1.13-.12*light),gain*light*(.68+.32*light));
      return positions.length/3-1;
    }
    const root=.019*outer;
    const depth=low ? -.114 : -.043;
    const k=vertex(root,-width,depth,.25);
    vertex(root,width,depth,.25);
    if(i===0){
      // Give both faces of the stem a full-width neck at the ear.
      // Cross the two ribbons through the same centres right up to
      // the tip, so a glancing view never sees a detached grain.
      const ear=start=>{
        indices.push(start,start+1,start+2,start+2,start+1,start+3,
          start+2,start+3,start+4,start+4,start+3,start+5,start+4,start+5,start+6);
      };
      vertex(run,-.0068,rise,1.07);
      vertex(run,.0068,rise,1.19);
      vertex(run+.015,-.013,rise+.031,1.51);
      vertex(run+.015,.013,rise+.031,1.61);
      vertex(run+.042,0,rise+.065,1.38);
      ear(k);
      const across=vertex(root-.009,0,depth,.25);
      vertex(root+.009,0,depth,.25);
      vertex(run-.0068,0,rise,1.07);
      vertex(run+.0068,0,rise,1.19);
      vertex(run+.003,0,rise+.031,1.51);
      vertex(run+.027,0,rise+.031,1.61);
      vertex(run+.042,0,rise+.065,1.38);
      ear(across);
    }else if(i%3!==0){
      vertex(run,0,rise,1.37);
      indices.push(k,k+1,k+2);
    }else{
      vertex(run*.38,-width*.64,rise*.79,.97);
      vertex(run*.38,width*.64,rise*.79,1.2);
      vertex(run,0,rise*(1-.64*outer),1.42);
      indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
    }
  }
  const geo=new BufferGeometry();
  for(const [key,values] of [['position',positions],['normal',normals],['color',colors]])
    geo.setAttribute(key,new Float32BufferAttribute(values,3));
  // Stubble shares the scrub material. Its white corner preserves the
  // original vertex colours and leaves the wind-driven blades opaque.
  geo.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  geo.setIndex(indices);
  return geo;
}

// The worker owns the horizontal layout. This final pass uses the same
// house, wall and promenade reservations as the trees, and the actual
// triangles of the terrain rather than the bilinear walking surface.
export function fieldStubble(core,vacant){
  // The basin is coarser than the walking DEM. Match its triangles
  // across the overlap and on the distant stretches of both highways.
  const surface=(x,z)=>atticaGround(x,z,core);
  const geometry=stubbleGeometry(),clear=treadClearance();
  let scrub;
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.93,...scrubSurface()});
  material.name='Attic stubble';
  grows(material,'field').userData.groundFlora=material.userData.meadowWind=true;
  const pose=new Object3D(),tone=new Color();
  function plant(roots,tile){
    if(!roots.length)return;
    const accepted=[];
    for(let i=0;i<roots.length;i+=8){
      const x=roots[i],z=roots[i+1];
      // The living sward fills dry ground, so a third of the clumps suffice.
      if(roots[i+4]*7.3%1<.66*dryness(x,z))continue;
      if(!vacant(x,z,.43)||!clear(x,z,.48*roots[i+2])||onAcropolisWalk(x,z,peripatosMainPts))continue;
      const y=surface(x,z);
      // The low shore carries a moving film of water well above sea
      // level. Leave a band of wet shingle below the first beach grass.
      if(!Number.isFinite(y)||y<=.24)continue;
      // Check across the offset shoot as well as the central stalk.
      const d=.115*roots[i+2];
      if(!(Math.max(Math.abs(surface(x+d,z)-y),Math.abs(surface(x-d,z)-y),
          Math.abs(surface(x,z+d)-y),Math.abs(surface(x,z-d)-y))<d*.53))continue;
      accepted.push({i,x,y,z});
    }
    if(tile.x< -640&&tile.z< -675)clearSacredWayPlants(accepted);
    if(!accepted.length)return;
    const mesh=new InstancedMesh(geometry,material,accepted.length);
    mesh.name='field-stubble-'+tile.key;declareRole(mesh,{mirrored:false});
    mesh.position.set(tile.x,0,tile.z);
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    for(const [k,{i,x,y,z}] of accepted.entries()){
      pose.position.set(x-tile.x,y,z-tile.z);
      pose.rotation.y=roots[i+4];
      // Low cut stubble opens into taller islands of uncut grass.
      // Shade neighbouring stalks together, with a pale windward tip.
      const swell=.5+.32*Math.sin(.34*x-.47*z)+.18*Math.sin(x*.83+z*1.3);
      const growth=.88+.52*swell,cut=.24*dryness(x,z);
      pose.scale.set(roots[i+2],roots[i+3]*growth*(1-cut),roots[i+2]);
      pose.updateMatrix();
      mesh.setMatrixAt(k,pose.matrix);
      tone.fromArray(roots,i+5);
      tone.r*=1.03-.38*swell;
      tone.g*=.95+.19*swell;
      tone.b*=1-.16*swell;
      // By late August only the river banks keep green stems. Elsewhere the
      // stubble is the straw of the sward it stands in.
      const green=1-dryness(x,z);
      const straw=.62*tone.r+.66*tone.g;
      tone.r+=(straw*1.42-tone.r)*(1-green);tone.g+=(straw*1.06-tone.g)*(1-green);tone.b+=(straw*.50-tone.b)*(1-green);
      mesh.setColorAt(k,tone);
    }
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=.11;
    filterStaticInstances(mesh,.11,false,20);
    if(Math.max(Math.abs(tile.x),Math.abs(tile.z))>1110){
      scrub??=scrubShape();
      const patch=scrubPatch(scrub,material,tile,accepted,vacant);
      if(patch){
        mesh.add(patch);
        mesh.addEventListener('dispose',()=>patch.dispose());
      }
    }
    return mesh;
  }
  return {plant,dispose(){material.map.dispose();material.dispose();geometry.dispose();scrub?.dispose()}};
}
