// A wool band tied to a festival cord. Integrate a unit tangent down
// the centreline so a deeper fold does not stretch a short band.
import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three/webgpu';
const {sin,cos,PI}=Math;
const rows=40, width=9;
export function fillet(root,cord,length,dye){
  const p=root.clone(),axis=cord.clone().normalize();
  const phase=2.8*sin(7.1*root.x+2.2*root.z);
  const half=.056+.011*sin(phase*1.75);
  const step=length/rows;
  const points=[],tones=[],uv=[],index=[];
  const warp=new Vector3(),weft=new Vector3(),front=new Vector3();
  const base=new Color(dye),thread=new Color(0xe4b577);
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    const a=phase+6.3*t, b=2.1*phase-8.2*t;
    warp.set(.13*sin(a)+.064*cos(b),-1,.14+.31*sin(a+1.2)+.074*cos(2*b)).normalize();
    if(j)p.addScaledVector(warp,step);
    const spread=1-.77*Math.exp(-t*22);
    const twist=(.53*sin(a)+.51*sin(b*.71))*spread;
    weft.copy(axis).addScaledVector(warp,-axis.dot(warp)).normalize().applyAxisAngle(warp,twist);
    front.crossVectors(weft,warp);
    for(let i=0;i<width;i++){
      const u=2*i/(width-1)-1;
      const crease=sin(u*4.6+1.3*sin(a))*.098+u*u*.17*cos(b);
      const q=p.clone().addScaledVector(weft,u*spread*half)
        .addScaledVector(front,crease*half)
        .addScaledVector(warp,j===rows?.0035*sin(11*u+phase):0);
      points.push(q.x,q.y,q.z);
      // Two fine woven stripes, folded selvedges and a darkened knot.
      const stripe=j===33||j===36;
      const color=base.clone().lerp(thread,stripe?.93:Math.abs(u)===1?.26:.018)
        .multiplyScalar((.72+.28*spread)*(.954+.041*sin(29*u+a)+.035*cos(j*2.1)));
      tones.push(color.r,color.g,color.b);
      uv.push(0,t*t*length*.81);
      if(j<rows&&i<width-1){
        const n=j*width+i;
        index.push(n,n+1,n+width,n+width,n+1,n+width+1);
      }
    }
  }
  const g=new BufferGeometry();
  for(const [name,values,size] of [['position',points,3],['color',tones,3],['uv',uv,2]]){
    g.setAttribute(name,new Float32BufferAttribute(values,size));
  }
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
