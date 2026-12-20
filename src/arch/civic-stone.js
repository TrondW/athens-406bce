import {BufferAttribute} from 'three';

// Keep a full two-dimensional map even on the horizontal flags and narrow
// chamfers. Each face of a dressed block has its own vertices.
export function stoneGeometry(builder,relief=false){
  const g=builder.geometry(),{position:p,normal:n,aux}=g.attributes;
  if(relief)g.computeVertexNormals();
  const uv=new Float32Array(2*p.count),color=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    uv[i*2]=(x>y&&x>z?p.getZ(i):p.getX(i))*.5;
    uv[i*2+1]=(y>=x&&y>=z?p.getZ(i):p.getY(i))*.5;
    // Closed blocks retain one quarry tone across all faces. The bottom
    // arris takes on a faint, earthier tint near the dust line.
    const tint=aux.getZ(i)||1;
    aux.setZ(i,0); // The live stone shader reserves this channel for streaks.
    const foot=Math.max(0,1-Math.max(0,p.getY(i))/.19)*Math.min(1,1-y);
    color[i*3]=tint*(1-.095*foot);
    color[i*3+1]=tint*(1-.13*foot);
    color[i*3+2]=tint*(1-.16*foot);
  }
  g.setAttribute('uv',new BufferAttribute(uv,2));
  g.setAttribute('color',new BufferAttribute(color,3));
  return g;
}
