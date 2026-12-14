// Dressed paving in monument-local metres. Dimensions and wear are
// interpretive. A joint belongs to both of its neighbours, including when
// either neighbour is omitted for a curb or the edge of the court.
import { BufferGeometry, Float32BufferAttribute } from 'three';

const joint=.004;
function unit(row,col){
  let h=Math.imul(row+219,0x9e3779b1)^Math.imul(col+127,0x85ebca77);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}

// Row numbers increase toward local -Z. The zero boundary is held fixed
// against the monument apron. The other courses vary within a 320 mm band.
function depth(row){
  return row*1.80+(row===0?0:(unit(row,72)-.5)*.32);
}
function seam(row,col){
  return col*2.40+(row&1)*1.20+(unit(row,81)-.5)*.48+(unit(row,col)-.5)*.64;
}
export function courtBlock(row,col){
  const start=seam(row,col),end=seam(row,col+1);
  const near=depth(row),far=depth(row+1);
  return {
    x:(start+end)*.5,z:-(near+far)*.5,
    width:end-start-joint,depth:far-near-joint,
    turn:unit(row,col+163)<.5?0:Math.PI,
  };
}

// A cut corner, a short nick and a longer spall break the otherwise
// continuous highlight. The lip rises to the original 390 mm datum.
// Build once and instance it. 84 triangles per stone, including the sides.
export function courtSlab(){
  const pos=[],uv=[],normal=[],index=[];
  // x,z, outward XZ normal and extra edge loss at the top of the bevel.
  const outline=[
    [-.5,-.492,-1,0,0],[-.5,.015,-1,0,0],[-.5,.042,-1,0,.009],
    [-.5,.054,-1,0,0],[-.5,.481,-1,0,.005],[-.488,.5,0,1,.003],
    [.494,.5,0,1,0],[.5,.492,1,0,0],[.5,-.494,1,0,0],
    [.495,-.5,0,-1,0],[-.26,-.5,0,-1,0],[-.29,-.5,0,-1,.005],
    [-.327,-.5,0,-1,0],[-.491,-.5,0,-1,0],
  ];
  const vertex=(x,y,z,nx,ny,nz)=>{
    const scale=1/Math.hypot(nx,ny,nz);
    pos.push(x,y,z);
    normal.push(nx*scale,ny*scale,nz*scale);
    uv.push(x+.5,z+.5);
  };
  const n=outline.length;
  for(const [x,z,nx,nz,chip] of outline)vertex(x-nx*(.0037+chip),.39,z-nz*(.0037+chip),0,1,0);
  for(const [x,z,nx,nz,chip] of outline)vertex(x,.386-chip*.67,z,nx,.74,nz);
  for(const [x,z,nx,nz] of outline)vertex(x,-.39,z,nx,0,nz);
  vertex(0,.39,0,0,1,0);
  vertex(0,-.39,0,0,-1,0);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    index.push(3*n,i,j,i,n+i,j,j,n+i,n+j,n+i,2*n+i,n+j,n+j,2*n+i,2*n+j,3*n+1,2*n+j,2*n+i);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);
  return g;
}
