// Broad-leaved herbs and low woody scrub in the gaps between groves.
// A cell owns a whole stand even when the outer shoots cross its edge.
import {BufferGeometry,Color,Float32BufferAttribute,Frustum,InstancedMesh,
  Matrix4,Sphere,StreamDrawUsage,Vector3} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {ANCIENT_ROADS,LONG_WALLS,distToPolylineWithTangent,isCivicOrWaterExcluded,roadWidthAt} from '../city/athens_master_plan.js';
import {nearFieldPath} from '../city/field-paths.js';
import {clearSacredWayPlants} from '../city/sacred-way.js';
import {clearCampPlants} from '../city/long-wall-camp.js';
import {atticaGround} from './attica-ground.js';
import {registerGLSelection} from './tree-batches.js';

const pitch=23,reach=88;
const walls=Object.values(LONG_WALLS);
const routes=ANCIENT_ROADS.filter(r=>r.pts.some(([x,z])=>Math.max(Math.abs(x),Math.abs(z))>960));

function sprig(){
  const rng=new RNG('Attica / phrygana'),pos=[],norm=[],rgb=[],index=[];
  for(let i=0;i<7;i++){
    const a=i*2.4+rng.range(-.31,.31),c=Math.cos(a),s=Math.sin(a);
    const spread=i/7,run=.091+.433*spread,rise=rng.range(.77,.98)*(1-.64*spread);
    function vertex(x,y,z,tone,warm,angle=a){
      pos.push(x,y,z);norm.push(Math.cos(angle)*.66,.7513,Math.sin(angle)*.66);
      rgb.push(tone*warm,tone,tone*(1-.42*(warm-1)));
      return pos.length/3-1;
    }
    // A tapered strip with one alternating node at every leaf. The
    // crossing strip keeps the stem solid when viewed along its edge.
    const stem=(t,w,d=0)=>vertex(c*(run*t+d)-s*w,rise*t-.09*(1-t),s*(run*t+d)+c*w,.31+.48*t,1.33);
    const k=stem(0,-.016);
    stem(0,.016);
    for(let j=0;j<5;j++){
      const t=.32+.165*j;
      const m=stem(t,(j%2?1:-1)*(.015-.009*t));
      index.push(m-2,m-1,m);
    }
    const cross=stem(0,0,-.012);
    stem(0,0,.012);stem(.98,0,-.006);stem(.98,0,.006);
    index.push(cross,cross+1,cross+2,cross+2,cross+1,cross+3);
    for(let j=0;j<5;j++){
      const root=k+j+2,t=.32+.165*j,angle=a+2.4*j+rng.range(-.34,.34);
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const length=rng.range(.206,.303)*(1-.38*t),w=rng.range(.133,.201)*length;
      const lift=length*(t-.21),tone=.48+.61*t,warm=j>3?1.12:.88;
      const curl=rng.range(-.33,.33),fold=rng.range(.043,.124)*length;
      // Asymmetric margins arch around the vein, then curl down to
      // a narrow tip. The petiole starts on the stem's actual vertex.
      function blade(v,side,shade){
        const across=w*(side+curl*v*v);
        const height=lift*v+length*.137*Math.sin(v*Math.PI)+fold*side;
        return vertex(pos[3*root]+dx*length*v-dz*across,pos[3*root+1]+height,
          pos[3*root+2]+dz*length*v+dx*across,tone*shade,warm,angle+side*.59);
      }
      const l=blade(.32,.79,.74),r=blade(.45,-1,.99);
      const u=blade(.64,.91,1.03),v=blade(.76,-.56,1.14),tip=blade(1,0,1.29);
      index.push(root,l,r,l,u,r,u,v,r,u,tip,v);
    }
  }
  const g=new BufferGeometry();
  for(const [name,array] of [['position',pos],['normal',norm],['color',rgb]])
    g.setAttribute(name,new Float32BufferAttribute(array,3));
  g.setIndex(index);
  return g;
}

