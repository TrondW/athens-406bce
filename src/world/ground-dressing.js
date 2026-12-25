import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import {untrodden} from '../city/trodden.js';
import {solidWithin} from './solid-ground.js';
import {BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group,
  InstancedMesh, Mesh, MeshStandardMaterial, Object3D} from 'three';
import {RNG} from '../core/rng.js';
import {buildGroundTile, TILE} from './ground-dressing-plan.js';
import {filterStaticInstances} from './tree-batches.js';
import {fieldStubble} from './field-stubble.js';
import {insideTown} from '../geo/port-town.js';
import {nearTilledLand,onTilledLand} from './tilled-land.js';
import {basinFields} from './basin-fields.js';
import {tideline} from './foreshore.js';
import {vergeSurface} from './ground-dressing-edges.js';
import {southTread} from './civic-ground.js';
import {southGround} from './south-terraces.js';
import {underRoof} from '../city/roofed-rooms.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {declareRole} from '../core/roles.js';

// The DEM is bilinear and finer than the visible terrain. On a slope
// they can differ by far more than the thickness of a potsherd. The
// terrain tiles all share the original vertex buffer and split each
// grid square on its NE–SW diagonal. Sample that exact pair of faces.
export function terrainSurface(points, fallback) {
  // The south side of the Agora has soil of its own laid over this grid.
  if(points?.southLaid){const grid=drawnGrid(points,fallback);return (x,z)=>southGround(x,z,grid(x,z))}
  return drawnGrid(points,fallback);
}
function drawnGrid(points, fallback) {
  if (!points) return fallback;
  const patch=points.corePatch,n=patch?.stride??Math.sqrt(points.count);
  const local=patch?drawnGrid(new BufferAttribute(points.array.subarray(3*patch.offset,
    patch.count?3*(patch.offset+patch.count):points.array.length),3),fallback):null;
  const x0=points.getX(0), z0=points.getZ(0);
  const step=points.getX(1)-x0;
  if (!Number.isInteger(n) || !(step>0)) return fallback;
  return (x,z)=>{
    if(local&&x>=patch.x0&&z>=patch.z0&&x<patch.x0+patch.width&&z<patch.z0+patch.width)
      return local(x,z);
    const fx=(x-x0)/step, fz=(z-z0)/step;
    const i=Math.floor(fx), j=Math.floor(fz);
    if(i<0 || j<0 || i>=n-1 || j>=n-1)return fallback(x,z);
    const t=fx-i, u=fz-j, a=i+j*n;
    // The Acropolis cliff sculpt shifts a few steep faces horizontally.
    // They are no longer a regular grid. Leave them bare.
    const ax=x0+i*step, az=z0+j*step;
    if(points.getX(a)!==ax || points.getZ(a)!==az ||
       points.getX(a+1)!==ax+step || points.getZ(a+1)!==az ||
       points.getX(a+n)!==ax || points.getZ(a+n)!==az+step ||
       points.getX(a+n+1)!==ax+step || points.getZ(a+n+1)!==az+step)return NaN;
    const b=points.getY(a+1),c=points.getY(a+n);
    if(t+u<=1)return (1-t-u)*points.getY(a)+b*t+c*u;
    return (t+u-1)*points.getY(a+n+1)+b*(1-u)+c*(1-t);
  };
}

