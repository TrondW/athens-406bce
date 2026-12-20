import {BufferAttribute,Matrix4} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {RNG} from '../core/rng.js';

// A short paved landing where the upper path reaches the Tripods apron.
// The hill falls across the route more than along it. Carry that fall
// through the joints and leave the lower cart road on compacted earth.
export function tripodsLanding(ground){
  const blocks=new MeshBuilder(),rng=new RNG('peripatos-landing');
  const d=Math.hypot(26,12),s=-26/d,c=12/d;
  const point=(u,v)=>[218+u*c+v*s,62-u*s+v*c];
  const level=(u,v)=>ground(...point(u,v));
  function flag(left,right,start,end,lift){
    const u=.5*(left+right),v=.5*(start+end);
    const [x,z]=point(u,v),y=level(u,v)+lift;
    const cross=(level(right,v)-level(left,v))/(right-left);
    const run=.42*(level(u,end)-level(u,start))/(end-start);
    const pose=new Matrix4().set(
      c,0,s,x, cross,1,run,y, -s,0,c,z, 0,0,0,1,
    );
    blocks.push().apply(pose);
    boxC(blocks,0,-.115,0,right-left-.003,.23,end-start-.003,rng.range(.006,.011));
    blocks.pop();
  }
  // Stop before the sloping apron skirt, including the outer drain edge.
  const rows=[1.21,1.73,2.29,2.83,3.37,4.01,4.48,4.98];
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    const edge=-1.14+rng.range(-.068,.103);
    const seams=i%2?[edge,-.42,.57,1.42]:[edge,-.72,.13,1.02,1.42];
    for(let k=1;k<seams.length-1;k++)seams[k]+=rng.range(-.09,.09);
    const lift=i===1||i===rows.length-1 ? .119 : .129;
    for(let k=1;k<seams.length;k++)
      flag(seams[k-1],seams[k],a,b,lift+rng.range(-.003,.003));
    // A shallow runnel receives water from the downhill ends of the flags.
    flag(1.42,1.63,a,b,.113);
    flag(1.63,1.76,a,b,lift+.021);
  }
  const geo=blocks.geometry();
  const {position}=geo.attributes,uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)-218,z=position.getZ(i)-62;
    uv[i*2]=.5*(x*c-z*s);
    uv[i*2+1]=.5*(x*s+z*c);
  }
  geo.setAttribute('uv',new BufferAttribute(uv,2));
  geo.deleteAttribute('aux');
  return geo.toNonIndexed();
}
