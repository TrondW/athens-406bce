// Paving with a finished edge. Every paved area has a deliberate outline.
// A border row runs right round it, and the field is cut to the border.
// No slab is ever left out to follow a boundary.
//
// Model: the marble paving east of the Erechtheion's north porch, a square
// grid with straight joints inside a narrower border row (Stevens 1946,
// sizes scaled from a restoration). See docs/coordination/PAVING78.md.
// Greek masons butted square corners, with the longer run passing. Only an
// oblique corner is mitred. Nothing attests a patterned edge outdoors.

import {BufferGeometry,Float32BufferAttribute,Matrix4,Vector3} from 'three';

export const borderWidth=.60,module=[1.35,1.38],shortest=.40;

export function courtFrame(x0,z0,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return {yaw,point:(u,v)=>[x0+c*u+s*v,z0-s*u+c*v],
    local:(x,z)=>[c*(x-x0)-s*(z-z0),s*(x-x0)+c*(z-z0)]};
}
const cross=(a,b,c,d)=>(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export const area=pts=>pts.reduce((sum,[x,y],i)=>{
  const [u,v]=pts[(i+1)%pts.length];
  return sum+(x*v-y*u)/2;
},0);
export function meet(a,b,c,d){
  const t=cross(a,c,c,d)/cross(a,b,c,d);
  return lerp(a,b,t);
}
export function inside([x,y],pts){
  let odd=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,b]=pts[i],[c,d]=pts[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)odd=!odd;
  }
  return odd;
}
// Move each side inwards and meet the neighbours again.
export function inset(pts,width){
  const n=pts.length,sides=pts.map((a,i)=>{
    const b=pts[(i+1)%n],l=span(a,b),nx=-(b[1]-a[1])/l*width,ny=(b[0]-a[0])/l*width;
    return [[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny]];
  });
  return pts.map((_,i)=>{
    const [a,b]=sides[(i+n-1)%n],[c,d]=sides[i];
    return Math.abs(cross(a,b,c,d))<1e-6*span(a,b)*span(c,d)?c:meet(a,b,c,d);
  });
}

// `outline` is in world metres. Cells come back as four world corners in
// the order that faces up, plus the size of those that are still square.
export function pavedCourt({frame,outline,border=borderWidth,size=module}){
  let edge=outline.map(([x,z])=>frame.local(x,z));
  if(area(edge)<0)edge=edge.reverse();
  const n=edge.length,inner=inset(edge,border),kerb=[],field=[];
  const place=pts=>pts.map(([u,v])=>frame.point(u,v));

  const length=edge.map((a,i)=>span(a,edge[(i+1)%n]));
  // The two points where the border is divided at each corner, given for
  // the side that ends there and for the side that starts there.
  const corners=edge.map((p,i)=>{
    const h=(i+n-1)%n,a=edge[h],b=edge[(i+1)%n];
    const turn=cross(a,p,p,b)/(length[h]*length[i]);
    if(turn<.85)return {end:[p,inner[i]],start:[p,inner[i]]};
    const [from,to]=[inner[h],inner[(i+1)%n]];
    if(length[h]>=length[i]){
      const x=meet(from,inner[i],p,b);
      return {end:[p,x],start:[x,inner[i]]};
    }
    const x=meet(inner[i],to,a,p);
    return {end:[x,inner[i]],start:[p,x]};
  });
  for(let i=0;i<n;i++){
    const [a,b]=corners[i].start,[c,d]=corners[(i+1)%n].end;
    const count=Math.max(1,Math.round((span(a,c)+span(b,d))/2/size[0]));
    for(let k=0;k<count;k++)
      kerb.push(place([lerp(a,c,k/count),lerp(a,c,(k+1)/count),lerp(b,d,(k+1)/count),lerp(b,d,k/count)]));
  }

  // A joint runs through every bend of the border, so that each slab at the
  // edge is cut along one straight line.
  const bends=[...new Set(inner.map(p=>+p[1].toFixed(5)))].sort((a,b)=>a-b);
  const rows=[bends[0]];
  for(let i=1;i<bends.length;i++){
    const from=bends[i-1],gap=bends[i]-from;
    const count=Math.max(1,Math.round(gap/size[1]));
    for(let k=1;k<=count;k++)rows.push(from+gap*k/count);
  }
  const [origin]=inner.reduce((a,b)=>a[0]<b[0]?a:b);
  for(let row=0;row<rows.length-1;row++){
    const near=rows[row],far=rows[row+1],mid=(near+far)/2;
    if(far-near<1e-4)continue;
    const cuts=[];
    for(let i=0;i<n;i++){
      const [a,b]=inner[i],[c,d]=inner[(i+1)%n];
      if((b>mid)===(d>mid))continue;
      const at=v=>a+(c-a)*(v-b)/(d-b);
      cuts.push([at(near),at(far)]);
    }
    cuts.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
    for(let i=0;i<cuts.length;i+=2){
      const [left,right]=[cuts[i],cuts[i+1]];
      const lo=Math.max(...left)+shortest*size[0],hi=Math.min(...right)-shortest*size[0];
      const joints=[left];
      // Never leave a sliver. A short end joins its neighbour instead.
      for(let col=Math.ceil((lo-origin)/size[0]);origin+col*size[0]<=hi;col++)
        joints.push([origin+col*size[0],origin+col*size[0],col]);
      joints.push(right);
      for(let k=1;k<joints.length;k++){
        const a=joints[k-1],b=joints[k];
        const pts=place([[a[0],near],[b[0],near],[b[1],far],[a[1],far]]);
        const square=Math.abs(a[0]-a[1])<.004&&Math.abs(b[0]-b[1])<.004;
        const [x,z]=frame.point((a[0]+b[0]+a[1]+b[1])/4,mid);
        field.push({pts,x,z,square,row,col:a[2]??(b[2]??0)-1,yaw:frame.yaw,width:b[0]-a[0],depth:far-near});
      }
    }
  }
  return {field,kerb,outline:edge.map(([u,v])=>frame.point(u,v)),inner:place(inner)};
}

