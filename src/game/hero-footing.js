// Where a man puts his feet when he stops on a flight of stairs, on a stoop, beside a kerb:
// both on one tread if it is deep enough for them, a hand's breadth from where he meant to
// stand; else one a step higher than the other. The ground is only asked for heights, and only
// when he comes to rest. Metres of the city; k is his size. The feet are seen as in hero-gait.js:
// the place under the ankle, the heel .055 behind it, the tips of the toes .21 before.
import {FOOT} from './hero-gait.js';
const mix=(a,b,t)=>a+(b-a)*t;
// The sole of hero-gait.js, and a finger's breadth of room before the toes: the longest sole that is drawn, that of the boot, ends at .202;
// only the toe of its upper, 3 cm above the ground, comes to .220.
const HEEL=-FOOT.heel,MID=.026,BALL=FOOT.ball,TIP=FOOT.ball+FOOT.tip+.009,SIDE=.036;
/** Half the way from foot to foot, how far one stands before the other, how far the toes turn out: the plain stand of hero-motion.js. */
export const PLAIN={wide:.105,fore:.02,out:.13};
const RISE=.026,DROP=.035;         // a sole does not feel what is lower than this
export const WAYS=(()=>{const l=[];for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const d=Math.hypot(i,j)*.045;if(d<.19)l.push([i*.045,j*.045,d])}return l.sort((a,b)=>a[2]-b[2])})();
/** How the foot lies at (x,z), its toes along yaw: null in a riser or half over an edge, else {y, over: 0 whole, 1 heel or toes in the air}. */
export function lies(at,x,z,yaw,k){
  const s=Math.sin(yaw)*k,c=Math.cos(yaw)*k,h=(d,o=0)=>at(x+s*d+c*o,z+c*d-s*o),y=h(MID),heel=h(HEEL),ball=h(BALL),tip=h(TIP),slope=(ball-heel)/(BALL-HEEL);
  // An even slope is as good as level ground.
  if(Math.abs(slope)<.4&&Math.abs(y-heel-slope*(MID-HEEL))<.012&&Math.abs(tip-heel-slope*(TIP-HEEL))<.02&&Math.abs(slope)>.02)return {y,over:0,slope};
  if(heel>y+RISE||ball>y+RISE||tip>y+RISE||ball<y-DROP)return null;
  let edge=0;
  for(const o of [SIDE,-SIDE]){const p=h(BALL,o),q=h(HEEL+.02,o*.8);if(p>y+RISE||q>y+RISE)return null;if(p<y-DROP&&q<y-DROP){if(h(BALL,o*.45)<y-DROP||h(HEEL+.02,o*.4)<y-DROP)return null;edge+=.6}}
  const a=heel<y-DROP,b=tip<y-DROP;if(a&&b)return null;
  if(a||b){let n=0;for(let i=1;i<8;i++)if(h(mix(HEEL,TIP,i/8))<y-DROP)n++;if(n>1)return null} // a third of the sole at most
  return {y,over:(a||b?1:0)+edge,slope:0};
}
/**
 * x, z: where he comes to stand, yaw: the way he will face. feet: [{x,z,yaw,down}] left and right as they are now.
 * Null if the ground is plain enough for the plain stand, else {feet:[{x,z,y,yaw},{…}], x, z, low, level}: x, z where his body
 * stands between them, low the height that carries him, carry 0 for both, 1 for the left, -1 for the right.
 */
