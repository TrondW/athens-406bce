// H. A. Thompson, Hesperia 6 (1937), pp. 36–37, fig. 24.
// The pitch and width of the pans derive from finds. The column heights
// are limits in his restoration. The joints and coffer grid are conjectural.
import {MeshBuilder,boxC} from './geom.js';
import {agoraStoa,northStoaBase} from './agora-stoa.js';

export function zeusSection({W,D,stoaPlan}) {
  const order=agoraStoa({W,D,stoaPlan});
  const {width,depth}=order.wing;
  const doric=5.5*order.exterior.diameter, ionic=9*order.inner.diameter;
  const floor=.325, step=.30, beamH=.50, ridge=floor+ionic+beamH;
  const span=(W-width)/2, front=D/2+depth, pitch=1/4.7;
  const spring=step+doric, frieze=spring+1.28;
  // Perimeter bearings only. A slab across the whole plan would conceal
  // the Ionic capitals and bisect the inclined timber ceiling.
  const runs=[[0,-D/2+.4,W,.8],[0,D/2-.45,W-2*width+1.8,.98]];
  for(const s of [-1,1])runs.push(
    [s*(W/2-.4),depth/2,.8,D+depth],
    [s*(W/2-width+.41),D/2+depth/2,.9,depth],
    [s*span,front-.45,width,.99]);
  return {W,D,order,width,depth,doric,ionic,beamH,ridge,span,front,pitch,
    spring,frieze,runs,step,floor,tile:.67};
}

// Offline lighting and the walkable model share a single ground datum.
export function zeusBase(site,section,heightAt){
  return northStoaBase(site,heightAt);
}

/** Carved bands along its three fronts, over the red and blue fascia (see stoaBands). */
export function zeusBands({W,D,width,depth,span,front,frieze,ridge,pitch}){
  const eaveY=ridge+.37-pitch*(D/2+.46),leaf=frieze+.004,h=eaveY-.125-leaf,inner=W/2-width,out=[];
  const face=(x,z,length,yaw)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),at=o=>({x:x+s*o,z:z+c*o,yaw});
    out.push({...at(.075),length,key:frieze-.6833,h:.0726},{...at(.0015),length,bead:frieze-.05});
  };
  face(0,D/2+.04,W-2*width,0);
  out.push({x:0,z:D/2+.4515,length:2*(inner-.45),leaf,h});
  for(const s of [-1,1]){
    face(s*span,front+.045,width,0);
    face(s*(span-width/2-.04),front-depth/2,depth,-s*Math.PI/2);
    const a=inner-.45,b=W/2+.41,far=front+.455,near=D/2+.45;
    out.push({x:s*(a+b)/2,z:far+.0015,length:b-a,leaf,h,ends:1},
      {x:s*(a-.0015),z:(near+far)/2,yaw:-s*Math.PI/2,length:far-near,leaf,h},
      {x:s*(b+.0015),z:(far-D/2)/2,yaw:s*Math.PI/2,length:far+D/2,leaf,h});
  }
  return out;
}

function member(m,a,b,width,height,bevel=0) {
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const flat=Math.hypot(dx,dz);
  m.push().translate(x+dx/2,y+dy/2,z+dz/2)
    .rotateY(Math.atan2(dx,dz)).rotateX(-Math.atan2(dy,flat));
  boxC(m,0,0,0,width,height,Math.hypot(flat,dy),bevel);
  m.pop();
}

