// The coarse and fine terrain grids span every camera frustum in the city.
// Partition their index lists only, preserving the global positions, UVs,
// smoothed normals, shoreline cuts and render order on both sides of a seam.
import {Box3, BufferGeometry, Mesh, Sphere, Vector3} from 'three/webgpu';

export function terrainTiles(mesh,segments,across=4){
  const g=mesh.geometry;
  const base=(segments+1)**2,refined=g.userData.refinedTerrainVertices??0;
  if(!Number.isInteger(segments/across)||!g.index||
    g.attributes.position.count!==base+refined||g.index.count%6!==0)
    throw Error('Expected an indexed square heightfield with paired triangles');
  const slots=Array.from({length:across**2},()=>({ids:[],box:new Box3()}));
  const points=g.attributes.position,index=g.index.array,p=new Vector3();
  const stride=segments+1,step=segments/across;
  for(let i=0;i<index.length;i+=6){
    const k=index[i];
    // Refined basin quads keep the coarse grid's UVs. Their appended
    // vertex IDs no longer encode the location of their parent tile.
    const u=k<base?Math.floor(k%stride/step):Math.floor(g.attributes.uv.getX(k)*across);
    const v=k<base?Math.floor(k/stride/step):Math.floor(g.attributes.uv.getY(k)*across);
    const bucket=slots[u+across*v];
    for(let j=0;j<6;j++){
      const vertex=index[i+j];
      bucket.ids.push(vertex);
      if(j!==3&&j!==4)bucket.box.expandByPoint(p.fromBufferAttribute(points,vertex));
    }
  }
  const result=[];
  for(const [i,{ids,box}] of slots.entries()){
    if(!ids.length)continue;
    const tile=new BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))tile.setAttribute(name,attr);
    tile.setIndex(ids);
    tile.boundingBox=box;
    tile.boundingSphere=box.getBoundingSphere(new Sphere());
    const part=new Mesh(tile,mesh.material);
    part.name=mesh.name+'-'+i;
    part.renderOrder=mesh.renderOrder;
    part.castShadow=mesh.castShadow;
    part.receiveShadow=mesh.receiveShadow;
    part.userData={...mesh.userData,castShadow:mesh.castShadow,receiveShadow:mesh.receiveShadow};
    result.push(part);
  }
  return result;
}
