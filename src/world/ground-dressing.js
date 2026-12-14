import {BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial} from 'three';
import {buildGroundTile, TILE} from './ground-dressing-plan.js';

// The DEM is bilinear and finer than the visible terrain. On a slope
// they can differ by far more than the thickness of a potsherd. The
// terrain tiles all share the original vertex buffer and split each
// grid square on its NE–SW diagonal. Sample that exact pair of faces.
export function terrainSurface(points, fallback) {
  if (!points) return fallback;
  const n = Math.sqrt(points.count);
  const x0=points.getX(0), z0=points.getZ(0);
  const step=points.getX(1)-x0;
  if (!Number.isInteger(n) || !(step>0)) return fallback;
  return (x,z)=>{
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
export function seatGroundTile({points,colours,anchors}, {surface,heightAt,walkableHeightAt,collisionWorld}, x0,z0) {
  let read=0,write=0;
  for(let i=0;i<anchors.length;i+=3) {
    const x=anchors[i],z=anchors[i+1],end=anchors[i+2];
    const start=read;
    read=end;
    const y=surface(x,z), ground=heightAt(x,z);
    if(!Number.isFinite(y) || y<=0 || Math.abs(y-ground)>.18)continue;
    const r=.1;
    const xl=surface(x-r,z),xr=surface(x+r,z),zl=surface(x,z-r),zr=surface(x,z+r);
    const dx=(xr-xl)/(2*r),dz=(zr-zl)/(2*r);
    if(!(Math.hypot(dx,dz)<.4) || Math.abs(xr+xl-2*y)>.006 || Math.abs(zr+zl-2*y)>.006)continue;
    const path=walkableHeightAt(x,z);
    if(!Number.isFinite(path) || Math.abs(ground-path)>.035)continue;
    const blocked=collisionWorld?.resolveCapsule(x,z,y,.23,.44);
    // A passing cart must never leave a permanent gap in a drift.
    if(blocked?.hitCount && !blocked.hitTag?.startsWith('traffic:'))continue;
    for(let j=start;j<end;j+=3){
      const u=points[j],v=points[j+2];
      points[write]=x-x0+u;
      points[write+1]=y+points[j+1]+u*dx+v*dz;
      points[write+2]=z-z0+v;
      write+=3;
    }
    if(write<end)colours.copyWithin(write-(end-start),start,end);
  }
  if(!write)return null;
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(points.subarray(0,write),3));
  geometry.setAttribute('color',new BufferAttribute(colours.subarray(0,write),3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createGroundDressing({root,heightAt,walkableHeightAt=heightAt,collisionWorld,entries=[],seed=406}) {
  const layer=new Group();
  layer.name='roadside-drifts';
  root.add(layer);
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.88});
  material.name='roadside-fragments';
  const positions=root.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position;
  const samples={heightAt,walkableHeightAt,collisionWorld,surface:terrainSurface(positions,heightAt)};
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
      if(geometry) {
        const mesh=job.mesh=new Mesh(geometry,material);
        mesh.name='roadside-'+job.key;
        mesh.position.set(job.x,0,job.z);
        mesh.receiveShadow=true;
        layer.add(mesh);
      }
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
    if(tile.mesh) {
      layer.remove(tile.mesh);
      tile.mesh.geometry.dispose();
    }
    tiles.delete(tile.key);
  }
  function update(x,z) {
    if(disposed || !Number.isFinite(x) || !Number.isFinite(z) || (x-lastX)**2+(z-lastZ)**2<9)return;
    lastX=x; lastZ=z;
    const dist=tile=>(tile.x-x)**2+(tile.z-z)**2;
    // Keep an extra ring behind the camera to avoid churn on reversals.
    for(const tile of tiles.values())if(dist(tile)>49**2)release(tile);
    queue=queue.filter(tile=>tiles.has(tile.key));
    const cx=Math.floor(x/TILE),cz=Math.floor(z/TILE);
    for(let ix=cx-2;ix<=cx+2;ix++)for(let iz=cz-2;iz<=cz+2;iz++){
      const key=ix+','+iz;
      if(tiles.has(key))continue;
      const tile={ix,iz,key,x:(ix+.5)*TILE,z:(iz+.5)*TILE,seed,houses};
      if(dist(tile)>38**2)continue;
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
    material.dispose();
  }
  return {update,dispose};
}