export function zeusRoof(p){
  const {span,front,pitch,ridge,runs,spring,frieze,beamH,tile,D,width}=p;
  const stone=new MeshBuilder(),timber=new MeshBuilder(),pan=new MeshBuilder(),cap=new MeshBuilder();
  const eave=D/2+.46,half=width/2+.46,tip=front+.46;
  const surface=.37, underside=.245;
  const eaveY=ridge+surface-pitch*eave;
  for(const [x,z,w,d] of runs){
    boxC(stone,x,(spring+frieze)/2,z,w,frieze-spring,d,.009);
    boxC(stone,x,(frieze+eaveY)/2,z,w+.82,eaveY-frieze,d+.82,.014);
  }
  boxC(timber,0,ridge-beamH/2,0,2*p.order.inner.xs.at(-1)+.73,beamH,.51,.013);
  for(const s of [-1,1]){
    boxC(timber,s*span,ridge-beamH/2,front/2,.49,beamH,front,.012);
    // Plain wing pediments. The disposition of the figures is uncertain.
    const a=[s*span-half,eaveY,front],b=[s*span+half,eaveY,front],c=[s*span,ridge+surface,front];
    stone.triP(a,b,c);
    stone.triP(c,b,a);
    for(const v of [a,b])member(stone,v,c,.29,.16,.01);
  }
  // Each plane is clipped along two diagonal joints. In local coordinates
  // u runs along its ridge and v descends the slope. No intersecting gables.
  function plane(point,run,lo,hi,addRidge){
    const at=(u,v,h)=>point(u,ridge+h-pitch*v*eave/run,v);
    const corners=h=>[at(lo(0),0,h),at(lo(run),run,h),at(hi(run),run,h),at(hi(0),0,h)];
    const top=corners(surface),bottom=corners(underside);
    const [a,b,c]=top;
    if((b[2]-a[2])*(c[0]-a[0])<(b[0]-a[0])*(c[2]-a[2])){
      top.reverse();bottom.reverse();
    }
    pan.quadP(...top);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      pan.quadP(top[j],top[i],bottom[i],bottom[j]);
    }
    timber.quadP(...bottom.reverse());
    const low=Math.min(lo(0),lo(run)),high=Math.max(hi(0),hi(run));
    const bound=(u,f)=>run*(u-f(0))/(f(run)-f(0));
    for(let k=Math.ceil(low/tile);k<=Math.floor(high/tile);k++){
      const u=k*tile;
      const start=Math.max(0,u<lo(0)?bound(u,lo):0,u>hi(0)?bound(u,hi):0);
      const end=Math.min(run,u<lo(run)?bound(u,lo):run,u>hi(run)?bound(u,hi):run);
      if(end-start<.18)continue;
      member(timber,at(u,start,.119),at(u,end,.119),.128,.244,.006);
      member(cap,at(u,start,surface+.027),at(u,end,surface+.027),.129,.069,.013);
    }
    for(let i=1;i<=7;i++){
      const v=i*run/8;
      member(timber,at(lo(v),v,.187),at(hi(v),v,.187),.082,.128,.005);
      member(pan,at(lo(v),v,surface),at(hi(v),v,surface),.06,.026);
    }
    if(addRidge)member(cap,at(lo(0),0,surface+.054),at(hi(0),0,surface+.054),.22,.135,.02);
  }
  for(const s of [-1,1]){
    plane((u,y,v)=>[u,y,s*v],eave,v=>-span+s*v*half/eave,v=>span-s*v*half/eave,s>0);
    for(const dir of [-1,1]){
      plane((u,y,v)=>[s*(span+dir*v),y,u],half,v=>-dir*v*eave/half,()=>tip,dir>0);
      const joint=h=>[s*(span+dir*half),eaveY-surface+h,-dir*eave];
      member(timber,[s*span,ridge+.09,0],joint(.09),.24,.33,.009);
      member(cap,[s*span,ridge+surface+.038,0],joint(surface+.038),.19,.112,.014);
    }
  }
  // Doric fascia. Retain the painted bands and omit the sculpted
  // metopes for which Thompson found no evidence on the stoa.
  const blue=new MeshBuilder(),red=new MeshBuilder();
  function facade(x,z,length,angle,triglyphs){
    for(const m of [blue,red])m.push().translate(x,frieze,z).rotateY(angle);
    boxC(red,0,-.647,.035,length,.073,.077);
    for(const u of triglyphs){
      boxC(blue,u,-.31,.039,.405,.572,.083,.004);
      for(const dx of [-.134,0,.134])boxC(blue,u+dx,-.31,.088,.086,.531,.033);
      boxC(blue,u,-.712,.057,.43,.065,.081);
      for(let i=0;i<6;i++)boxC(blue,u+(i-2.5)*.067,-.759,.074,.035,.046,.039);
    }
    blue.pop();red.pop();
  }
  const axes=n=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*1.006);
  facade(0,D/2+.04,p.W-2*width,0,p.order.triglyphs.filter(x=>Math.abs(x)<p.W/2-width));
  for(const s of [-1,1]){
    facade(s*span,front+.045,width,0,axes(11));
    facade(s*(span-width/2-.04),front-p.depth/2,p.depth,-s*Math.PI/2,axes(6));
  }
  return {stone:stone.geometry(),timber:timber.geometry(),pan:pan.geometry(),cap:cap.geometry(),
    blue:blue.geometry(),red:red.geometry()};
}