// Corners of a stone on the ground. Neighbours share them exactly, so no
// lip opens between two slabs whatever the slope.
export const slabCorners=({pts},heightAt,lift)=>pts.map(([x,z])=>[x,heightAt(x,z)+lift,z]);

// The unit slab of court-courses.js, laid on the four corners of a square
// cell. Its face is at .39 of its height.
const joint=.003;
export function slabMatrix(cell,heightAt,lift){
  const [a,b,c,d]=slabCorners(cell,heightAt,lift).map(p=>new Vector3(...p));
  const x=b.clone().add(c).sub(a).sub(d).multiplyScalar(.5),z=c.clone().add(d).sub(a).sub(b).multiplyScalar(.5);
  const y=z.clone().cross(x).normalize(),centre=a.add(b).add(c).add(d).multiplyScalar(.25).addScaledVector(y,-.39);
  x.multiplyScalar(1-joint/x.length());
  z.multiplyScalar(1-joint/z.length());
  return new Matrix4().makeBasis(x,y,z).setPosition(centre);
}

// Cut stones and border blocks in one mesh. `slab` holds the distance to
// the nearest joint and a seed for the quarry grain of each block. A
// `dressed` block is finished finer, so less silt lodges at its joints.
export function cutStones(stones,heightAt,colour){
  const pos=[],normal=[],uv=[],col=[],slab=[],index=[];
  for(const {pts,lift,drop=.36,tone=1,dressed=0} of stones){
    const n=pts.length,cx=pts.reduce((s,p)=>s+p[0],0)/n,cz=pts.reduce((s,p)=>s+p[1],0)/n;
    const turn=Math.sign(area(pts)),ring=turn>0?pts:[...pts].reverse();
    const rim=inset(ring,joint/2),lip=inset(ring,joint/2+.006);
    const reach=Math.min(...ring.map((a,i)=>{
      const b=ring[(i+1)%n];
      return Math.abs(cross(a,b,a,[cx,cz]))/span(a,b);
    }));
    const seed=[Math.abs(cx*.317+cz*.173)%1*2,Math.abs(cx*.143-cz*.467)%1*2];
    const tint=colour(cx,cz).map(v=>v*tone),first=pos.length/3;
    const put=(x,z,h,nx,ny,nz,edge)=>{
      const l=Math.hypot(nx,ny,nz);
      pos.push(x,heightAt(x,z)+h,z);normal.push(nx/l,ny/l,nz/l);
      uv.push(x*.5,z*.5);col.push(...tint);slab.push(edge,...seed);
    };
    const e=.4,sx=(heightAt(cx-e,cz)-heightAt(cx+e,cz))/(2*e),sz=(heightAt(cx,cz-e)-heightAt(cx,cz+e))/(2*e);
    put(cx,cz,lift,sx,1,sz,reach+dressed);
    for(const [x,z] of lip)put(x,z,lift,sx,1,sz,.006+dressed);
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n],l=span(a,b),nx=(b[1]-a[1])/l,nz=(a[0]-b[0])/l;
      const at=pos.length/3,j=(i+1)%n;
      index.push(first,first+1+j,first+1+i);
      for(const [p,h,ny] of [[lip[i],lift,1],[lip[j],lift,1],[rim[i],lift-.005,1],[rim[j],lift-.005,1],
        [rim[i],lift-.005,0],[rim[j],lift-.005,0],[rim[i],lift-drop,0],[rim[j],lift-drop,0]])
        put(p[0],p[1],h,nx,ny,nz,.03+dressed);
      for(const k of [0,4])index.push(at+k,at+k+1,at+k+2,at+k+1,at+k+3,at+k+2);
    }
  }
  const g=new BufferGeometry();
  for(const [name,array,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',col,3],['slab',slab,3]])
    g.setAttribute(name,new Float32BufferAttribute(array,size));
  g.setIndex(index);
  return g;
}

// Rough bedding under every stone, seen only through the joints.
export function courtBed(courts,heightAt,lift=.02){
  const pos=[],uv=[],index=[];
  for(const court of courts)for(const pts of [...court.field.map(f=>f.pts),...court.kerb]){
    const at=pos.length/3;
    for(const [x,z] of pts){pos.push(x,heightAt(x,z)+lift,z);uv.push(x*.5,z*.5)}
    index.push(at,at+2,at+1,at,at+3,at+2);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
