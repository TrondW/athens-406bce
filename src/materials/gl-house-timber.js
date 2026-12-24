import {BufferAttribute, Vector3} from 'three';

// The residential archetypes merge rafters, diagonals and shutters into
// one draw. Recover the length of each rectangular face once per template,
// before any instance is turned or scaled. The normal and colour scans
// use the same chart. Leave the builder's UVs and vertex colours intact.
//
// afPlank says where a point lies on its own board: metres from the middle
// across and along, then half the width (plus 20 for each of ten tones of
// timber) and half the length. The shader rubs paint from the edges by it.
export function chartHouseTimber(geometry) {
  if(geometry.hasAttribute('afBoard'))return true;
  const {position:p}=geometry.attributes, index=geometry.index?.array;
  if(!p)return false;
  const count=index?.length??p.count;
  const chart=new BufferAttribute(new Float32Array(p.count*2),2),plank=new BufferAttribute(new Float32Array(p.count*4),4);
  const a=new Vector3(),u=new Vector3(),v=new Vector3(),c=new Vector3();
  let faces=0;
  for(let i=0;i+5<count;i+=3){
    // MeshBuilder emits A B C, A C D with four unique vertices per
    // face. Three's expanded box emits A B D, B C D. Skip fillets,
    // end plugs and curved fittings that do not match these layouts.
    const j=index?index[i]:i;
    if(index){
      if(index[i+1]!==j+1||index[i+2]!==j+2||index[i+3]!==j||
         index[i+4]!==j+2||index[i+5]!==j+3)continue;
    }else if(!a.fromBufferAttribute(p,j+1).equals(c.fromBufferAttribute(p,j+3))||
             !a.fromBufferAttribute(p,j+2).equals(c.fromBufferAttribute(p,j+5)))continue;
    a.fromBufferAttribute(p,j);
    u.fromBufferAttribute(p,j+1).sub(a);
    v.fromBufferAttribute(p,j+(index?3:2)).sub(a);
    c.fromBufferAttribute(p,j+(index?2:4)).sub(a).sub(u).sub(v);
    const w=u.length(),h=v.length();
    if(Math.min(w,h)<.0015||Math.max(w,h)<.04||Math.abs(u.dot(v))>.001*w*h||
       c.lengthSq()>1.e-8)continue;
    // The photographed fibres run in V. Give adjacent boards different
    // cuts across the log. Reserve the same U range as room furniture.
    const phase=7.92*a.x+14.15*a.y+11.17*a.z;
    const x=-5.5+.41*Math.sin(phase),y=.5+.43*Math.sin(phase*1.3);
    const across=.57*Math.min(w,h),along=.43*Math.max(w,h);
    const tone=20*Math.floor(9.99*(.5+.5*Math.sin(phase*2.9)));
    const set=(k,s,t)=>{chart.setXY(j+k,x+across*((w>h?t:s)-.5),y+along*((w>h?s:t)-.5));plank.setXYZW(j+k,w*(s-.5),h*(t-.5),w/2+tone,h/2)};
    set(0,0,0);
    set(1,1,0);
    if(index){
      set(2,1,1);
      set(3,0,1);
    }else{
      set(2,0,1);
      set(3,1,0);
      set(4,1,1);
      set(5,0,1);
    }
    faces++;
    i+=3;
  }
  if(faces){geometry.setAttribute('afBoard',chart);geometry.setAttribute('afPlank',plank)}
  return faces>0;
}
