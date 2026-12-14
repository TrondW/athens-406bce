import {Vector3,Vector4,Uint8BufferAttribute} from 'three/webgpu';

// The height of the stall changes with terrain. Check horizontal coordinates
// and topology so a different planting cannot inherit an old occlusion field.
export function gardenSignature(g){
  let h=2166136261;
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    h=Math.imul(h^Math.round(p.getX(i)*10000),16777619);
    h=Math.imul(h^Math.round(p.getZ(i)*10000),16777619);
  }
  for(const i of g.index.array)h=Math.imul(h^i,16777619);
  return h>>>0;
}

// The back hemisphere is traced only for the thin parts of the bouquet.
// Hash the support of the mask too. Pigment and thickness can be tuned
// independently without retracing the geometry.
export function gardenReturnSignature(g){
  let h=gardenSignature(g);
  for(const t of g.attributes.tissue.array)h=Math.imul(h^(t>0?1:0),16777619);
  return h>>>0;
}

export function readGardenReturn(g,bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const n=g.attributes.position.count;
  if(bytes.length!==12+4*n||data.getUint32(0)!==0x42434b31||
    data.getUint32(4,true)!==n||data.getUint32(8,true)!==gardenReturnSignature(g))
    throw Error('Mismatched flower reverse transfer');
  g.setAttribute('reverseTransfer',new Uint8BufferAttribute(bytes.subarray(12),4,true));
}

export function readGardenSun(g,bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const n=g.attributes.position.count;
  if(bytes.length!==108+8*n||data.getUint32(0)!==0x53554e31||
    data.getUint32(4,true)!==n||data.getUint32(8,true)!==gardenSignature(g))
    throw Error('Mismatched flower contact bake');
  const directions=[];
  for(let i=0;i<8;i++){
    const offset=12+i*12;
    const sun=new Vector3(...[0,4,8].map(k=>data.getFloat32(offset+k,true)));
    if(!(Math.abs(sun.lengthSq()-1)<.0001))throw Error('Invalid sun direction');
    directions.push(sun);
  }
  for(const [i,key] of ['dawnShade','duskShade'].entries()){
    const first=108+4*n*i;
    g.setAttribute(key,new Uint8BufferAttribute(bytes.subarray(first,first+4*n),4,true));
  }
  return directions;
}

// Project onto the nearest segment of the solar arc. Blend out away from
// the sampled season and at sunset. Return weights for blocked light only.
export function gardenWeights(directions){
  const early=new Vector4(),late=new Vector4(),parts=[early,late];
  const a=new Vector3(),ab=new Vector3(),delta=new Vector3();
  return sun=>{
    let best=Infinity,index=0,t=0;
    for(let i=0;i<7;i++){
      a.copy(directions[i]);
      ab.subVectors(directions[i+1],a);
      delta.subVectors(sun,a);
      const u=Math.max(0,Math.min(1,delta.dot(ab)/Math.max(1e-9,ab.lengthSq())));
      const d=delta.addScaledVector(ab,-u).lengthSq();
      if(d<best){best=d;index=i;t=u;}
    }
    const w=Math.min(1,Math.max(0,(.045-best)/.04),Math.max(0,sun.y/.155));
    early.set(0,0,0,0);
    late.set(0,0,0,0);
    parts[index>>2].setComponent(index%4,w*(1-t));
    parts[(index+1)>>2].setComponent((index+1)%4,w*t);
    return parts;
  };
}