// Fit the tiny local mesh to the face beneath it. Any appreciable change
// of level means a threshold, stair or curb. Discard the whole piece.
export function seatGroundTile({points,colours,anchors,firstHerb=Infinity}, {surface,soil,heightAt,walkableHeightAt,collisionWorld,swept}, x0,z0) {
  let read=0,write=0;
  const crowns=[];
  for(let i=0;i<anchors.length;i+=3) {
    const x=anchors[i],z=anchors[i+1],end=anchors[i+2];
    const start=read;
    read=end;
    if(swept?.(x,z)||i>=3*firstHerb&&solidWithin(x,z,.06))continue;
    const y=surface(x,z), ground=heightAt(x,z);
    if(!Number.isFinite(y) || y<=0 || Math.abs(y-ground)>.18)continue;
    const r=.1;
    const xl=surface(x-r,z),xr=surface(x+r,z),zl=surface(x,z-r),zr=surface(x,z+r);
    const dx=(xr-xl)/(2*r),dz=(zr-zl)/(2*r);
    if(!(Math.hypot(dx,dz)<.4) || Math.abs(xr+xl-2*y)>.006 || Math.abs(zr+zl-2*y)>.006)continue;
    const path=walkableHeightAt(x,z,'wheel');
    if(!Number.isFinite(path) || Math.abs(ground-path)>.035)continue;
    const blocked=collisionWorld?.resolveCapsule(x,z,y,.23,.44);
    // A passing cart must never leave a permanent gap in a drift.
    if(blocked?.hitCount && !blocked.hitTag?.startsWith('traffic:'))continue;
    // The shoulder fades to transparent. Keep leaf litter and flat
    // fragments on the earth. Let a larger chip or tuft break through
    // the ribbon, but always bed its lower rim in the actual terrain.
    const depth=soil?y-soil(x,z):0;
    let low=0;
    if(depth>0)for(let j=start+1;j<end;j+=3)low=Math.min(low,points[j]);
    const before=write;
    for(let j=start;j<end;j+=3){
      const u=points[j],h=points[j+1],v=points[j+2];
      const level=depth>0&&(low>-.003||h<=0)?soil(x+u,z+v):y+u*dx+v*dz;
      // A tip can cross into the sculpted, irregular cliff grid even
      // when the centre still has a supported sample.
      if(!Number.isFinite(level)){write=before;break}
      points[write]=x-x0+u;
      points[write+1]=level+h;
      points[write+2]=z-z0+v;
      write+=3;
    }
    if(write>before&&before<start)colours.copyWithin(before,start,end);
    if(write>before&&i>=3*firstHerb)crowns.push({start:before,end:write,x:x-x0,z:z-z0});
  }
  if(!write)return null;
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(points.subarray(0,write),3));
  geometry.setAttribute('color',new BufferAttribute(colours.subarray(0,write),3));
  geometry.computeVertexNormals();
  if(crowns.length){
    const first=crowns[0].start/3;
    if(first)geometry.addGroup(0,first,0);
    geometry.addGroup(first,write/3-first,1);
    // Light the crown as a whole so the reverse faces of thin leaves
    // still receive skylight through the surrounding foliage.
    const n=geometry.attributes.normal;
    for(const crown of crowns)for(let i=crown.start;i<crown.end;i+=3){
      const x=points[i]-crown.x,z=points[i+2]-crown.z;
      const inv=1/Math.hypot(x,.19,z);
      n.setXYZ(i/3,x*inv,.19*inv,z*inv);
    }
  }
  geometry.computeBoundingSphere();
  return geometry;
}

