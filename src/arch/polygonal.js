// Polygonal masonry: each stone is the ground nearest to its seed, so every
// joint is shared by the two stones that meet in it.

// Keep the side of a line a*s+b*y<=c.
export function clip(poly,a,d,c){
  const out=[];
  poly.forEach((p,i)=>{
    const q=poly[(i+1)%poly.length],u=a*p[0]+d*p[1]-c,v=a*q[0]+d*q[1]-c;
    if(u<=0)out.push(p);
    if(u*v<0)out.push([p[0]+(q[0]-p[0])*u/(u-v),p[1]+(q[1]-p[1])*u/(u-v)]);
  });
  return out;
}

// Seeds in staggered rows over a wall `total` long.
export function polygonSeeds(random,total,rows,step,rise){
  const seeds=[];
  for(let r=-1;r<rows;r++)for(let k=-1;k<=total/step+1;k++)
    seeds.push([(k+(r&1?.5:0)+.62*(random()-.5))*step,(r+.5+.6*(random()-.5))*rise]);
  return seeds;
}

// The stone of one seed between the foot and `limit`, a line [slope, height].
export function polygonCell(seeds,[s,y],total,[slope,height],joint=.003){
  let poly=[[Math.max(0,s-.9),0],[Math.min(total,s+.9),0],[Math.min(total,s+.9),height+2],[Math.max(0,s-.9),height+2]];
  if(poly[1][0]<=poly[0][0])return null;
  poly=clip(poly,-slope,1,height);
  for(const [u,v] of seeds){
    const dx=u-s,dy=v-y,l=Math.hypot(dx,dy);
    if(l<.001||l>1.6)continue;
    poly=clip(poly,dx/l,dy/l,(dx*(u+s)+dy*(v+y))/2/l-joint);
    if(poly.length<3)return null;
  }
  return poly;
}
