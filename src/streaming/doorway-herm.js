import {filterStaticInstances} from '../world/tree-batches.js';
import {BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial} from 'three/webgpu';

// The neckline and contact field in pipeline/doorway-herm.py are relative
// to the top of the shaft. Bounding-box normalization would lift the neck.
let carving;
export function loadDoorwayHerm(){
  return carving??=readCarving().catch(error=>{carving=null;throw error});
}

async function readCarving() {
  const response = await fetch('/src/data/doorway-herm.bin');
  if (!response.ok) throw Error('Doorway herm HTTP ' + response.status);
  const buffer = await response.arrayBuffer();
  const data = new DataView(buffer);
  const count = data.getUint16(4, true), faces = data.getUint16(6, true);
  const indices = 8 + count * 8;
  if (data.getUint32(0) !== 0x48524d31 || buffer.byteLength !== indices + faces * 6)
    throw Error('Invalid doorway herm');

  const position = new Float32Array(3 * count), color = new Uint8Array(3 * count);
  for (let i = 0; i < count; i++) {
    const start = 8 + i * 8;
    const contact = data.getUint16(start + 6, true);
    for (let c = 0; c < 3; c++) {
      position[3*i+c] = data.getInt16(start + c * 2, true) / 50000;
      color[3*i+c] = 255 - Math.round(contact * (.65 + .045*c));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 3, true));
  geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, indices), 1));
  geometry.computeVertexNormals();
  const material = new MeshStandardNodeMaterial({
    name: 'marble:doorway-herm', color: 0xdacbb2, roughness: .76, vertexColors: true,
  });
  const head = new Mesh(geometry, material);
  head.name = 'Doorway:herm-head';
  head.userData.sharedAsset = true;
  head.castShadow = head.receiveShadow = true;
  return head;
}

// Use the pillars themselves as the transform source, including any scale
// or slope correction. Take a snapshot before visibility filtering begins.
export async function mountHermHeads(group,shafts,seat,scale){
  const offset=new Matrix4().makeScale(scale,scale,scale).setPosition(0,seat,0);
  const matrices=Array.from({length:shafts.count},(_,i)=>{
    const m=new Matrix4();
    shafts.getMatrixAt(i,m);
    return m.multiply(offset);
  });
  try{
    const source=await loadDoorwayHerm();
    const heads=new InstancedMesh(source.geometry,source.material,matrices.length);
    heads.name='Street:herm-heads';
    heads.userData.sharedAsset=true;
    heads.castShadow=heads.userData.castShadow=shafts.castShadow;
    heads.receiveShadow=true;
    matrices.forEach((m,i)=>heads.setMatrixAt(i,m));
    filterStaticInstances(heads,.15,heads.castShadow,110,heads.castShadow);
    group.add(heads);
    return heads;
  }catch(error){
    console.warn('Street herm carving unavailable',error);
    return null;
  }
}
