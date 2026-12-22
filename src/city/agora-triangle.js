// The triangular hieron at the road fork southwest of the Agora, as it stood
// in the last three decades of the fifth century.
// G. V. Lalonde, "A Fifth Century Hieron Southwest of the Athenian Agora",
// Hesperia 37 (1968), pp. 123-133, figs. 1-2.
// Attested: north wall 8.67 m and 2.40 m of the east wall, meeting at 60
// degrees; walls 0.50 m thick of Acropolis limestone, large trapezoidal
// blocks with smaller stones stacked and fitted between, clay mortar
// (p. 127); clay floor 0.83 m above the road (p. 129); no entrance (p. 126);
// marble boundary stone 0.77 x 0.27 x 0.17 m at the northeast corner, set
// 0.30 m deep, smoothed only at the top, reading TO HIERO in 28 mm letters
// (p. 127); a curb of unworked stones up to 0.40 m high, 1.20 m in front of
// the stone (p. 128).
// ONE STAGE OF THREE: pp. 128-129 give three road levels within the last
// thirty years of the century. First the wall stood beside the old road; then
// the curb was laid; then curb, stone and the foot of the wall were buried by
// about 0.40 m of fill, which covered the lettering. Which stage held in 406
// is not established. The model CHOOSES the second: curb laid and the
// inscription still legible.
// Restored after Lalonde's fig. 2: the closing west side to the apex.
// Interpretation: the wall height above the preserved 1.10 m, the red paint
// in the letters, and the individual stones.
import {Group} from 'three/webgpu';
import {boxC} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {quarterParts,finish} from './agora-quarters.js';

// The survey fit (+-24 m) lays the east end across the modeled Areopagus
// road, so the whole figure stands 2.4 m west of it, on the same bearing.
const NW=[-399.4,-281.5],NE=[-390.8,-280.4];
// The excavator's corner angle. The south apex lies under later disturbance.
const turn=Math.atan2(NW[1]-NE[1],NW[0]-NE[0])-Math.PI/3,SIDE=7.8;
export const triangleCorners=[NW,NE,[NE[0]+SIDE*Math.cos(turn),NE[1]+SIDE*Math.sin(turn)]];
const centre=[0,1].map(i=>triangleCorners.reduce((a,p)=>a+p[i],0)/3);
export const RAISE=.83,TOP=1.38,THICK=.5;

// Heights are measured from the road along the north wall. The ground
// climbs toward the apex, where the wall simply stands lower.
export const roadLevel=ground=>Math.max(ground(...NW),ground(...NE));

export function triangleColliders(ground){
  const floor=roadLevel(ground);
  return triangleCorners.map((a,i)=>{
    const b=triangleCorners[(i+1)%3],dx=b[0]-a[0],dz=b[1]-a[1];
    return {findId:'agora-triangle',cx:(a[0]+b[0])/2,cz:(a[1]+b[1])/2,halfW:Math.hypot(dx,dz)/2+.1,
      halfD:THICK/2+.02,rotY:Math.atan2(-dz,dx),minY:floor-1,maxY:floor+TOP};
  });
}

// A stone with sloped joints: its head is shifted or narrower than its foot.
export function stone(mb,x0,x1,x2,x3,y0,y1,depth,aux){
  const h=depth/2,f=[[x0,y0,h],[x1,y0,h],[x2,y1,h],[x3,y1,h]],r=f.map(([x,y])=>[x,y,-h]);
  mb.quadP(f[0],f[1],f[2],f[3],aux);
  mb.quadP(r[1],r[0],r[3],r[2],aux);
  mb.quadP(f[3],f[2],r[2],r[3],aux);
  mb.quadP(f[1],r[1],r[2],f[2],aux);
  mb.quadP(r[0],f[0],f[3],r[3],aux);
}

// Strokes of the letters in a unit cell, as written before 403: H is the
// aspirate and the genitive ending is a plain O.
const glyphs={
  T:[[0,1,1,1],[.5,0,.5,1]],O:[[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]],
  H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],I:[[.5,0,.5,1]],
  E:[[0,0,0,1],[0,1,1,1],[0,.5,.55,.5],[0,0,1,0]],
  R:[[0,0,0,1],[0,1,1,.8],[1,.8,0,.52],[.25,.52,.9,.28]],
};

