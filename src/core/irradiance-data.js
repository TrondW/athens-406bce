// Portable packed runtime payload. Store radiance in half floats, terrain Y in
// the alpha channel at each receiver. Probes use RGB coefficients c, X, Y, Z.
import {DataUtils} from 'three';
export function encodeRegion(data,receivers,elevations,spp,depth){
  const input=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const fields=Array.from({length:8},(_,i)=>input.getUint32(i*4,true));
  const [magic,,w,h,nx,ny,nz]=fields;
  const pixels=w*h,probes=nx*ny*nz;
  if(magic!==0x314f5441||data.byteLength!==96+12*pixels+48*probes||receivers.length!==6*pixels||elevations.length!==nx*nz)throw Error('Invalid tracer output');
  const bin=new ArrayBuffer(104+8*pixels+32*probes);
  new Uint8Array(bin).set(data.subarray(0,96));
  new Uint32Array(bin,96,2).set([spp,depth]);
  const payload=new Uint16Array(bin,104);
  const half=x=>{if(!Number.isFinite(x))throw Error('Nonfinite bake');return DataUtils.toHalfFloat(x)};
  for(let i=0;i<pixels+4*probes;i++){
    for(let k=0;k<3;k++)payload[4*i+k]=half(input.getFloat32(96+i*12+k*4,true));
    const j=Math.floor((i-pixels)/4);
    payload[4*i+3]=half(i<pixels?receivers[6*i+1]:elevations[j%nx+Math.floor(j/(nx*ny))*nx]);
  }
  return new Uint8Array(bin);
}
export function decodeRegion(bin){
  if(bin.byteLength<104)throw Error('Truncated lighting header');
  const [magic,faces,w,h,nx,ny,nz,version]=new Uint32Array(bin,0,8);
  const [samples,bounces]=new Uint32Array(bin,96,2);
  const f=new Float32Array(bin,32,16);
  if(magic!==0x314f5441||version!==2||!w||!h||!nx||!ny||!nz||bin.byteLength!==104+8*w*h+32*nx*ny*nz||!samples||!bounces||f.slice(3,6).some(s=>!(s>0)))throw Error('Invalid lighting volume');
  return {w,h,nx,ny,nz,faces,samples,bounces,origin:f.slice(0,3),step:f.slice(3,6),sun:f.slice(6,9),
    light:new Uint16Array(bin,104,w*h*4),probes:new Uint16Array(bin,104+8*w*h)};
}
