// The city holds some 600,000 placed copies in 2,600 batches. This grid lets a
// batch skip most of its copies with one look at a flag. All batches share the
// cells. A cell's flag says whether anything centred in it could meet the eye's
// view (1) or the sun's (2). It never rejects a copy that the full test keeps.
import {Matrix4,Sphere} from 'three';
import {sight} from './sight.js';
const SIZE=32,WIDE=24,HALF=2048,cells=new Map();
let count=1,boxes=new Float64Array(6*256),grown=0;
boxes.set([-Infinity,-Infinity,-Infinity,Infinity,Infinity,Infinity]);
// `balls` holds x, y, z and radius for each copy. Returns a cell for each.
export function gridCells(balls){
  const n=balls.length/4,out=new Uint16Array(n);
  for(let i=0;i<n;i++){
    const x=balls[4*i],y=balls[4*i+1],z=balls[4*i+2],r=balls[4*i+3],a=Math.floor(x/SIZE)+HALF,b=Math.floor(z/SIZE)+HALF;
    // Cell 0 is always tested: very wide copies, far places, odd numbers.
    if(!(r<=WIDE&&y===y&&a>=0&&b>=0&&a<2*HALF&&b<2*HALF))continue;
    const key=a*2*HALF+b;let c=cells.get(key);
    if(c===undefined){
      if(count===65535)continue;
      cells.set(key,c=count++);
      if(6*count>boxes.length){const more=new Float64Array(2*boxes.length);more.set(boxes);boxes=more}
      boxes.set([Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],6*c);
    }
    const k=6*c;
    if(x-r<boxes[k]||y-r<boxes[k+1]||z-r<boxes[k+2]||x+r>boxes[k+3]||y+r>boxes[k+4]||z+r>boxes[k+5]){
      boxes[k]=Math.min(boxes[k],x-r);boxes[k+1]=Math.min(boxes[k+1],y-r);boxes[k+2]=Math.min(boxes[k+2],z-r);
      boxes[k+3]=Math.max(boxes[k+3],x+r);boxes[k+4]=Math.max(boxes[k+4],y+r);boxes[k+5]=Math.max(boxes[k+5],z+r);
      grown++;
    }
    out[i]=c;
  }
  return out;
}
const kept=[],none={};let turn=0;
const blank=()=>({eye:new Matrix4(),sun:new Matrix4(),cast:false,grown:-1,flags:new Uint8Array(0)});
function mark(flags,planes,bit){
  // The margin covers rounding, since the copies are tested on their own.
  cell: for(let c=1;c<count;c++){
    const k=6*c;
    for(let p=0;p<24;p+=4){
      const a=planes[p],b=planes[p+1],d=planes[p+2];
      if(a*(a>0?boxes[k+3]:boxes[k])+b*(b>0?boxes[k+4]:boxes[k+1])+d*(d>0?boxes[k+5]:boxes[k+2])+planes[p+3]<-.05)continue cell;
    }
    flags[c]|=bit;
  }
}
const ball=new Sphere(),hidden=sight();
// Something a hill or a wall hides whole hides all that stands inside it, so
// one test for a cell saves one for each copy. `world` places the cells.
function hide(flags,world,filter){
  for(let c=1;c<count;c++)if(flags[c]&1){
    const k=6*c,x=boxes[k+3]-boxes[k],y=boxes[k+4]-boxes[k+1],z=boxes[k+5]-boxes[k+2];
    ball.center.set(boxes[k]+x/2,boxes[k+1]+y/2,boxes[k+2]+z/2);ball.radius=Math.sqrt(x*x+y*y+z*z)/2;
    if(hidden(filter,c,ball,world))flags[c]&=2;
  }
}
// A reflection in a stream needs nothing far away. `x` and `z` are the eye's.
function shorten(flags,reach,x,z){
  for(let c=1;c<count;c++)if(flags[c]&1){
    const k=6*c,a=Math.max(boxes[k]-x,x-boxes[k+3],0),b=Math.max(boxes[k+2]-z,z-boxes[k+5],0);
    if(a*a+b*b>reach*reach)flags[c]&=2;
  }
}
// Flags for one pair of views, given as clip matrices and their six planes.
// `limit` can add {world, filter, key} to leave out hidden cells, and
// {reach, x, z} to leave out far ones. `key` changes when the filter does.
export function gridFlags(eye,eyePlanes,sun,sunPlanes,limit=none){
  const cast=!!sun;
  for(const e of kept)if(e.grown===grown&&e.cast===cast&&e.filter===limit.filter&&e.key===limit.key&&e.reach===limit.reach&&e.eye.equals(eye)&&(!cast||e.sun.equals(sun)))return e.flags;
  const e=kept[turn]??=blank();turn=(turn+1)%8;
  if(e.flags.length<count)e.flags=new Uint8Array(count+256);else e.flags.fill(0);
  e.flags[0]=3;mark(e.flags,eyePlanes,1);if(cast)mark(e.flags,sunPlanes,2);
  if(limit.filter)hide(e.flags,limit.world,limit.filter);
  if(limit.reach)shorten(e.flags,limit.reach,limit.x,limit.z);
  e.filter=limit.filter;e.key=limit.key;e.reach=limit.reach;
  e.eye.copy(eye);if(cast)e.sun.copy(sun);e.cast=cast;e.grown=grown;
  return e.flags;
}
