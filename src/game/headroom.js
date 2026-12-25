// What hangs over his way: a lintel, an awning's bar, a low beam. He passes under anything
// that leaves him 1.38 m, and goes down as far as it asks of him and no further.

/** The height to ask the solver for when he goes down as far as he can: it lets him pass where at least LOW-.12 m are open. */
export const LOW=1.5;
const TALL=1.76,DEPTHS=[[TALL,0],[1.69,.25],[1.61,.5],[1.49,.75],[1.38,1]]; // measured on his body, standing and walking
const inside=(c,x,z,r)=>{
  const dx=x-c.cx,dz=z-c.cz;if(c.kind==='cyl')return Math.hypot(dx,dz)<c.radius+r;
  return Math.abs(dx*c.cosR-dz*c.sinR)<c.halfW+r&&Math.abs(dx*c.sinR+dz*c.cosR)<c.halfD+r;
};
/** How deep a crouch (0 to 1) brings his head under something this high above his feet. */
export function depthFor(room){
  if(room>=TALL)return 0;
  for(let i=1;i<DEPTHS.length;i++){const [b,q]=DEPTHS[i],[a,p]=DEPTHS[i-1];if(room>=b)return p+(q-p)*(a-room)/(a-b)}
  return 1;
}
/** The lowest thing over his head from where he stands to where he will be shortly, above his feet; Infinity in the open. */
export function roomOver(world,x,z,y,vx=0,vz=0,ahead=.55,r=.24){
  if(!world)return Infinity;
  const ex=x+vx*ahead,ez=z+vz*ahead,pad=r+.05,n=Math.max(1,Math.ceil(Math.hypot(ex-x,ez-z)/.3));let room=Infinity;
  for(const c of world._collect(Math.min(x,ex)-pad,Math.max(x,ex)+pad,Math.min(z,ez)-pad,Math.max(z,ez)+pad)){
    const h=c.minY-y;if(h>=TALL||h>=room||h<LOW-.121||c.isPassable?.())continue;
    for(let i=0;i<=n;i++)if(inside(c,x+(ex-x)*i/n,z+(ez-z)*i/n,r)){room=h;break}
  }
  return room;
}