// A tuft has upright wiry leaves and broader, lower blades that bend
// away from the crown. Share the shape across every occupied street
// tile, keeping only the wind phase, colour and proportions per root.
function springShape(){
  const rng=new RNG('Kerb grass'),p=[],n=[],rgb=[],faces=[];
  for(let i=0;i<20;i++){
    const a=i*2.4+rng.range(-.34,.34),c=Math.cos(a),s=Math.sin(a);
    const outer=(i%10)/10,span=(.118+.295*outer)*rng.range(.82,1.04);
    const rise=(.354-.188*outer)*rng.range(.84,1.12);
    const width=rng.range(.007,.014)+.007*outer,gain=rng.range(.76,1.19);
    const k=p.length/3,twist=rng.range(-.072,.072);
    function shoot(r,w,h,light){
      p.push(c*r-s*w,h,s*r+c*w);
      n.push(.6*c,.8,.6*s);
      rgb.push(gain*light*(.75+.29*light),gain*light,gain*light*.87);
    }
    shoot(.046*outer,-width,-.061,.32);
    shoot(.046*outer,width,-.061,.32);
    if(i%2===0&&i!==10){
      // Spread the bend of an outer blade over the last two thirds
      // of its length. Turn one edge toward the sun as it narrows.
      const arc=outer>.5;
      const elbow=arc?.31:.45;
      shoot(span*elbow,twist*.23-width*.81,rise*.66,.84);
      shoot(span*elbow,twist*.23+width*.81,rise*.68,1.05);
      faces.push(k,k+1,k+2,k+2,k+1,k+3);
      if(arc){
        shoot(span*.66,twist*.55-width*.54,rise*.87,1.1);
        shoot(span*.66,twist*.55+width*.42,rise*.81,1.27);
        faces.push(k+2,k+3,k+4,k+4,k+3,k+5);
      }
      const j=arc?k+4:k+2;
      shoot(span,twist,rise*(1-.54*outer**2),1.43);
      faces.push(j,j+1,j+2);
    }else if(i===10){
      // Narrow stalk with a bowed straw-coloured seed head. Its tip
      // uses the same wind phase as the surrounding green blades.
      const ear=start=>{
        for(let j=4;j<=6;j++)rgb[3*(start+j)]*=2.14;
        faces.push(start,start+1,start+2,start+2,start+1,start+3,
          start+2,start+3,start+4,start+4,start+3,start+5,start+4,start+5,start+6);
      };
      shoot(.066,-.0068,.366,.95);
      shoot(.066,.0068,.366,1.05);
      shoot(.087,-.009,.407,1.54);
      shoot(.087,.009,.407,1.58);
      shoot(.116,0,.443,1.51);
      ear(k);
      shoot(-.009,0,-.061,.32);
      shoot(.009,0,-.061,.32);
      shoot(.0592,0,.366,.95);
      shoot(.0728,0,.366,1.05);
      shoot(.078,0,.407,1.54);
      shoot(.096,0,.407,1.58);
      shoot(.116,0,.443,1.51);
      ear(k+7);
    }else{
      shoot(span,twist,rise,1.4);
      faces.push(k,k+1,k+2);
    }
  }
  const geometry=new BufferGeometry();
  for(const [key,data] of [['position',p],['normal',n],['color',rgb]])
    geometry.setAttribute(key,new Float32BufferAttribute(data,3));
  geometry.setIndex(faces);
  return geometry;
}

export function springVerge({soil,heightAt,walkableHeightAt,collisionWorld,swept},vacant){
  const shape=springShape(),pose=new Object3D(),tone=new Color();
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.94});
  material.name='Athens street grass';grows(declareFinish(material,{kind:'leaf'}),'grass');
  material.userData.groundFlora=material.userData.meadowWind=true;
  function plant(roots,tile){
    const accepted=[];
    for(let i=0;i<roots.length;i+=8){
      const x=roots[i],z=roots[i+1],radius=.44*roots[i+2];
      if(swept?.(x,z)||solidWithin(x,z,.06)||!vacant(x,z,radius))continue;
      // The verge ribbon may be translucent. Grow from the actual
      // soil face under it, never from the raised walking surface.
      const y=soil(x,z),ground=heightAt(x,z);
      if(!(y>0&&Math.abs(ground-y)<.18&&Math.abs(ground-walkableHeightAt(x,z,'wheel'))<.035))continue;
      const d=.12;
      if(!(Math.max(Math.abs(soil(x+d,z)-y),Math.abs(soil(x-d,z)-y),
        Math.abs(soil(x,z+d)-y),Math.abs(soil(x,z-d)-y))<d*.5))continue;
      const blocked=collisionWorld?.resolveCapsule(x,z,y,radius,.48);
      if(blocked?.hitCount&&!blocked.hitTag?.startsWith('traffic:'))continue;
      accepted.push(i,y);
    }
    if(!accepted.length)return;
    const mesh=new InstancedMesh(shape,material,accepted.length/2);
    mesh.name='street-grass-'+tile.key;declareRole(mesh,{mirrored:false});
    mesh.position.set(tile.x,0,tile.z);
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    for(let j=0;j<accepted.length;j+=2){
      const i=accepted[j];
      pose.position.set(roots[i]-tile.x,accepted[j+1],roots[i+1]-tile.z);
      pose.rotation.y=roots[i+4];
      pose.scale.set(roots[i+2],roots[i+3],roots[i+2]);
      pose.updateMatrix();
      mesh.setMatrixAt(j/2,pose.matrix);
      mesh.setColorAt(j/2,tone.fromArray(roots,i+5));
    }
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=.31;
    filterStaticInstances(mesh,.31,false,20);
    return mesh;
  }
  return {plant,dispose(){shape.dispose();material.dispose()}};
}