export function footing(ground,x,z,yaw,k=1,feet=null){
  const sn=Math.sin(yaw)*k,cs=Math.cos(yaw)*k,memo=new Map();
  const at=(a,b)=>{const i=Math.round((a-x)*50)+500,j=Math.round((b-z)*50)+500,n=i*1000+j;let y=memo.get(n);if(y===undefined)memo.set(n,y=ground(x+(i-500)/50,z+(j-500)/50));return y};
  const spot=(g,cx,cz,wide=PLAIN.wide,fore=0)=>{const a=g*wide,b=g*PLAIN.fore+fore;return {x:cx+a*cs+b*sn,z:cz+b*cs-a*sn,yaw:yaw+g*PLAIN.out}};
  const rest=p=>{const l=lies(at,p.x,p.z,p.yaw,k);return l&&Object.assign(p,l)};
  const L0=rest(spot(1,x,z)),R0=rest(spot(-1,x,z));
  if(L0&&R0&&!L0.over&&!R0.over&&Math.abs(L0.y-R0.y)<(L0.slope||R0.slope?.09:.03)){
    // Plain ground: he may stay as he is, unless a foot has come down over an edge or a step away.
    const well=(f,p)=>{if(!f?.down)return true;const l=lies(at,f.x,f.z,f.yaw,k);return !!l&&l.over<1&&Math.abs(l.y-p.y)<.06};
    return !feet||well(feet[0],L0)&&well(feet[1],R0)?null:{feet:[L0,R0],x,z,low:Math.min(L0.y,R0.y),level:true,carry:0,felt:memo.size};
  }
  // First where a foot stands already, then farther and farther from where he is.
  let best=null,least=1e9;
  const take=(l,r,cx,cz,cost)=>{
    cost+=.03*(l.over+r.over);const by=Math.abs(l.y-r.y);if(by>.36)return;if(by>.035)cost+=.16+.6*by;
    if(feet)for(const [f,p] of [[feet[0],l],[feet[1],r]])if(f?.down)cost+=(f.fixed?.4:.05)*Math.min(1,(Math.hypot(f.x-p.x,f.z-p.z)+.15*Math.abs(Math.atan2(Math.sin(f.yaw-p.yaw),Math.cos(f.yaw-p.yaw))))/.06);
    if(cost<least){least=cost;best={feet:[l,r],x:cx,z:cz}}
  };
  if(feet)for(const [i,g] of [[0,1],[1,-1]]){
    const f=feet[i];if(!f?.down||Math.abs(Math.atan2(Math.sin(f.yaw-yaw),Math.cos(f.yaw-yaw)))>.55)continue;const a=g*PLAIN.wide,b=g*PLAIN.fore,cx=f.x-a*cs-b*sn,cz=f.z-b*cs+a*sn,off=Math.hypot(cx-x,cz-z);if(off>(f.fixed?.45:.24))continue;
    const mine=rest({x:f.x,z:f.z,yaw:f.yaw});if(!mine)continue;
    for(const fore of [0,.07,-.07,.14,-.14]){const o=rest(spot(-g,cx,cz,PLAIN.wide,fore));if(o)take(...(i?[o,mine]:[mine,o]),cx,cz,off*.6+Math.abs(fore)*.5)}
  }
  for(const [dx,dz,d] of WAYS){
    if(d>=least)break;const cx=x+dx,cz=z+dz;
    for(const [wide,more] of [[PLAIN.wide,0],[.08,.03]]){
      if(d+more>=least)break;const l=rest(spot(1,cx,cz,wide)),r=rest(spot(-1,cx,cz,wide));if(l&&r){take(l,r,cx,cz,d+more);break}
      // One foot a little before the other, along the tread.
      if(!more&&(l||r)&&d<.12)for(const fore of [.09,-.09]){const o=rest(spot(l?-1:1,cx,cz,wide,fore));if(o)take(l??o,r??o,cx,cz,d+.05)}
    }
  }
  if(!best)return null;
  const [l,r]=best.feet,by=l.y-r.y;best.low=Math.min(l.y,r.y);best.level=Math.abs(by)<.05;best.carry=best.level?0:by<0?1:-1;
  // One foot a step higher: he stands on the lower one, over it.
  if(!best.level){const c=by<0?l:r;best.x+=(c.x-best.x)*.55;best.z+=(c.z-best.z)*.55}
  best.felt=memo.size;return best;
}
