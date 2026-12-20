// The two additional shapes share the sculpt's topology. Positions are in
// tenths of a millimetre, using the same grounded +Z-forward frame as walkers.
import { BufferGeometry, Float32BufferAttribute, Color } from 'three/webgpu';

// The WebGL bridge reads the same live channels as the node materials.
// Keep them outside userData so they are never serialized with the scene.
export const doveAnimation=new WeakMap();

export function doveGeometry(buffer) {
  const data=new DataView(buffer);
  if(buffer.byteLength<8 || data.getUint32(0)!==0x444f5631) throw Error('Invalid rock dove');
  const count=data.getUint16(4,true), faces=data.getUint16(6,true);
  if(!count||!faces||buffer.byteLength!==8+count*24+faces*6)throw Error('Incomplete rock dove');
  const index=new Uint16Array(buffer,8+count*24);
  if(index.some(i=>i>=count))throw Error('Invalid dove triangle');
  const g=new BufferGeometry();
  const rest=[],feed=[],flight=[],normal=[],paint=[];
  for(let i=0;i<count;i++){
    const offset=8+i*24;
    for(let k=0;k<3;k++){
      const p=data.getInt16(offset+2*k,true);
      rest.push(p*.0001);
      feed.push((data.getInt16(offset+6+2*k,true)-p)*.0001);
      flight.push((data.getInt16(offset+12+2*k,true)-p)*.0001);
      normal.push(data.getInt8(offset+18+k)/127);
      paint.push((data.getUint8(offset+21+k)/255)**2.2);
    }
  }
  for(const [key,array] of Object.entries({position:rest,feed,flight,normal,color:paint})){
    g.setAttribute(key,new Float32BufferAttribute(array,3));
  }
  g.setIndex(Array.from(index));
  g.computeBoundingSphere();
  return g;
}

// Broad coverts and individually tapered primary feathers. The wrist trails
// the shoulder in the downstroke. The folded feathers are on the body mesh.
export function flightFeathers() {
  const pos=[],rgb=[],index=[];
  const color=new Color();
  for(const side of [-1,1]){
    const rows=[[.014,-.065,.089],[.079,-.087,.085],[.146,-.074,.07],[.212,-.056,.046]];
    for(let j=0;j<rows.length;j++){
      const [x,lo,hi]=rows[j];
      const i=pos.length/3;
      for(let k=0;k<=6;k++){
        const t=k/6;
        pos.push(side*x,.127+Math.sin(t*Math.PI)*.014,lo+(hi-lo)*t);
        color.setHex(k<1?0x34394a:k===2?0x424455:0x89909a).toArray(rgb,rgb.length);
        if(k && j)index.push(i+k-8,i+k-7,i+k,i+k-8,i+k,i+k-1);
      }
    }
    for(let j=0;j<10;j++){
      const t=j/9, i=pos.length/3;
      for(let k=0;k<=4;k++){
        const s=k/4, w=(1-.89*s**3)*.014;
        const x=.14+s*(.119+.08*Math.sin(t*2.43));
        const z=.057-.115*t-s*(.025+.068*t);
        color.setHex(k<2?0x606678:k===4?0x272b36:0x393e50);
        for(const edge of [-1,1]){
          pos.push(side*x,.133-.012*s*s+.002*Math.sin(Math.PI*s)+.00035*j,z+edge*w);
          color.toArray(rgb,rgb.length);
        }
        if(k){
          const a=i+2*k;
          index.push(a-2,a-1,a,a-1,a+1,a);
        }
      }
    }
  }
  const wing=new BufferGeometry();
  wing.setAttribute('position',new Float32BufferAttribute(pos,3));
  wing.setAttribute('color',new Float32BufferAttribute(rgb,3));
  wing.setIndex(index);
  wing.computeVertexNormals();
  wing.computeBoundingSphere();
  return wing;
}

// Nearest to the angular velocity maximum at take-off. Approach the landing
// site with forward speed until the last beat, then flare before touching down.
export function glide(t) {
  return t*(1.24-.24*t);
}