export function createGroundDressing({root,heightAt,walkableHeightAt=heightAt,collisionWorld,entries=[],seed=406,vacant,contacts}) {
  // No crop or stubble within the streets of Piraeus.
  const open=vacant;
  vacant=open&&((x,z,...rest)=>!insideTown(x,z)&&untrodden(x,z)>.6&&open(x,z,...rest));
  const layer=new Group();
  layer.name='roadside-drifts';
  root.add(layer);
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.88});
  material.name='roadside-fragments';
  const herbs=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.9});
  herbs.name='Wayside flowers';
  grows(herbs,'field-flowers').userData.groundFlora=true;
  const positions=root.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position;
  const soil=terrainSurface(positions,heightAt);
  const verge=root.getObjectByName('athens-road-moss-verges');
  const samples={heightAt,walkableHeightAt,collisionWorld,soil,surface:vergeSurface(verge,soil)};
  const footings=root.getObjectByName('athens-406bce-neighborhoods')?.userData.footings;
  contacts?.collect(root.getObjectByName('neighborhoods:terrace-margins'));
  if(footings){
    const {data,width}=approachTexture().image,scale=width/planSpan;
    samples.swept=(x,z)=>{
      const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
      return col>=0&&col<width&&row>=0&&row<width&&data[2*(col+row*width)+1]>13;
    };
  }
  // Nothing grows on the beaten floors of the excavated houses.
  const swept=samples.swept;
  samples.swept=(x,z)=>underRoof(x,z)||southTread(x,z)>.5||untrodden(x,z)<.5||!!swept?.(x,z);
  const grass=vacant?fieldStubble(soil,(x,z,r)=>!samples.swept?.(x,z)&&!onTilledLand(x,z,1)&&vacant(x,z,r)):null;
  const spring=vacant&&(footings||verge)?springVerge(samples,vacant):null;
  const fields=vacant?basinFields(new Group(),soil,(x,z,r)=>!nearTilledLand(x,z,4)&&vacant(x,z,r)):null;
  if(fields)layer.add(fields.layer);
  const houses=entries.map(({spec:{x,z,rotY,w,d,archetype}})=>({x,z,rotY,w,d,archetype}));
  const tiles=new Map();
  let worker,active,timer,disposed=false,queue=[],lastX=Infinity,lastZ=Infinity;

  function finish(data) {
    if(disposed || !active)return;
    const job=active;
    active=null;
    // The walker may have teleported while this tile was being built.
    if(tiles.get(job.key)===job) {
      const geometry=seatGroundTile(data,samples,job.x,job.z);
      const shore=tideline(job);
      if(shore){
        const mesh=job.shore=new Mesh(shore,material);
        mesh.name='foreshore-'+job.key;
        mesh.position.set(job.x,0,job.z);
        mesh.receiveShadow=true;
        layer.add(mesh);
      }
      if(geometry) {
        const mesh=job.mesh=new Mesh(geometry,geometry.groups.length?[material,herbs]:material);
        mesh.name='roadside-'+job.key;declareRole(mesh,{mirrored:false});
        mesh.position.set(job.x,0,job.z);
        mesh.receiveShadow=true;
        layer.add(mesh);
      }
      if(spring&&data.spring.length){
        job.spring=spring.plant(data.spring,job);
        if(job.spring)layer.add(job.spring);
      }
      if(grass){
        job.field=grass.plant(data.stubble,job);
        if(job.field)layer.add(job.field);
      }
      contacts?.add(job);
    }
    pump();
  }

  function fallback() {
    clearTimeout(timer);
    worker?.terminate();
    worker=null;
    // If module workers are blocked, spread the same jobs over tasks
    // rather than blocking the first frame with a complete neighbourhood.
    if(active && !disposed)timer=setTimeout(()=>finish(buildGroundTile(active)),0);
  }

  function pump(){
    if(disposed || active || !queue.length)return;
    active=queue.shift();
    if(!worker)return fallback();
    try { worker.postMessage(active) } catch { fallback() }
  }
  if(typeof Worker!=='undefined') {
    try {
      worker=new Worker(new URL('./ground-dressing-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=event=>finish(event.data);
      worker.onerror=event=>{event.preventDefault(); fallback()};
    } catch { fallback() }
  }

  function release(tile) {
    if(tile.spring){
      layer.remove(tile.spring);
      tile.spring.dispose();
    }
    if(tile.shore){
      layer.remove(tile.shore);
      tile.shore.geometry.dispose();
    }
    if(tile.field) {
      layer.remove(tile.field);
      tile.field.dispose();
    }
    if(tile.mesh) {
      layer.remove(tile.mesh);
      tile.mesh.geometry.dispose();
    }
    tiles.delete(tile.key);
  }
  function update(x,z) {
    if(disposed || !Number.isFinite(x) || !Number.isFinite(z) || (x-lastX)**2+(z-lastZ)**2<9)return;
    lastX=x; lastZ=z;
    fields?.update(x,z);
    const dist=tile=>(tile.x-x)**2+(tile.z-z)**2;
    // Keep an extra ring behind the camera to avoid churn on reversals.
    for(const tile of tiles.values()){
      if(dist(tile)>49**2)release(tile);
      // The vertex shader fades blades by 20 m. Keep a tile diagonal
      // and the three-metre update interval before culling the draw.
      else {
        if(tile.field)tile.field.visible=dist(tile)<38**2;
        if(tile.spring)tile.spring.visible=dist(tile)<38**2;
      }
    }
    contacts?.move(x,z,tiles.values());
    queue=queue.filter(tile=>tiles.has(tile.key));
    const cx=Math.floor(x/TILE),cz=Math.floor(z/TILE);
    for(let ix=cx-2;ix<=cx+2;ix++)for(let iz=cz-2;iz<=cz+2;iz++){
      const key=ix+','+iz;
      if(tiles.has(key))continue;
      const tile={ix,iz,key,x:(ix+.5)*TILE,z:(iz+.5)*TILE,seed,houses,stubble:!!grass};
      if(dist(tile)>38**2)continue;
      tile.edges=!!(footings||verge);
      tile.footings=footings?.filter(b=>Math.abs(b.cx-tile.x)<30&&Math.abs(b.cz-tile.z)<30);
      tiles.set(key,tile);
      queue.push(tile);
    }
    queue.sort((a,b)=>dist(a)-dist(b));
    pump();
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    clearTimeout(timer);
    worker?.terminate();
    for(const tile of tiles.values())release(tile);
    queue.length=0;
    root.remove(layer);
    spring?.dispose();
    grass?.dispose();
    fields?.dispose();
    material.dispose();
    herbs.dispose();
  }
  return {update,dispose};
}