export function buildTriangle(ground){
  const group=new Group(),parts=quarterParts(),random=mulberry32(40612);
  group.name='agora-triangle';
  group.userData={streetDetailMaxDist:220,archaeology:{id:'agora-triangle',
    source:'Lalonde, Hesperia 37 (1968) pp. 123-133',placement:'fitted',
    restored:'west side, apex and wall height',
    stage:'chosen: curb laid, inscription not yet buried (pp. 128-129); the stage in 406 is not established'}};
  const {fieldstone,'mudbrick-plaster':marble,'beaten-earth':earth}=parts;
  const level=roadLevel(ground);
  for(let edge=0;edge<3;edge++){
    const a=triangleCorners[edge],b=triangleCorners[(edge+1)%3];
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(a[1]-b[1],b[0]-a[0]);
    fieldstone.push().translate(a[0],0,a[1]).rotateY(yaw);
    const foot=s=>ground(a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L)-.1;
    let s=0,lean=0;
    while(s<L-.02){
      const large=random()<.45;
      let w=large?.56+random()*.34:.26+random()*.2;
      if(L-s-w<.3)w=L-s;
      const next=s+w>=L-.02?0:(random()-.5)*.22,y0=Math.min(foot(s),foot(s+w));
      const top=Math.max(level+TOP,foot(s)+.45,foot(s+w)+.45);
      // One tall block, or two to four fitted stones in a stack.
      const courses=large?[y0,top]:[y0];
      if(!large){
        const n=Math.max(2,Math.round((top-y0)/(.24+random()*.16)));
        for(let i=1;i<n;i++)courses.push(y0+(top-y0)*(i+(random()-.5)*.4)/n);
        courses.push(top);
      }
      for(let i=1;i<courses.length;i++){
        // Blue-grey limestone, each stone its own shade and projection.
        const shade=[.7+random()*.42,0,0,0],open=.011;
        stone(fieldstone,s+lean+open,s+w+next-open,s+w+(i<courses.length-1?0:next*.4)-open,
          s+lean*.4+open,courses[i-1]+open,courses[i]-open,THICK-random()*.055,shade);
      }
      s+=w;lean=next;
    }
    // Clay mortar and the fieldstone packing behind the face.
    for(let x=.05;x<L-.1;x+=.5){
      const w=Math.min(.5,L-.05-x),y0=foot(x),y1=Math.max(level+TOP,foot(x)+.45)-.05;
      boxC(fieldstone,x+w/2,(y0+y1)/2,0,w,y1-y0,THICK-.13,0,[.5,0,0,0]);
    }
    fieldstone.pop();
  }
  // The floor, a full step and more above the road.
  const inset=triangleCorners.map(([x,z])=>[x+(centre[0]-x)*.07,
    Math.max(level+RAISE,ground(x,z)+.08),z+(centre[1]-z)*.07]);
  earth.triP(inset[0],inset[2],inset[1],[1,0,0,0]);
  if(earth.N.a[1]<0){earth.N.a[1]=earth.N.a[4]=earth.N.a[7]=1;earth.I.a[1]=2;earth.I.a[2]=1}
  // The boundary stone against the outer face at the northeast corner,
  // facing the street.
  const along=[(NE[0]-NW[0])/Math.hypot(NE[0]-NW[0],NE[1]-NW[1]),(NE[1]-NW[1])/Math.hypot(NE[0]-NW[0],NE[1]-NW[1])];
  const out=[along[1],-along[0]];
  const at=(back,off)=>[NE[0]-along[0]*back+out[0]*off,NE[1]-along[1]*back+out[1]*off];
  const [hx,hz]=at(.3,THICK/2+.09),base=ground(hx,hz),yaw=Math.atan2(out[0],out[1]);
  marble.push().translate(hx,base,hz).rotateY(yaw);
  boxC(marble,0,.035,0,.27,.67,.17,.008,[.9,0,0,0]);
  boxC(marble,0,.42,0,.27,.1,.168,.002,[1.04,0,0,0]);
  const letters='TOHIERO',cw=.019,gap=.0165;
  for(const [i,c] of [...letters].entries()){
    // TO, a space, HIERO.
    const x=-.119+i*(cw+gap)+(i>1?.012:-.004);
    for(const [a,b,d,e] of glyphs[c]){
      const x0=x+a*cw,y0=.405+b*.028,dx=(d-a)*cw,dy=(e-b)*.028;
      marble.push().translate(x0+dx/2,y0+dy/2,.0855).rotateZ(Math.atan2(dy,dx));
      boxC(marble,0,0,0,Math.hypot(dx,dy)+.0035,.0036,.0024,0,[.75,6,0,0]);
      marble.pop();
    }
  }
  marble.pop();
  // Curb of unworked stones keeping wheels off the marker.
  for(let back=-.5;back<2.6;){
    const half=.08+random()*.13,[x,z]=at(back+half,THICK/2+.17+1.2+(random()-.5)*.14),h=.1+random()*.3;
    fieldstone.push().translate(x,ground(x,z),z).rotateY(yaw+(random()-.5)*1.1).rotateZ((random()-.5)*.25);
    stone(fieldstone,-half,half*(.7+random()*.3),half*(.2+random()*.6),-half*(.2+random()*.7),-.08,h,
      .16+random()*.17,[.66+random()*.34,0,0,0]);
    fieldstone.pop();
    back+=2*half+random()*.07;
  }
  // Trimming chips left along the foot of the north wall (p. 127).
  for(let i=0;i<60;i++){
    const [x,z]=at(random()*8.2,THICK/2+.04+random()*random()*.5),r=.02+random()*.035;
    boxC(fieldstone,x,ground(x,z)+r*.2,z,r*1.5,r*.6,r,0,[1+random()*.2,0,0,0]);
  }
  finish(group,parts,random);
  return group;
}
