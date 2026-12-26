// Fences, wells, tools and straw for farms and gardens, built with small-kit.
// Metres, ground at y = 0, linear colours. Forms known from vases and texts are
// named where they occur; proportions are invented.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {shade,tones} from './great-grove.js';
import {hewnVessel} from './hewn-vessel.js';

const {wood,pale,reed,clay,stone,lime,hemp}=tones,bark=[.205,.142,.088],willow=[.25,.165,.085],thorn=[.165,.120,.080],dead=[.27,.185,.095],soot=[.03,.027,.024];
export const straw=[.56,.42,.19],grain=[.52,.33,.12],dung=[.115,.078,.045],linen=[.50,.44,.33],fleece=[.62,.56,.45];
export const PIECE=2.0;

/** Let loose things follow the slope: every point rises with the ground under it. */
export function drape(g,ground,[x,z],yaw=0){
  const p=g.attributes.position,c=Math.cos(yaw),s=Math.sin(yaw),y=ground(x,z);
  for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i);p.setY(i,p.getY(i)+ground(x+c*a+s*b,z-s*a+c*b)-y)}
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}
/** Turn any geometry into a plain one with a colour of its own for each vertex. */
export function painted(g,colour){
  const q=g.index?g.toNonIndexed():g,n=q.attributes.position.count,a=new Float32Array(3*n),p=q.attributes.position;
  for(const name of Object.keys(q.attributes))if(!['position','normal'].includes(name))q.deleteAttribute(name);
  for(let i=0;i<n;i++)a.set(typeof colour==='function'?colour(p.getX(i),p.getY(i),p.getZ(i),i):colour,3*i);
  q.setAttribute('color',new T.BufferAttribute(a,3));return q;
}
// Woven hurdle, two metres long: hazel stakes with split withies between them.
export function hurdle(k,{far=false,h=.95}={}){
  const {rng}=k,n=far?3:7,y=far?5:13;
  for(let i=0;i<n;i++){const x=-1+2*i/(n-1);k.rod([x,-.3,0],[x+rng.range(-.03,.03),h+rng.range(.02,.16),rng.range(-.02,.02)],far?.034:.021,bark,far?4:6,.014)}
  for(let j=0;j<y;j++){
    const Y=.05+(h-.10)*j/(y-1),c=shade(willow,rng.range(.7,1.25));
    if(far)k.box(2.04,.15,.035,c,[0,Y,0]);
    else k.cord(Array.from({length:13},(_,i)=>[-1.04+2.08*i/12,Y+rng.range(-.012,.012),(i%2?1:-1)*(j%2?1:-1)*.026]),rng.range(.011,.017),c,24,4);
  }
}
// A fold's fence, two metres of it: thorn branches heaped between stakes.
// Eumaios crowns his yard with wild pear and sets oak stakes round it (Odyssey 14.10-12).
export function brushFence(k,{far=false}={}){
  const {rng}=k;
  for(let i=0;i<3;i++){const x=-.75+.72*i+rng.range(-.16,.16),z=i%2?.17:-.17;k.rod([x,-.35,z],[x+rng.range(-.12,.12),rng.range(.85,1.32),z*.7+rng.range(-.08,.08)],rng.range(.022,.036),bark,far?4:7,.02)}
  for(let i=0;i<(far?34:100);i++){
    const t=rng.random(),x=rng.range(-1.05,1.05),y=.06+.95*t,a=rng.range(-.95,.95),l=rng.range(.40,.85)*(far?1.4:1),z=rng.range(-.2,.2)*(1.2-.5*t),s=rng.sign(),c=shade(i%4?thorn:dead,rng.range(.7,1.3));
    const p=[x-s*l*.5,Math.max(.02,y-.5*l*Math.sin(Math.abs(a))),z],q=[x+s*l*.5,y+.5*l*Math.sin(Math.abs(a))+.06,z+rng.range(-.16,.16)],w=far?.024:rng.range(.006,.015);
    k.rod(p,q,w,c,far?3:5,w*.35);
    if(!far)for(let j=0;j<3;j++){const e=.25+.2*j,o=p.map((v,n)=>v+(q[n]-v)*e),d=[rng.range(-.16,.16)+s*.09,rng.range(.02,.20),rng.range(-.17,.17)];k.rod(o,o.map((v,n)=>v+d[n]),.0055,c,3,.0015);
      if(j%2)k.ball(.019,shade(dead,rng.range(.7,1.4)),o.map((v,n)=>v+d[n]*.8),[1.5,.35,1],[a,j,s],0)}
  }
  if(!far)for(let i=0;i<3;i++)k.ball(.022,fleece,[rng.range(-.9,.9),rng.range(.35,.75),rng.range(-.2,.2)],[1.3,1,.7],[i,i,0],0);
}
const ringStones=(k,blockStone,r,y,n,s)=>{for(let i=0;i<n;i++){const a=i/n*6.283;k.add(blockStone(k.rng),shade(stone,k.rng.range(.72,1.1)),[r*Math.cos(a),y,r*Math.sin(a)],[0,-a,0],s,.05)}};
/** Mouth of a draw well: one drum with grooves worn by the rope. */
export function wellHead(k,blockStone){
  ringStones(k,blockStone,.98,.02,17,[.17,.09,.20]);
  const g=new T.LatheGeometry([[.36,-.6],[.36,.1],[.40,.66],[.47,.70],[.56,.68],[.575,.60],[.52,.52],[.50,.12],[.55,.06],[.56,-.1]].map(p=>new T.Vector2(...p)),48),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i);if(y>.6)p.setY(i,y-.035*[.3,.9,1.6,3.4,4.6,5.5].reduce((m,e)=>Math.max(m,1-Math.min(1,Math.abs(((a-e+9.42)%6.283)-3.1416)/.09)),0)-.008*Math.sin(7*a))}
  g.computeVertexNormals();k.add(g,shade(lime,1.05),[0,0,0],[],1,.04);
  k.turn([[0,-.25],[.36,-.25]],[.02,.025,.024],[0,0,0],[],24);
}
/** The Greek kelon: a pole on a forked post, stone at one end, bucket at the other. part: only `post`, `pole` or `bucket` (without its bow), for the one that moves (game/story-tools.js). */
export function wellSweep(k,part=null){
  const px=-2.35,is=p=>!part||part===p;
  if(is('post')){k.rod([px,-.6,0],[px,2.35,0],.085,bark,10,.07);for(const s of [-1,1])k.rod([px,2.25,0],[px+.02,2.72,s*.17],.05,bark,8,.038);
  k.rod([px,2.52,-.2],[px,2.52,.2],.026,wood,7)}
  const a=[px-2.0,1.55,0],b=[.02,3.72,0];if(is('pole')){k.rod(a,b,.062,pale,10,.030);
  k.ball(.24,stone,[a[0]+.12,a[1]-.10,0],[1.25,.9,1],[.3,.2,.3],1);for(const s of [-1,1])k.cord([[a[0]+.12+s*.09,1.78,0],[a[0]+.12+s*.10,1.55,.22],[a[0]+.12+s*.09,1.25,.02],[a[0]+.12+s*.10,1.50,-.22],[a[0]+.12+s*.09,1.78,0]],.014,hemp,20,5)}
  if(!part)k.cord([[.02,3.70,0],[.03,2.4,.02],[.02,1.05,.0]],.011,hemp,12,5);
  if(is('bucket'))k.turn([[0,.68],[.12,.69],[.155,.80],[.165,.98],[.15,.98],[.13,.80],[0,.74]],[.19,.10,.05],[.02,0,0],[],part?40:18);if(!part)k.cord([[-.14,.96,0],[-.08,1.08,0],[.02,1.08,0],[.12,1.08,0],[.18,.96,0]],.009,hemp,12,5);
}
/** Mattock with an iron blade, the tool of the gardener who leads water (Iliad 21.257-262). */
export function mattock(k,[x,y,z],[a,b,c]){k.rod([x,y,z],[a,b,c],.017,pale,7,.015);const d=[a-x,b-y,c-z],l=Math.hypot(...d);k.add(new T.BoxGeometry(.13,.012,.24),[.07,.062,.055],[a,b,c+.09],[.35,0,0]);k.ball(.035,[.07,.062,.055],[a-d[0]/l*.01,b,c],[1,.8,1.2])}
export function shovel(k,[x,y,z],[a,b,c]){k.rod([x,y,z],[a,b,c],.017,pale,7);const d=new T.Vector3(a-x,b-y,c-z).normalize(),q=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d));k.add(new T.BoxGeometry(.21,.36,.018),shade(pale,.9),[a+d.x*.17,b+d.y*.17,c+d.z*.17],[q.x,q.y,q.z])}
/** Three-pronged wooden fork, thrinax. */
export function fork(k,[x,y,z],[a,b,c]){k.rod([x,y,z],[a,b,c],.017,pale,7);const d=new T.Vector3(a-x,b-y,c-z).normalize(),s=new T.Vector3(-d.z,0,d.x).normalize();for(const e of [-1,0,1])k.cord([[a,b,c],[a+d.x*.10+s.x*.07*e,b+d.y*.10,c+d.z*.10+s.z*.07*e],[a+d.x*.36+s.x*.09*e,b+d.y*.36+.04,c+d.z*.36+s.z*.09*e]],.010,pale,8,5)}
/** Roof of poles and brush on forked posts, w x d metres. */
export function leanTo(k,w,d,{high=2.05,low=1.35,cover=reed}={}){
  const {rng}=k;
  for(const x of [-w/2,0,w/2])for(const s of [-1,1]){const y=s<0?low:high;k.rod([x,-.4,s*d/2],[x+.02,y,s*d/2],.05,bark,8,.042)}
  for(const s of [-1,1])k.rod([-w/2-.25,s<0?low:high,s*d/2],[w/2+.25,(s<0?low:high)+.02,s*d/2],.038,bark,7);
  for(let i=0;i<=w/.6;i++)k.rod([-w/2+.6*i,low+.03,-d/2-.25],[-w/2+.6*i,high+.07,d/2+.25],.024,pale,5);
  {const g=new T.PlaneGeometry(w+.62,d*1.2,Math.ceil(w*5),9).rotateX(-Math.PI/2),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),e=p.getZ(i)/(d*1.12)+.5,rim=Math.abs(p.getZ(i))>d*.59||Math.abs(x)>w/2+.30;p.setXYZ(i,x+(rim?rng.range(-.12,.12):0),low+.075+(high-low)*e+rng.range(0,.04),p.getZ(i)+(rim?rng.range(-.13,.10):0))}
    g.computeVertexNormals();k.add(g,shade(cover,.62),[0,0,0],[],1,.12)}
  for(let i=0;i<w*62;i++){const x=rng.range(-w/2-.25,w/2+.25),t=rng.range(-.08,.62),l=rng.range(.35,.5),Y=e=>low+.07+(high-low)*e+rng.range(0,.06);k.rod([x,Y(t),(t-.5)*d*1.12],[x+rng.range(-.10,.10),Y(t+l),(t+l-.5)*d*1.12],.021,shade(cover,rng.range(.55,1.2)),4,.007)}
}
/** Rick of straw round a pole, combed down so that rain runs off, held by weighted ropes. */
export function strawStack(k,r,h,far=false){
  const {rng}=k,q=rng.range(0,6),bulge=(a,y)=>1+.07*Math.sin(2*a+q)+.045*Math.sin(5*a+2.2*y+q)+.03*Math.sin(11*a+5*y),at=t=>t<.08?.90+1.0*t:t<.42?.98+.10*Math.sin((t-.08)/.34*Math.PI):.98*Math.pow(Math.max(0,Math.cos((t-.42)/.58*Math.PI/2)),.80);
  const g=new T.LatheGeometry(Array.from({length:27},(_,i)=>{const t=i/26;return new T.Vector2(r*at(t)+.001,h*t-(i?0:.15))}),56),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),m=bulge(a,p.getY(i))*rng.range(.985,1.015);p.setX(i,p.getX(i)*m);p.setZ(i,p.getZ(i)*m)}
  g.computeVertexNormals();k.add(g,shade(straw,far?.72:.50),[0,0,0],[],1,.22);
  const lie=(t,a,out)=>{const m=r*at(t)*bulge(a,h*t)+out;return [Math.cos(a)*m,h*t,Math.sin(a)*m]};
  for(let i=0;i<(far?160:2300);i++){const t=.05+.94*rng.random(),a=rng.range(0,6.283),l=rng.range(.22,.52);
    k.rod(lie(t,a,.02),lie(Math.max(.0,t-l/h),a+rng.range(-.13,.13),rng.range(.02,.07)),rng.range(.005,.009),shade(straw,rng.range(.55,1.25)),3,.002)}
  for(let i=0;i<(far?0:260);i++){const a=rng.range(0,6.283),d=r*rng.range(.95,1.35),b=rng.range(0,6.283),l=rng.range(.1,.24);k.rod([d*Math.cos(a),.03,d*Math.sin(a)],[d*Math.cos(a)+l*Math.cos(b),.03+rng.range(0,.07),d*Math.sin(a)+l*Math.sin(b)],.005,shade(straw,rng.range(.6,1.2)),3)}
  k.rod([0,h-.3,0],[.03,h+.42,.02],.032,bark,7);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,w=[.99,.86,.66,.46,.28].map(t=>lie(t,a,.05));k.cord(w,.013,hemp,20,5);const e=lie(.24,a,.10);k.ball(.10,stone,e,[1,.85,.8],[a,a,0])}
}
export {bark,soot,willow};
