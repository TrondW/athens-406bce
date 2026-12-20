import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';

// A separate pocket forms between each pair of rafters. Leave the
// transverse hems straight where they are fastened to the timbers.
export function linenShade(width,depth,sag,slope,bays=1,drop=.22){
  const position=[],uv=[],faces=[],nx=Math.max(8,4*bays),nz=4;
  function point(u,v,y,z){
    position.push((u-.5)*width,y,z);
    uv.push(u,v);
    return position.length/3-1;
  }
  function join(near,far){
    for(let i=1;i<=nx;i++){
      faces.push(near[i-1],far[i-1],near[i],near[i],far[i-1],far[i]);
    }
  }
  let last;
  for(let j=0;j<=nz;j++){
    const row=[],v=j/nz;
    for(let i=0;i<=nx;i++){
      const u=i/nx;
      const billow=Math.abs(Math.sin(Math.PI*bays*u))*Math.sin(Math.PI*v);
      const height=(.5-v)*slope-sag*billow*(1+.09*Math.sin(23*u+4*v));
      row.push(point(u,v,height,(v-.5)*depth));
    }
    if(last)join(last,row);
    last=row;
  }
  // Duplicate the crease so a softly lit skirt does not round the
  // horizontal edge of the sail.
  const top=[],bottom=[];
  for(let i=0;i<=nx;i++){
    const u=i/nx,fold=Math.sin(Math.PI*5*u);
    top.push(point(u,.9,-slope/2,depth/2));
    bottom.push(point(u,.98,-slope/2-drop-.031*fold,depth/2+.029+.024*fold));
  }
  join(top,bottom);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(position,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

// Work in one vertical plane along the line. The tops of the linens
// follow the same piecewise curve as the cord, including at a splice.
export function hangingLinen({x0,z0,x1,z1,y}){
  const length=Math.hypot(x1-x0,z1-z0);
  const dx=(x1-x0)/length,dz=(z1-z0)/length;
  const spans=8,sag=Math.min(.23,.037*length);
  const drop=i=>4*sag*i*(spans-i)/(spans*spans);
  const position=[],uv=[],faces=[];
  function point(t,u,v,height,offset){
    const i=Math.floor(t*spans),f=t*spans-i;
    const top=y-(1-f)*drop(i)-f*drop(i+1);
    position.push(x0+dx*length*t-dz*offset,top+height,z0+dz*length*t+dx*offset);
    uv.push(u,v);
    return position.length/3-1;
  }
  function strip(row,next){
    for(let i=1;i<row.length;i++){
      faces.push(row[i-1],row[i],next[i],row[i-1],next[i],next[i-1]);
    }
  }
  function finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(position,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(faces.slice());
    g.computeVertexNormals();
    position.length=uv.length=faces.length=0;
    return g.toNonIndexed();
  }
  let last;
  for(let i=0;i<=spans;i++){
    const row=[];
    for(let j=0;j<=4;j++){
      const angle=j*Math.PI*.5;
      row.push(point(i/spans,j/4,i/spans,.016*Math.cos(angle),.016*Math.sin(angle)));
    }
    if(last)strip(last,row);
    last=row;
  }
  const rope=finish();
  for(const [centre,w,h] of [[.185,.52,.75],[.493,.72,.95],[.809,.47,.61]]){
    last=null;
    // Fold a short return over the line. The creases spread out
    // towards the free hem, away from the rail below.
    for(const [v,z,d] of [[.153,-.043,-.153],[.013,-.017,.009],[0,.011,.019],[.38,.047,-.38],[1,.085,-1]]){
      const row=[];
      for(let j=0;j<=8;j++){
        const u=j/8,t=centre+(u-.5)*w/length;
        const ripple=Math.sin(u*14+centre*8);
        const depth=z+v*(.038*ripple+.017*Math.sin(u*26-v));
        const height=(d<0?d*h:d)+v*(.018*ripple+.044*(u-.5));
        row.push(point(t,u,v,height,depth));
      }
      if(last)strip(last,row);
      last=row;
    }
  }
  return {rope,linen:finish()};
}
