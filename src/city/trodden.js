// Ground kept bare by feet: gate courts, work yards, tent doors, stalls.
// Whoever sets something down registers the place, and the grass and weeds
// (grass-ground.js, ground-dressing.js) thin out towards it.
const size=16,cells=new Map(),key=(i,j)=>i*65536+j;
export function tread(x,z,r){
  for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++){
    const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(x,z,r);
  }
}
// 1 where nobody walks, 0 on the bare middle.
export function untrodden(x,z){
  const list=cells.get(key(Math.floor(x/size),Math.floor(z/size)));if(!list)return 1;
  let left=1;
  for(let i=0;i<list.length;i+=3){
    const a=x-list[i],b=z-list[i+1],r=list[i+2],d=Math.hypot(a,b)/r+.10*Math.sin(a*1.3+b*.7)+.07*Math.sin(b*2.3-a*.9);
    if(d<1){const t=Math.max(0,(d-.62)/.38);left=Math.min(left,t*t)}
  }
  return left;
}
