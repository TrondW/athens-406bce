// Work on the fitted sandals, after the portrait rig narrows the stance.
// Several scans have one sole raised in the bind pose. Keep the leg lengths
// independent while sharing a local pavement gradient between the feet.
export function soleCenters(position){
  const pair=[{x:0,y:Infinity,z:0,n:0},{x:0,y:Infinity,z:0,n:0}];
  for(let i=0;i<position.count;i++){
    const p=pair[+(position.getX(i)>0)];
    p.y=Math.min(p.y,position.getY(i));
  }
  for(let i=0;i<position.count;i++){
    const p=pair[+(position.getX(i)>0)];
    if(position.getY(i)-p.y>.001)continue;
    p.x+=position.getX(i);
    p.z+=position.getZ(i);
    p.n++;
  }
  for(const p of pair){
    if(!p.n||p.y>.06)return null;
    p.x/=p.n;
    p.z/=p.n;
  }
  return pair[1].x-pair[0].x>.1?pair:null;
}

export function fitSoles(attribute,index,centers,matrix,ground){
  const [l,r]=centers,m=matrix.elements;
  function rise(x,z){
    return ground(m[12]+m[0]*x+m[8]*z,m[14]+m[2]*x+m[10]*z)-m[13]-x*m[1]-z*m[9];
  }
  const a=rise(l.x,l.z),b=rise(r.x,r.z);
  // Never aim a sandal at a wall or lean it across a step.
  const dz=(rise(0,.12)-rise(0,-.12))/.24;
  const dx=(b-a-dz*(r.z-l.z))/(r.x-l.x);
  if(Math.max(Math.abs(a),Math.abs(b))>.1||Math.hypot(dx,dz)>.36){
    attribute.setXYZW(index,0,0,0,0);
  }else{
    const at=a-dx*l.x-dz*l.z-.002;
    attribute.setXYZW(index,at-l.y*m[5],at-r.y*m[5],dx,dz);
  }
  attribute.needsUpdate=true;
}
