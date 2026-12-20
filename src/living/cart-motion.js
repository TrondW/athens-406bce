import {HALF_TRACK} from '../city/cart-routes.js';

// Keep the authored line and all its distances. A wagon steers around
// each corner progressively, so its lateral offset cannot jump when
// crossing from one segment to the next.
export function cartPath(road){
  const {pts}=road,legs=[];
  let total=0;
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z;
    const d=Math.hypot(dx,dz);
    if(!d)continue;
    legs.push({x,z,start:total,tx:dx/d,tz:dz/d,d,angle:Math.atan2(dz,dx)});
    total+=d;
  }
  for(let i=1;i<legs.length;i++){
    const a=legs[i-1],b=legs[i];
    const turn=Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz);
    const span=Math.min(a.d*.5,b.d*.5,3.5);
    a.exit=b.entry={s:b.start,angle:a.angle,turn,span};
  }
  // The yoke projects 2.72 m beyond the axle. At this narrow bend a
  // wheel following the angular road axis while the ox rotates sweeps
  // the outside shoulder beside the herm. Keep the road stations fixed
  // and fit a tangent curve to the cart alone, 5 m either side.
  const i=road.id==='peripatos'?legs.findIndex(l=>l.x===-75&&l.z===165):-1;
  const passingBend=i>0?{a:legs[i-1],b:legs[i],span:5}:null;
  return {legs,total,passingBend};
}

export function sampleRoadAt({legs,total},u){
  const s=Math.max(0,Math.min(total,u*total));
  let i=0;
  while(i<legs.length-1&&legs[i+1].start<s)i++;
  const {x,z,tx,tz,start,d,entry,exit}=legs[i],p=s-start;
  const bend=p<d*.5?entry:exit;
  let hx=tx,hz=tz;
  if(bend&&Math.abs(s-bend.s)<bend.span){
    const t=.5+.5*(s-bend.s)/bend.span;
    const angle=bend.angle+bend.turn*t*t*(3-2*t);
    hx=Math.cos(angle);hz=Math.sin(angle);
  }
  return {x:x+p*tx,z:z+p*tz,tx:hx,tz:hz};
}

// Turn towards the road centre. The narrow marble workers' lane uses
// the opposite verge to clear a house at its western end. The
// axle pivots and its wheels counter-rotate as the ox walks the arc.
export function advanceCart(cart,distance){
  const {dir,pre}=cart,end=dir>0?.94:.06;
  const toEnd=(end-cart.u)*dir*pre.total;
  if(distance<toEnd){
    cart.u+=dir*distance/pre.total;
    return;
  }
  cart.u=end;
  const length=2.72*Math.PI*1.3;
  cart.turn+=(distance-toEnd)/length;
  if(cart.turn>=1){
    cart.dir=-dir;
    cart.u+=cart.dir*(cart.turn-1)*length/pre.total;
    cart.turn=0;
  }
}

function cartGuide(pre,u){
  const bend=pre.passingBend;
  if(!bend)return sampleRoadAt(pre,u);
  const {a,b,span}=bend,s=u*pre.total-b.start;
  if(Math.abs(s)>=span)return sampleRoadAt(pre,u);
  // Quadratic Bézier with the junction as control point. Derive the
  // heading from the same curve so the axle rolls across the bend.
  const t=.5+.5*s/span,r=1-t;
  const tx=r*a.tx+t*b.tx,tz=r*a.tz+t*b.tz,d=Math.hypot(tx,tz);
  return {x:b.x+span*(t*t*b.tx-r*r*a.tx),z:b.z+span*(t*t*b.tz-r*r*a.tz),tx:tx/d,tz:tz/d};
}

export function cartPose({pre,u,lane,dir,turn}){
  const {x,z,tx,tz}=cartGuide(pre,u);
  const a=Math.PI*turn*turn*(3-2*turn),c=dir*Math.cos(a),s=(lane>0?1:-1)*Math.sin(a);
  return {x:x-lane*tz,z:z+lane*tx,tx:c*tx+s*tz,tz:c*tz-s*tx};
}

// Fit the iron bands at both axle ends and the draught animal's feet.
// Use yaw, pitch, then roll so a climb in any direction tips the shafts
// uphill and the two wheels independently meet the crossfall.
export const tireRadius=.608;
const clamp=v=>Math.max(-.65,Math.min(.65,v));
const arc=Array.from({length:81},(_,i)=>{
  const a=i*Math.PI/256;
  return {distance:tireRadius*Math.sin(a),rise:tireRadius*(1-Math.cos(a))};
});
export function seatMovingCart(root,x,z,tx,tz,ground){
  const axle=.05,ox=2.72,drop=.044;
  const sample=(side,forward)=>ground(x+side*tz+forward*tx,z-side*tx+forward*tz,'wheel');
  // Estimate the plane first. Then sample the rotated contact points,
  // which can be half a metre farther back on the steepest approach.
  let pitch=0,roll=0,y=0;
  let rough=false;
  for(let k=0;k<3;k++){
    const sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
    const a=drop*sr,b=axle*cp-drop*cr*sp,side=HALF_TRACK*cr,offset=HALF_TRACK*sr*sp;
    function support(lateral,forward){
      const centre=sample(lateral,forward);
      if(!k||k>1&&!rough)return centre;
      let best=centre;
      for(let dir=-1;dir<=1;dir+=2){
        const probe=i=>{
          const {distance,rise}=arc[i],f=distance*dir;
          const level=sample(lateral-rise*sr,forward+f*cp+rise*cr*sp)+f*sp;
          best=Math.max(best,level-rise*cp*cr);
          return level;
        };
        // On an even surface the plane fit already meets the band.
        // Two probes across each half of the tread detect a step.
        const middle=probe(32),end=probe(64);
        if(Math.abs(middle-centre)<.018&&Math.abs(end-centre)<.03)continue;
        rough=true;
        let last=centre;
        for(let j=16;j<arc.length;j+=16){
          const height=j===32?middle:j===64?end:probe(j);
          // A wheel can touch the exposed edge of a riser well ahead
          // of the hub. Refine that edge without oversampling flat roads.
          if(height-last>.035&&height>best+arc[j-16].rise*cp*cr){
            let inner=j-16,outer=j;
            for(let n=0;n<4;n++){
              const m=(inner+outer)>>1;
              if(probe(m)>.5*(height+last))outer=m;
              else inner=m;
            }
          }
          last=height;
        }
      }
      return best;
    }
    const left=support(a-side,b-offset),right=support(a+side,b+offset);
    const mid=.5*(left+right);
    const front=sample(0,ox*cp);
    if(k===0){
      pitch=Math.atan2(drop,ox-axle)-Math.atan2(front-mid,ox-axle);
      roll=Math.atan2((right-left)*Math.cos(pitch),2*HALF_TRACK);
      continue;
    }
    pitch=Math.asin(clamp((mid-front+drop*cp*cr)/(ox-axle)));
    roll=Math.asin(clamp((right-left)/(2*HALF_TRACK*Math.cos(pitch))));
    y=mid+drop*Math.cos(pitch)*Math.cos(roll)+axle*Math.sin(pitch);
  }
  root.position.set(x,y,z);
  root.rotation.set(pitch,Math.atan2(tx,tz),roll,'YXZ');
}
