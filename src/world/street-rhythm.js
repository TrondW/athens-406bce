// Gives a lane its rhythm. Along each clear stretch of house wall it sets, at
// uneven intervals, a door ajar, a shop, a balcony, an upper room over the
// lane, a stair, an awning, small windows, a shrine or a drain, and never the
// same thing twice within sight of itself. All of it is conjectural.
import * as T from 'three';
import {fronts} from './street-front-kit.js';

const kinds=Object.entries(fronts).filter(([,q])=>q.often>0);
const GAP=12,COURT=13;
// Columns as in house-fronts.js, `step` metres apart along face f. `lane` says
// that the ground before the wall runs on along it, as a street does and a
// court does not. `home` says whether the wall belongs to an ordinary house.
export function* streetRhythm({f,cols,step,rng,ray,hit,home,dug,floor,taken,used,place,open,mark}){
  const base=c=>c.y,free=(x,z,r)=>!taken.some(t=>!t[3]&&Math.hypot(t[0]-x,t[1]-z)<t[2]+r);
  // One steps out of a door onto the ground, not off the edge of a platform or a bank.
  const stepsOut=c=>!floor||[1.5,2.1].every(d=>Math.abs(floor(c.x+f.nx*d,c.z+f.nz*d)-c.y)<.42);
  // Painted feet, patches and bulges stand a few centimetres proud of the wall's
  // plane. What lies behind an opening is drawn in front of the proudest of them.
  const proud=(x,y,z,w,h)=>{
    let out=0;
    for(const i of [-.46,-.23,0,.23,.46])for(const j of [-.47,-.3,-.1,.1,.3,.47]){
      const r=.9-ray(x+f.nz*w*i+f.nx*.9,y+h*j,z-f.nx*w*i+f.nz*.9,-f.nx,-f.nz,1.3).t;
      if(r>out&&r<.09)out=r;
    }
    return out;
  };
  const lane=c=>{const x=c.x+f.nx*1.1,z=c.z+f.nz*1.1,y=c.y+1.1;return ray(x,y,z,-f.nz,f.nx,13).t+ray(x,y,z,f.nz,-f.nx,13).t};
  const H=f.y1-(cols.find(c=>c.y)?.y??0),yard=H<2.75;
  const clear=c=>c.use&&c.mid>0&&!c.part&&(yard||c.high===1&&c.top===1);
  let i=rng.int(1,5),big=-99;
  while(i<cols.length){
    if(!clear(cols[i])||!home(cols[i].x-f.nx*.4,cols[i].z-f.nz*.4)){i++;continue}
    let n=1;while(cols[i+n]&&clear(cols[i+n])&&Math.abs(cols[i+n].y-cols[i].y)<.9)n++;
    if(n*step<.9){i+=n+1;continue}
    const street=lane(cols[i+(n>>1)]);yield;
    const fit=[];
    for(const [name,q] of kinds){
      const need=Math.ceil(2*q.half/step);
      if(yard?!q.low&&q.wall>1.5:q.top)continue;
      if(need>n)continue
      if(q.wall>3&&i-big<16||name==='shop'&&street<9||name==='doorAjar'&&street<6.5)continue
      if(q.half>1&&street<6.5)continue
      // Closed at both ends within a few steps: a court. A door ajar there would open on another
      // court in the middle of the house, and an awning would shade a bare corner (B283).
      if(street<COURT&&(name==='doorAjar'||name==='shop'||name==='awning'))continue
      if((name==='doorAjar'||name==='shop'||name==='stair')&&(dug?.(cols[i+(need>>1)].x,cols[i+(need>>1)].z)||!stepsOut(cols[i+(need>>1)])))continue
      // A stone footing would cover the sill and stand like a parapet before the opening.
      if((name==='doorAjar'||name==='shop')&&cols.slice(i,i+need).some(c=>c.out>.07&&!(c.sill<c.y+.3)))continue
      const c=cols[i],mid=cols[i+(need>>1)];
      // Level ground at the foot, clear street before it and wall behind it.
      let ok=true;for(let j=0;j<need&&ok;j++){const p=cols[i+j];ok=p.room>q.room+p.out&&Math.abs(p.y-mid.y)<(q.solid||name==='shop'?.16:.5)}
      // What reaches out from the wall keeps clear of a wall that meets it in a corner.
      if(ok&&q.half>1)for(const h of [1.1,2.1])for(const s of [-1,1]){
        const x=(c.x+cols[i+need-1].x)/2+f.nx*.45,z=(c.z+cols[i+need-1].z)/2+f.nz*.45;
        if(ray(x,mid.y+h,z,s*f.nz,-s*f.nx,q.half+.25).t<q.half+.2)ok=false;
      }
      if(!ok||f.y1-mid.y<q.wall-.05||used.some(u=>u[2]===name&&Math.hypot(u[0]-c.x,u[1]-c.z)<(q.half<.5?7:GAP)))continue;
      // A face can run on from a low wall to a taller one. Feel for this wall
      // as high as the piece reaches, and at the coping it is to sit on.
      const reach=q.top?[f.y1-mid.y-.14]:q.high?[]:[q.wall*.72,q.wall-.12];
      for(const h of reach)for(const e of [0,.5,1])if(ok&&!(hit(cols[i+Math.round(e*(need-1))].x,mid.y+h,cols[i+Math.round(e*(need-1))].z)>0))ok=false;
      if(q.high){for(const h of [q.high[0]+.35,(q.high[0]+q.high[1])/2,q.high[1]-.1])for(const e of [.08,.5,.92]){const p=cols[i+Math.min(need-1,Math.round(e*(need-1)))];if(hit(p.x,mid.y+h,p.z)!==1||ray(p.x+f.nx*.12,mid.y+h,p.z+f.nz*.12,f.nx,f.nz,3).t<2.1)ok=false}}
      // A little shrine wants plain plaster: half a metre away from every window, shutter, door and post.
      if(ok&&name==='shrine'){
        for(const h of [.95,1.2,1.45,1.7])for(let e=-5;e<=5&&ok;e++){const u=e*.18;if(hit(mid.x-f.nz*u,mid.y+h,mid.z+f.nx*u)!==1)ok=false}
        if(used.some(u=>fronts[u[2]]&&Math.hypot(u[0]-mid.x,u[1]-mid.z)<q.half+fronts[u[2]].half+.4))ok=false;
      }
      if(ok&&free(mid.x+f.nx*.4,mid.z+f.nz*.4,q.half*.8))fit.push([name,q,need,q.often*(q.half>.7?2.6:1)]);
    }
    if(!fit.length){i+=4;continue}
    let r=rng.range(0,fit.reduce((s,q)=>s+q[3],0)),at=0;while(at<fit.length-1&&(r-=fit[at][3])>0)at++;
    const [name,q,need]=fit[at],a=cols[i],b=cols[i+need-1],m=cols[i+(need>>1)],x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=q.top?f.y1:q.solid?Math.min(a.y,b.y,m.y):m.y;
    let v=rng.int(0,q.versions-1);// Of the makes left, the one whose like stands farthest off.
    const nearest=w=>Math.min(45,...used.filter(u=>u[2]===name&&u[3]===w).map(u=>Math.hypot(u[0]-x,u[1]-z)));
    for(let k=1,first=v;k<q.versions;k++)if(nearest((first+k)%q.versions)>nearest(v)+.01)v=(first+k)%q.versions;
    place(name,v,x,y,z,f);
    for(const [kind,ox,oy,w,h,lift=0] of open(name,v)){
      const out=.014+lift+proud(x+f.nz*ox,y+oy,z-f.nx*ox,w,h),px=x+f.nz*ox+f.nx*out,pz=z-f.nx*ox+f.nz*out;
      open.cards.push([kind,rng.random(),oy-h/2,new T.Matrix4().makeBasis(new T.Vector3(f.nz*w,0,-f.nx*w),new T.Vector3(0,h,0),new T.Vector3(f.nx,0,f.nz)).setPosition(px,y+oy,pz)]);
    }
    if(q.stain)mark(1,x,y+q.stain[2],z,f,q.stain[0],q.stain[1]);
    if(name==='shrine')mark(5,x+f.nx*.2,y+1.12,z+f.nz*.2,f,1.7,1.9);
    if(name==='doorAjar'||name==='shop')mark(5,x+f.nx*.06+f.nz*(q.half+.05),y+1.78,z+f.nz*.06-f.nx*(q.half+.05),f,2.1,2.4);
    used.push([x,z,name,v]);
    const up=(!!q.high||q.top)&&name!=='stair';
    if(!up&&q.half>.3){const s=q.solid?.[1]??.2;for(const e of q.half>.8?[-.6,0,.6]:[0])taken.push([x+f.nz*q.half*e+f.nx*s*.5,z-f.nx*q.half*e+f.nz*s*.5,q.half>.8?q.half*.42:q.half])}
    for(let j=i;j<i+need;j++){const c=cols[j];c.part=true;if(!up){c.use=false;c.ok=c.ok&&name==='window'}if(q.wall>2)c.full=true}
    if(q.wall>3)big=i;
    i+=need+Math.round((rng.chance(.35)?rng.range(.5,1.2):rng.range(1.4,3.6))/step);
    yield;
  }
  // A stone rubbed round by wheels and loads where a wall ends on the lane.
  for(const [c,s] of [[cols[1],-1],[cols.at(-2),1]]){
    if(!c?.ok||!(c.room>2)||!home(c.x-f.nx*.4,c.z-f.nz*.4)||!rng.chance(.3))continue;
    const x=c.x-f.nz*s*.75,z=c.z+f.nx*s*.75;
    if(hit(x,c.y+.7,z)===-2&&free(c.x-f.nz*s*.2,c.z+f.nx*s*.2,.3)){const px=c.x-f.nz*s*.16,pz=c.z+f.nx*s*.16;const kind=rng.int(0,2);if(used.some(u=>u[2]==='cornerStone'&&Math.hypot(u[0]-px,u[1]-pz)<4))continue;
      place('cornerStone',kind,px,c.y,pz,f);taken.push([px,pz,.24]);used.push([px,pz,'cornerStone',kind])}
  }
}