function stand(i,j,soil,clearGround){
  const rng=new RNG('Attic pasture / '+i+'/'+j),rows=[];
  const x=(i+rng.random())*pitch,z=(j+rng.random())*pitch;
  if(Math.max(Math.abs(x),Math.abs(z))<1020)return rows;
  const ground=(u,v)=>atticaGround(u,v,soil);
  const dx=ground(x+1,z)-ground(x-1,z),dz=ground(x,z+1)-ground(x,z-1);
  const slope=.5*Math.hypot(dx,dz);
  if(!(slope<.57))return rows;
  // A patch spans at most 11 metres from its seed. Only nearby
  // routes need an individual test for every plant in the patch.
  const roads=[];
  let road;
  for(const r of routes){
    const q=distToPolylineWithTangent(x,z,r.pts);
    if(q.dist<25)roads.push(r);
    if(!road||q.dist<road.dist)road={...q,r};
  }
  const near=road.dist-roadWidthAt(road.r,x,z)*.5<35;
  const barriers=walls.filter(w=>distToPolylineWithTangent(x,z,w).dist<17);
  // Follow contours on steeper banks. On level ground, windswept
  // patches use a shared heading with a slight cross-field drift.
  const angle=(near?Math.atan2(road.tz,road.tx):slope>.06?
    Math.atan2(dx,-dz):.44*Math.sin(.028*x-.021*z)-.56)+rng.range(-.38,.38);
  const c=Math.cos(angle),s=Math.sin(angle),bend=rng.range(-2.1,2.1);
  const length=rng.range(4.5,10),width=rng.range(1.15,3.15);
  const thicket=near||slope>.09||rng.chance(.43);
  const vigor=rng.range(.83,1.35)*(thicket?1:.69);
  const count=thicket?rng.int(15,26):rng.int(7,13);
  const tint=rng.pick([0x69823f,0x55763b,0x84934c,0x567748,0x79884c]);
  for(let k=0;k<count;k++){
    const [a,b]=rng.disk(),u=a*length,v=b*width+bend*a*a;
    const px=x+c*u-s*v,pz=z+s*u+c*v;
    if(Math.max(Math.abs(px),Math.abs(pz))>3850||isCivicOrWaterExcluded(px,pz,1)||
       roads.some(r=>distToPolylineWithTangent(px,pz,r.pts).dist<2.6+.5*roadWidthAt(r,px,pz))||
       nearFieldPath(px,pz,1.6)||barriers.some(w=>distToPolylineWithTangent(px,pz,w).dist<5))continue;
    const y=ground(px,pz);
    if(!Number.isFinite(y)||y<.65)continue;
    const size=vigor*(1-.46*(a*a+b*b))*rng.range(.72,1.27);
    const tone=new Color(k%5?tint:0x99934a).multiplyScalar(rng.range(.74,1.19));
    rows.push({x:px,y,z:pz,size,rise:size*rng.range(.64,1.16),tone,yaw:rng.range(0,Math.PI*2)});
  }
  clearSacredWayPlants(rows);
  clearCampPlants(rows,.95);
  clearGround(rows,1,false);
  return rows;
}

// Keep one bounded draw buffer for the entire basin. The camera can
// rebase or teleport, so cache by absolute field coordinates.
export function pastureScrub(soil,clearGround,material){
  const mesh=new InstancedMesh(sprig(),material,1024);
  mesh.name='meadow-pasture-scrub';
  mesh.receiveShadow=true;
  mesh.userData.castShadow=false;
  mesh.boundingSphere=new Sphere(new Vector3(),5600);
  mesh.setColorAt(0,new Color());
  mesh.instanceMatrix.setUsage(StreamDrawUsage);
  mesh.instanceColor.setUsage(StreamDrawUsage);
  mesh.count=0;
  const cache=new Map(),view=new Frustum(),cameraPos=new Vector3();
  const matrix=new Matrix4(),scale=new Vector3(),bound=new Sphere(undefined,1.9);
  function select(camera,shadow,projection=camera.projectionMatrix,terrain){
    matrix.copy(mesh.matrixWorld).invert();
    cameraPos.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(matrix);
    matrix.multiplyMatrices(projection,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    view.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth);
    const cx=Math.floor(cameraPos.x/pitch),cz=Math.floor(cameraPos.z/pitch);
    let count=0;
    for(const [key,field] of cache)if(Math.abs(field.i-cx)>5||Math.abs(field.j-cz)>5)cache.delete(key);
    for(let i=cx-5;i<=cx+5&&count<mesh.instanceMatrix.count;i++)for(let j=cz-5;j<=cz+5;j++){
      // Half a cell diagonal plus the length of a trailing stand.
      if(((i+.5)*pitch-cameraPos.x)**2+((j+.5)*pitch-cameraPos.z)**2>(reach+28)**2)continue;
      const key=i*1024+j;
      if(!cache.has(key))cache.set(key,{i,j,rows:stand(i,j,soil,clearGround)});
      for(const p of cache.get(key).rows){
        bound.center.set(p.x,p.y+.42,p.z);
        const d2=bound.center.distanceToSquared(cameraPos);
        if(d2>=reach**2||!view.intersectsSphere(bound)||terrain?.occluded(bound,mesh.matrixWorld))continue;
        const growth=Math.min(1,(reach-Math.sqrt(d2))/14);
        matrix.makeRotationY(p.yaw).scale(scale.set(p.size,p.rise*growth,p.size)).setPosition(p.x,p.y,p.z);
        mesh.setMatrixAt(count,matrix);
        mesh.setColorAt(count,p.tone);
        if(++count===mesh.instanceMatrix.count)break;
      }
      if(count===mesh.instanceMatrix.count)break;
    }
    mesh.count=count;
    if(count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  registerGLSelection(mesh,select);
  mesh.onBeforeRender=(renderer,scene,camera)=>{if(!renderer?.isWebGLRenderer)select(camera)};
  return mesh;
}
