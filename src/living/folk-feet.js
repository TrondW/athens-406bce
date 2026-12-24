// Where the feet of the townspeople are. A foot is either on the ground, and
// then it keeps its place in the world whatever the body does, or on its way
// to the next place, which is chosen ahead of the body as a walker does. The
// movement tables only give the shape: when each foot lifts, how it rolls and
// how it travels. Someone who stops, turns or steps aside takes real steps.
//
// folk-pose.js bends the legs of near people to these places. Farther off the
// shader leans each leg by the difference (ox, oy + lift, oz).
import {GAIT,PLAIN,ran,runReach,settle,UNDER} from './folk-gait.js';
import {RUN,SKIP} from './folk-clips.js';
export {GAIT};
export const ease=m=>m*m*(3-2*m);
const TAU=Math.PI*2,fract=v=>v-Math.floor(v),clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
const wrap=a=>a-TAU*Math.round(a/TAU),glide=t=>t*t*t*(t*(6*t-15)+10);
// The foot at rest: ankle over the floor, ball ahead of it, heel behind it.
export const FOOT={ball:.138,heel:.055};
// One row and foot of a table: x and z of the ankle over a flat sole, height
// of the part that touches, pitch (toes up is more), turn, roll, pitch of the
// toes, and the leg from hip to ankle.
export const SOLE=8;

/** Read the feet and arms out of a movement table, once. */
export function soles(rig,table,speed){
  const {width,rows,clips}=table,data=table.texture.image.data,W=width*4,sole=new Float32Array(rows*2*SOLE),hip=new Float32Array(rows*3),arms=new Float32Array(rows*4),toe=[0,0];
  const rest=n=>{const m=rig.rest[rig.index[n]].elements;return [m[12],m[13],m[14]]};
  const at=(row,b,p,k)=>{const o=row*W+b*12+k*4;return data[o]*p[0]+data[o+1]*p[1]+data[o+2]*p[2]+data[o+3]};
  const along=(row,b,x,z,k)=>{const o=row*W+b*12+k*4;return data[o]*x+data[o+2]*z},asin=v=>Math.asin(clamp(v,-1,1));
  const P=rest('Pelvis');
  for(const i of [0,1]){
    const s=i?'R':'L',A=rest(s+'_Foot'),B=rest(s+'_Toe0'),H=rest(s+'_Thigh'),[f,t,h]=['_Foot','_Toe0','_Thigh'].map(n=>rig.index[s+n]);
    const out=toe[i]=Math.atan2(B[0]-A[0],B[2]-A[2]),sn=Math.sin(out),cs=Math.cos(out),heel=[A[0]-sn*FOOT.heel,0,A[2]-cs*FOOT.heel],ball=[A[0]+sn*FOOT.ball,0,A[2]+cs*FOOT.ball];
    const U=rest(s+'_UpperArm'),E=rest(s+'_Forearm'),N=rest(s+'_Hand'),u=rig.index[s+'_UpperArm'],e=rig.index[s+'_Forearm'],x=[0,0,0],y=[0,0,0];
    for(let row=0;row<rows;row++){
      const o=(row*2+i)*SOLE,th=asin(along(row,f,sn,cs,1)),yaw=Math.atan2(along(row,f,sn,cs,0),along(row,f,sn,cs,2)),p=th>0?heel:ball,off=th>0?FOOT.heel:-FOOT.ball;
      sole[o]=at(row,f,p,0)+Math.sin(yaw)*off;sole[o+1]=at(row,f,p,2)+Math.cos(yaw)*off;sole[o+2]=at(row,f,p,1);sole[o+3]=th;sole[o+4]=wrap(yaw-out);
      sole[o+5]=asin(along(row,f,cs,-sn,1));sole[o+6]=asin(along(row,t,sn,cs,1));
      sole[o+7]=Math.hypot(at(row,h,H,0)-at(row,f,A,0),at(row,h,H,1)-at(row,f,A,1),at(row,h,H,2)-at(row,f,A,2));
      // How far forward the upper arm hangs, and the bend of the elbow.
      for(let k=0;k<3;k++){const j=at(row,u,E,k);x[k]=j-at(row,u,U,k);y[k]=at(row,e,N,k)-j}
      arms[row*4+i]=Math.atan2(x[2],-x[1]);arms[row*4+2+i]=Math.acos(clamp((x[0]*y[0]+x[1]*y[1]+x[2]*y[2])/(Math.hypot(...x)*Math.hypot(...y)),-1,1));
    }
  }
  for(let row=0;row<rows;row++)for(let k=0;k<3;k++)hip[row*3+k]=at(row,rig.index.Pelvis,P,k);
  const gaits={},trunk=new Float32Array((rows+1)*TRUNK),beat=speed*(clips.walk?.seconds??1);
  for(const [name,c] of Object.entries(clips))if(GAIT.test(name)){
    if(name==='skip'){gaits[name]=hops(sole,c,hip,beat);continue}
    gaits[name]=/^run/.test(name)?contacts(sole,arms,c,RUN.span/c.seconds,hip,.20):even(contacts(sole,arms,c,speed,hip),beat);
    if(!/^run/.test(name))turns(data,W,rig,c,trunk,hip);
  }
  // How high the hips are when astride, for the back of a horse.
  return {sole,toe,hip,arms,gaits,trunk,seat:hip[(clips.ride?.row??0)*3+1]};
}

/** How the hips (tip, turn, pitch) and the breast (tip, turn) of a recorded walk move about their mean. folk-pose.js takes most of it away
 * and gives everyone his own: one man's lumpy hips on a whole city are seen at once. The last two say how far the hips must go to the side and
 * forward to be the same on both steps: the recorded man surges on one of them only. */
export const TRUNK=7;
function turns(data,W,rig,c,out,hip){
  const n=c.frames,p=rig.index.Pelvis*12,b=rig.index.Spine2*12,mean=[0,0,0,0,0];
  for(let f=0;f<=n;f++){
    const o=(c.row+f)*W,at=(c.row+f)*TRUNK,v=[Math.asin(clamp(data[o+p+4],-1,1)),Math.atan2(-data[o+p+8],data[o+p]),Math.atan2(data[o+p+9],data[o+p+5]),Math.asin(clamp(data[o+b+4],-1,1)),Math.atan2(-data[o+b+8],data[o+b])];
    for(let k=0;k<5;k++){out[at+k]=v[k];if(f<n)mean[k]+=v[k]/n}
  }
  for(let f=0;f<=n;f++)for(let k=0;k<5;k++)out[(c.row+f)*TRUNK+k]-=mean[k];
  let mid=0;for(let f=0;f<n;f++)mid+=hip[(c.row+f)*3]/n;const half=(f,k)=>{const x=(f+n/2)%n,a=Math.floor(x);return mix(hip[(c.row+a)*3+k],hip[(c.row+(a+1)%n)*3+k],x-a)};
  for(let f=0;f<=n;f++){const o=(c.row+f)*TRUNK,h=(c.row+f%n)*3;out[o+5]=mid-(half(f%n,0)+hip[h])/2;out[o+6]=(half(f%n,2)-hip[h+2])/2}
}
/** The recorded man limps: 55 parts of his stride are one step and 45 the other. Here both are alike; who limps does so by his own manner.
 * rec keeps the recorded moments, so that the roll of a foot can be read at the right one. cycle: ground covered in a stride. */
function even(g){
  g.rec={on:[...g.on],off:[...g.off]};const gap=(fract(g.on[1]-g.on[0])-.5)/2,bears=(fract(g.off[0]-g.on[0])+fract(g.off[1]-g.on[1]))/2;
  for(const k of ['ahead','behind','heel'])g[k][0]=g[k][1]=(g[k][0]+g[k][1])/2;
  g.on=[fract(g.on[0]+gap),fract(g.on[1]-gap)];g.off=g.on.map(v=>fract(v+bears));return g;
}
/** The hips rise over the standing leg and sink between two steps: mean height, then size and phase of the second and fourth wave of a stride. */
function heave(hip,c){
  const n=c.frames,out=[0,0,0,0,0];
  for(let f=0;f<n;f++)out[0]+=hip[(c.row+f)*3+1]/n;
  for(const k of [2,4]){let a=0,b=0;for(let f=0;f<n;f++){const x=TAU*k*f/n,v=2*hip[(c.row+f)*3+1]/n;a+=v*Math.cos(x);b+=v*Math.sin(x)}out[k-1]=Math.hypot(a,b);out[k]=Math.atan2(b,a)/TAU/k}
  return out;
}
/** A swing as a path through the world: how far the foot has come, how high, how far out. cycle: ground covered in a stride. */
function flight(smooth,on,off,cycle){
  const swing=fract(on-off),N=24,travel=new Float32Array(N+1),shape=new Float32Array((N+1)*2);
  for(let s=0;s<=N;s++){const p=off+swing*s/N;travel[s]=smooth(p,1)+cycle*swing*s/N;shape[2*s]=smooth(p,2);shape[2*s+1]=smooth(p,0)}
  const a=travel[0],z=travel[N],y0=shape[0],y1=shape[2*N],x0=shape[1],x1=shape[2*N+1];let top=0;
  for(let s=0;s<=N;s++){travel[s]=top=Math.max(top,clamp((travel[s]-a)/(z-a),0,1));shape[2*s]=Math.max(0,shape[2*s]-mix(y0,y1,s/N));shape[2*s+1]-=mix(x0,x1,s/N)}
  // It leaves the ground softly: the recorded foot is already on its way up at that moment.
  shape[2]*=.45;shape[4]*=.80;travel[N]=1;return [travel,shape];
}
/** A skip: every foot leaves the ground twice in a stride, once for a short hop on to itself and once to go past the other. */
function hops(sole,c,hip,cycle){
  const n=c.frames,read=(i,k,j)=>sole[((c.row+((k%n)+n)%n)*2+i)*SOLE+j],scale=cycle/SKIP.span,g={skips:true,heave:heave(hip,c),both:[]};
  for(const i of [0,1]){
    const smooth=(p,j)=>{const f=fract(p)*n,a=Math.floor(f);return mix(read(i,a,j),read(i,a+1,j),f-a)},first=c.lands+i*.5;
    g.both[i]=[[SKIP.hop,SKIP.up],[1,SKIP.off]].map(([on,off])=>{
      on=fract(first+on);off=fract(first+off);const [travel,shape]=flight(smooth,on,off,SKIP.span);
      return {on,off,ahead:smooth(on,1)*scale,behind:smooth(off,1)*scale,wide:smooth(on,0),heel:smooth(on,3),travel,shape};
    });
  }
  return g;
}
/** When each foot of a walk meets and leaves the ground, and how it travels in between. */
export function contacts(sole,arms,c,speed,hip,bears=.42){
  const n=c.frames,fps=n/c.seconds,read=(i,k,j)=>sole[((c.row+((k%n)+n)%n)*2+i)*SOLE+j],g={on:[0,0],off:[0,0],wide:[0,0],ahead:[0,0],behind:[0,0],heel:[0,0],heave:heave(hip,c),travel:[],shape:[],arm:[0,0,0,0]};
  for(const i of [0,1]){
    let far=0;for(let k=0;k<n;k++)if(read(i,k,1)>read(i,far,1))far=k;
    const back=k=>(read(i,k,1)-read(i,k+1,1))*fps,smooth=(p,j)=>{const f=fract(p)*n,a=Math.floor(f);return mix(read(i,a,j),read(i,a+1,j),f-a)};
    // On: the reaching foot goes back with the ground, and the heel is down.
    let k=far,low=9;while(back(k)<speed*.6&&k<far+n)k++;
    for(let j=k;j<k+n*.3;j++)low=Math.min(low,read(i,j,2));
    const cross=high=>{const h0=read(i,k-1,2),h1=read(i,k,2);return fract((k-1+clamp((high-h0)/((h1-h0)||1e-3),0,1))/n)};
    while(read(i,k,2)>low+.011&&k<far+n)k++;
    const on=g.on[i]=cross(low+.011);
    // Off: the ball leaves the ground.
    k+=Math.round(n*bears);low=read(i,k,2);while(read(i,k,2)<low+.024&&k<far+2*n)k++;
    const off=g.off[i]=cross(low+.024);
    [g.travel[i],g.shape[i]]=flight(smooth,on,off,speed*c.seconds);g.ahead[i]=smooth(on,1);g.behind[i]=smooth(off,1);g.heel[i]=smooth(on,3);
    const mid=fract(off-on);g.wide[i]=(smooth(on+mid*.25,0)+smooth(on+mid*.5,0)+smooth(on+mid*.75,0))/3;
    for(let f=0;f<n;f++){g.arm[i]+=arms[(c.row+f)*4+i]/n;g.arm[2+i]+=arms[(c.row+f)*4+2+i]/n}
  }
  return g;
}

const near=v=>v-Math.round(v),two=()=>[0,0],both={on:two(),off:two(),ahead:two(),behind:two(),wide:two(),heel:two(),arm:null,travel:[new Float32Array(25),new Float32Array(25)],shape:[new Float32Array(50),new Float32Array(50)],heave:null,flies:null,rec:null,beat:0,half:0,skips:false};
const mine={on:two(),off:two(),ahead:two(),behind:two(),wide:two(),heel:two(),arm:null,travel:two(),shape:two(),heave:null,flies:null,rec:null,beat:0,half:0,skips:false};
/** The footfalls of p in walk act, or of the run, or of anything between the two: times, places and paths go over together. beat: when the
 * left foot lands, half: from there to the middle of its stand. The walk is his own: how long each foot stays, how far ahead it lands, and
 * whoever spares a leg puts the other foot down sooner. Valid until the next call. */
export function footfalls(S,p,act){
  const G=S.feet.gaits,r=ran(p),g=p.manner??PLAIN,k=p.stride||1,w=mine;let W=G[/^run/.test(act)?'walk':act]??G.walk;
  w.flies=null;w.skips=false;
  if(W.skips){
    const phi=(act===p.act?p.time:p.wasTime)/S.clips.walk.seconds,X=G.walk;w.arm=X.arm;w.heave=X.heave;w.rec=null;w.flies=W.heave;w.skips=true;w.beat=W.both[0][1].on;w.half=.25;
    for(const i of [0,1]){const [hop,main]=W.both[i],q=fract(phi-main.on)<SKIP.hop?hop:main;w.on[i]=q.on;w.off[i]=q.off;w.ahead[i]=q.ahead;w.behind[i]=q.behind;w.wide[i]=q.wide;w.heel[i]=q.heel;w.travel[i]=q.travel;w.shape[i]=q.shape}
    return w;
  }
  const cycle=S.speed*S.clips.walk.seconds,lame=.05*g.uneven;
  for(let i=0;i<2;i++){
    const less=i?-lame:lame,on=W.on[i]-(i?Math.max(0,lame):Math.max(0,-lame))-g.stay/2;w.on[i]=fract(on);w.off[i]=fract(on+fract(W.off[i]-W.on[i])+g.stay-less);
    w.ahead[i]=W.ahead[i]+g.reach/k+g.stay/2*cycle;w.behind[i]=W.behind[i]+g.reach/k-(g.stay/2-less)*cycle;w.wide[i]=W.wide[i];w.heel[i]=W.heel[i];w.travel[i]=W.travel[i];w.shape[i]=W.shape[i];
  }
  w.arm=W.arm;w.heave=W.heave;w.rec=W.rec;w.beat=w.on[0];w.half=fract(w.off[0]-w.on[0])/2;
  if(p.was==='skip'&&p.mix>0)w.flies=G.skip?.heave;
  const R=r>0?G[/^run/.test(p.was)?p.was:p.act]??G.run:null;if(!R?.heave)return w;W=w;
  const C=both,reach=runReach(p.speed??2.8,p.look.tall),bears=Math.min(.46,reach/(k*S.speed*S.clips.walk.seconds)),fore=RUN.ahead/(RUN.span*RUN.duty)*reach/k;
  for(const i of [0,1]){
    const on=C.on[i]=fract(W.on[i]+near(R.on[i]-W.on[i])*r),down=fract(W.off[i]-W.on[i]);C.off[i]=fract(on+mix(down,bears,r));
    C.ahead[i]=mix(W.ahead[i],fore,r);C.behind[i]=mix(W.behind[i],fore-reach/k,r);C.wide[i]=mix(W.wide[i],R.wide[i],r);C.heel[i]=mix(W.heel[i],R.heel[i],r);
    for(let j=0;j<25;j++)C.travel[i][j]=mix(W.travel[i][j],R.travel[i][j],r);for(let j=0;j<50;j++)C.shape[i][j]=mix(W.shape[i][j],R.shape[i][j],r);
  }
  C.arm=W.arm;C.heave=W.heave;C.flies=R.heave;C.rec=W.rec;C.beat=C.on[0];C.half=fract(C.off[0]-C.on[0])/2;return C;
}
const line=(t,s,step=1,j=0)=>{const n=t.length/step-1,f=clamp(s,0,1)*n,a=Math.min(Math.floor(f),n-1);return mix(t[a*step+j],t[(a+1)*step+j],f-a)};
/** The recording lets the toes fall while the heel is still in the air. Here they stay up until it is down. */
export const strike=(C,i,phi)=>{const x=wrap((phi-C.on[i])*TAU)/TAU/.13;return Math.abs(x)<1?.062*(1-x*x)**2:0};
/** The recorded moment that shows foot i as it is at phi in his own walk. r: the share of the run, which keeps its own clock. */
const moment=(C,i,phi,r)=>{
  const o=C.rec;if(!o)return phi;const s=fract(phi-C.on[i]),d=fract(C.off[i]-C.on[i]),D=fract(o.off[i]-o.on[i]),q=o.on[i]+(s<d?s/d*D:D+(s-d)/(1-d)*(1-D));return r?phi+near(q-phi)*(1-r):q;
};
/** His walk as footfalls() has it, while he goes over into a skip: only the moments. */
const steps={on:two(),off:two(),rec:null};
function footed(S,p){
  const W=S.feet.gaits[p.was]??S.feet.gaits.walk,g=p.manner??PLAIN,lame=.05*g.uneven;steps.rec=W.rec;
  for(let i=0;i<2;i++){const on=W.on[i]-(i?Math.max(0,lame):Math.max(0,-lame))-g.stay/2;steps.on[i]=fract(on);steps.off[i]=fract(on+fract(W.off[i]-W.on[i])+g.stay-(i?-lame:lame))}
  return steps;
}
/** The row of a movement at time t, with its fraction. */
export const rowAt=(S,act,t)=>{const c=S.clips[act]??S.clips.idle,u=t/c.seconds;return c.row+(c.loop?(u-Math.floor(u))*c.frames:clamp(u,0,.9999)*c.frames)};
function read(S,row,i,out){const r=Math.floor(row),k=row-r,o=(r*2+i)*SOLE,t=S.feet.sole;for(let j=0;j<SOLE;j++)out[j]=t[o+j]+(t[o+2*SOLE+j]-t[o+j])*k}

const STAND=0,SWING=1,STEP=2,A=new Float64Array(SOLE),B=new Float64Array(SOLE);
const newFoot=()=>({x:0,y:0,z:0,yaw:0,out:0,h:0,pitch:0,roll:0,toe:0,tilt:0,long:.8,was:0,down:true, // what the pose needs
  free:0,pull:0,nx:0,ny:0,nz:0,np:0,sw:.4,mode:STAND,t:0,took:.4,s0:0,sp:0,known:0,snap:0,fresh:false,need:0,fx:0,fy:0,fz:0,fyaw:0,fh:0,fp:0,keep:false,kx:0,kz:0,gx:0,gy:0,gz:0,gyaw:0,px:0,pz:0,tx:0,tz:0, // the step under way
  ox:0,oy:0,oz:0,lift:0}); // for the shader
/** speed (m/s, forward), accel (m/s2), turn (rad/s, left is more), load (share on the left leg), walk (0 standing to 1 walking), grade. */
const newMove=()=>({x:NaN,z:NaN,yaw:0,speed:0,accel:0,push:0,turn:0,load:.5,walk:0,skips:false,phase:0,grade:0,base:0,climb:0,snap:0,step:0,rate:1,fore:0,sink:0,dt:0,busy:0,act:'',stand:0,air:0,sway:0,swing:0,over:0,wait:0,n:0,tick:0,solved:-9,hip:0,fall:0,goal:0,deep:0});
/** A number of his own for everyone. The named people of the story have a word for an id. */
export const seedOf=p=>typeof p.id==='number'?p.id:(p.id?.length??0)*7.3+(p.id?.charCodeAt?.(p.id.length-1)??0);
/** Breath and the slow change of weight from leg to leg. Never twice alike, never in step with a neighbour. */
export function idle(p,dt,still=.5){
  const b=p.move??=newMove(),s=seedOf(p);if(!b.air)b.air=s*2.399%TAU;
  b.air+=dt*(1.25+.25*Math.sin(s*3.7))*(p.manner?.breath??1);
  if((b.wait-=dt)<0){const r=k=>{const v=Math.sin(s*37.1+b.n*91.7+k*47.3)*43758.5453;return v-Math.floor(v)};b.n++;b.wait=(3.5+11*r(1))*(1.3-.6*still);b.over=(r(2)*2-1)*(.4+.6*r(3))}
  // A damped spring: about a second and a half from one leg to the other.
  b.swing+=((b.over-b.sway)*7.5-b.swing*4.6)*dt;b.sway+=b.swing*dt;
  return b;
}

/** What hangs from a hand goes after it: a pendulum a foot long, slowed by the
 * fist that holds it. Starts, stops, turns and the swing of the arm drive it. */
function dangle(p,dt,b,gait){
  const h=p.hang??={x:0,z:0,wet:0,vx:0,vz:0},t=Math.min(dt,.05),fore=b.accel+(gait?1.5*Math.min(1.3,b.speed)*Math.sin(TAU*(b.phase-.02)):0),side=b.speed*b.turn;
  h.vz+=(-34*h.z-6.5*h.vz-fore*3.4)*t;h.z+=h.vz*t;h.vx+=(-34*h.x-6.5*h.vx-side*3.4)*t;h.x+=h.vx*t;
  h.wet+=(Math.min(1,Math.hypot(h.vx,h.vz)*1.4)-h.wet)*(1-Math.exp(-3*t));
}

/** One step of time for one person. ground(x,z) gives the floor. */
export function stepFeet(p,dt,S,ground){
  if(p.turns)settle(p,dt);
  const L=p.look,tall=L.tall,wide=tall*(L.broad??1),g=p.manner??PLAIN,b=idle(p,dt,g.still);
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),dx=p.x-b.x,dz=p.z-b.z,fresh=!p.feet||!(Math.hypot(dx,dz)<1.1),F=p.feet??=[newFoot(),newFoot()];
  // Whoever was put on a plinth, a deck or a step stands level with it.
  const own=p.post?.people?.[p.member],level=!!own&&(!!own.lift||own.y!=null)&&!p.round;
  const floorAt=(x,z)=>{if(level)return p.y;const y=ground(x,z);return Math.abs(y-p.y)>.45?p.y:y};
  // A sole comes down on the very street that is drawn there. ground() lies a finger higher on a slope, for bodies that are carried as one piece.
  const under=ground.sole??ground,soleAt=(x,z)=>{if(level)return p.y;const y=under(x,z);return Math.abs(y-p.y)>.45?p.y:y};
  // How the body moves, whoever moves it.
  if(fresh)b.speed=b.accel=b.turn=b.push=0;
  else if(dt>0){
    const v=(dx*sn+dz*cs)/dt,w=wrap(p.yaw-b.yaw)/dt,was=b.speed;
    b.speed+=(v-b.speed)*(1-Math.exp(-14*dt));b.turn+=(w-b.turn)*(1-Math.exp(-11*dt));b.accel+=((b.speed-was)/dt-b.accel)*(1-Math.exp(-7*dt));b.push+=(b.accel-b.push)*(1-Math.exp(-7*dt));
  }
  b.x=p.x;b.z=p.z;b.yaw=p.yaw;b.dt=dt;b.tick++;
  const gait=GAIT.test(p.act),m=p.mix>.001?ease(p.mix):0,was=m>0&&GAIT.test(p.was),G=b.walk=gait?was||!m?1:1-m:was?m:0;
  const ra=rowAt(S,p.act,p.time),rb=m?rowAt(S,p.was,p.wasTime):ra,C=footfalls(S,p,p.act),k=p.stride??1,phi=b.phase=gait?fract(p.time/S.clips[p.act].seconds):was?fract(p.wasTime/S.clips[p.was].seconds):0;
  // Whoever runs in a long garment cannot throw the heels up behind. The faster he runs, the higher they come.
  const hop=p.act==='skip'?1-m:was&&p.was==='skip'?m:0,tip=mix(g.tip,1,hop),raise=C.skips?mix(.55,1,hop):b.step>.15?Math.min(.88,g.lift):g.lift,runs=p.run??0,low=1-.5*runs*+(L.sex==='women'||L.dress==='himation'),kick=1+runs*clamp(.10*(b.speed/Math.sqrt(tall)-2.8),-.1,.3);
  const span=S.speed*S.clips.walk.seconds*tall*k,small=mix(.35,1,Math.min(1,k)); // ground covered in a whole stride; a short step rolls less
  // Nobody comes to rest twice with his feet in the same places.
  const came=!gait&&GAIT.test(b.act)&&!fresh;
  if(b.act!==p.act){if(!gait&&(GAIT.test(b.act)||!b.act||b.stand<0))b.stand=1+Math.abs(Math.sin(p.x*12.9+p.z*78.2+seedOf(p))*43758.5%1);b.act=p.act}
  // Where he will stand, if he is about to: metres ahead (see brakes() in folk-gait.js).
  const rest=p.rest>=0&&!(b.step>.15)?p.rest:NaN,here=UNDER*tall;
  const goal=(f,x,z,yaw,X,Z)=>{const s=Math.sin(yaw),c=Math.cos(yaw);f.gx=X+(x*c+z*s)*wide;f.gz=Z+(z*c-x*s)*wide;f.gyaw=yaw};
  for(const i of [0,1]){
    const f=F[i],side=i?-1:1,out=p.exact&&!gait?0:side*g.out,now=gait||was?fract(moment(C,i,phi,runs)):0;read(S,gait?S.clips[p.act].row+now*S.clips[p.act].frames:ra,i,A);
    const x=A[0],z=A[1];
    if(m){read(S,was?S.clips[p.was].row+(hop?C.skips?moment(footed(S,p),i,phi,0):phi:now)*S.clips[p.was].frames:rb,i,B);for(let j=2;j<SOLE;j++)A[j]+=(B[j]-A[j])*m}
    f.long=A[7];f.roll=A[5];f.out=S.feet.toe?.[i]??0;
    if(gait){
      const swing=fract(C.on[i]-C.off[i]),left=fract(C.on[i]-phi),c=S.clips[p.act],late=runs<.5&&!C.skips?strike(C,i,phi)*(1-2*runs):0;
      if(late){read(S,c.row+fract(now-late)*c.frames,i,B);A[3]=mix(B[3],A[3],m);A[6]=mix(B[6],A[6],m)}
      if(fresh){
        goal(f,x+side*g.wide*.5,z*k,p.yaw,p.x,p.z);f.x=f.gx;f.z=f.gz;f.yaw=p.yaw+out;f.y=soleAt(f.x,f.z);f.h=f.tilt=0;f.mode=STAND;
        if(left<swing){const since=swing-left;goal(f,C.wide[i]+side*g.wide*.5,C.behind[i]*k,p.yaw,p.x-sn*span*since,p.z-cs*span*since);f.x=f.gx;f.z=f.gz}
      }
      // The clock tells when a foot leaves the ground. One that is already too
      // far behind, because he turns or changes his pace, does not wait for it.
      const set=!f.mode&&Math.abs((f.x-p.x)*sn+(f.z-p.z)*cs+here-rest)<.09*tall; // a foot on that place stays
      if(b.skips!==C.skips&&f.mode===SWING&&!fresh)f.mode=STAND; // from walk to skip or back: the foot in the air goes on from where it is
      // When the leg behind is at its end the foot comes away. It is not dragged.
      const air=C.skips?left<swing:f.mode===SWING?left<f.sw+.05:!set&&left<swing+(f.pull>.004?.06:0)||!set&&!fresh&&!f.mode&&b.step<.15&&left<swing+.25&&(f.x-p.x)*sn+(f.z-p.z)*cs<(C.behind[i]*k-.05)*wide&&(!F[1-i].mode||p.run>.15);
      if(air&&f.mode!==SWING&&!(f.mode===STEP&&f.t<.35)){f.sw=Math.max(swing,left);f.s0=fresh?0:1-left/f.sw;f.mode=SWING;f.fx=f.x;f.fy=f.y;f.fz=f.z;f.fyaw=f.yaw;f.fh=f.h;f.fp=f.pitch;f.known=0}
      if(f.mode===SWING&&!air){
        if(C.skips){f.x=f.gx;f.z=f.gz}
        if(C.skips||f.h<.02&&Math.hypot(f.x-f.gx,f.z-f.gz)<.06)land(f,soleAt,tall);
        else lift(f,.24,soleAt);
      }
      if(f.mode===SWING){
        const s=clamp(1-left/f.sw,0,1),way=left*span,bend=clamp(b.turn*way/Math.max(.25,b.speed),-1,1),yaw=p.yaw+bend*.5,X=f.gx,Z=f.gz,Y=f.gyaw;
        // Where he will be when this foot comes down, and which way he will go on.
        // Before he stands no foot lands beyond that place, and a last small step is saved by a longer one.
        let fore=C.ahead[i]*k;if(rest===rest){const to=(rest-way-here)/wide;if(fore>to-.20*tall/wide)fore=Math.max(to,Math.min(fore,((f.x-p.x)*sn+(f.z-p.z)*cs-way)/wide))}
        goal(f,C.wide[i]+side*g.wide*.5,fore,p.yaw+bend+clamp(b.turn*.28,-.45,.45),p.x+Math.sin(yaw)*way,p.z+Math.cos(yaw)*way);
        const sy=Math.sin(f.gyaw),cy=Math.cos(f.gyaw);
        // He sees a flight of steps or a steep place one step ahead.
        if(!f.known){const o=F[1-i],run=(f.gx-o.x)*sy+(f.gz-o.z)*cy+.4;b.fore=run>.3?clamp((floorAt(f.gx+sy*.4,f.gz+cy*.4)-o.y)/run,-.6,.6):0}
        if(!f.known||f.known<2&&s>.35){f.snap=onTread(f.gx,f.gz,sy,cy,floorAt,F[1-i],tall);f.fresh=true;f.tx=f.gx+sy*f.snap;f.tz=f.gz+cy*f.snap;b.step=f.snap?Math.hypot(f.tx-F[1-i].x,f.tz-F[1-i].z):0}
        // A place on a tread is kept once he has looked twice.
        if(f.snap&&s>.35){f.gx=f.tx;f.gz=f.tz}else{f.gx+=sy*f.snap;f.gz+=cy*f.snap}
        // The foot is to land when the body has come within half a step of it, however he slows: that sets the clock.
        if(b.step>.15&&s<.92)b.rate=clamp(way/Math.max(.02,(f.gx-p.x)*sn+(f.gz-p.z)*cs-.46*b.step),.55,1.5);
        if(f.known){const e=1-Math.exp(-(f.snap?16:(1-s)*(1-s)*26)*dt);f.gx=X+(f.gx-X)*e;f.gz=Z+(f.gz-Z)*e;f.gyaw=Y+wrap(f.gyaw-Y)*e;
          // Near an edge he keeps to the tread he looked at, or the foot would fall down the next one.
          if(f.known===2&&!f.snap&&(b.fore||b.grade>.05||b.grade<-.05)&&Math.abs(floorAt(f.gx,f.gz)-f.gy)>.07){f.gx=X;f.gz=Z}}
        if(f.fresh){const set=f.snap&&s>.35;f.gy=soleAt(set?f.tx:f.gx,set?f.tz:f.gz);f.known=s>.35?2:1;f.fresh=false}
        const t0=f.s0?line(C.travel[i],f.s0):0,e=clamp((line(C.travel[i],s)-t0)/Math.max(.02,1-t0),0,1),u=clamp((s-f.s0)/Math.max(.05,1-f.s0),0,1),bow=(line(C.shape[i],s,2,1)-(f.s0?line(C.shape[i],f.s0,2,1)*(1-u):0))*wide*.7,rise=f.gy-f.fy;
        f.x=mix(f.fx,f.gx,e)+cs*bow;f.z=mix(f.fz,f.gz,e)-sn*bow;f.yaw=f.fyaw+wrap(f.gyaw+out-f.fyaw)*ease(clamp((e-.1)/.8,0,1));
        // Up a stair the foot rises first and goes forward after. Down a stair
        // it follows the edges of the treads. On a slope it goes with the ground.
        f.y=f.fy+rise*(b.step<.15?e:rise>0?Math.sin(Math.PI/2*Math.min(1,u/.6)):clamp((e-.2)/.8,0,1)**1.6);
        f.h=Math.max(0,line(C.shape[i],s,2,0)-(f.s0?line(C.shape[i],f.s0,2,0)*(1-ease(Math.min(1,u*2))):0))*low*kick*raise*mix(.45,1,Math.min(1,k))*(b.step>.15&&rise<0?.6:1)+f.fh*(1-ease(Math.min(1,u*1.6)))+(b.step>.15?Math.max(0,rise/tall-.05)*.35*Math.min(1,tall+.05)*Math.sin(Math.PI*u):0);
        f.tilt*=Math.exp(-9*dt);f.pitch=A[3]*tip*small*mix(1,low,Math.min(1,s*4));f.toe=A[6]*tip*small*mix(1,low,Math.min(1,s*4));
        if(f.s0>.06)f.pitch=mix(f.fp,f.pitch,ease(clamp(u*3,0,1)));
        // Where it will come down as seen from the hips at that moment: they sink to meet it there, not where it is in the air.
        const X1=f.gx-p.x,Z1=f.gz-p.z;f.free=.35*(1-s)**1.5;f.nx=(X1*cs-Z1*sn)/wide;f.nz=(X1*sn+Z1*cs-way)/wide;f.ny=(f.gy-p.y-b.climb*way/Math.max(.25,b.speed))/tall;f.np=b.step>.15?NaN:(C.heel[i]+.05)*tip*small;
      }else if(f.mode===STAND&&b.step<.15&&!C.skips&&fract(phi-C.on[i])<.42){
        // A foot that came down short, in a turn or a change of pace, is soon behind him: the next step comes sooner.
        const late=C.ahead[i]*k*wide-span*fract(phi-C.on[i])-(f.x-p.x)*sn-(f.z-p.z)*cs;b.rate+=(1+clamp(2.4*late/span,-.18,.28)-b.rate)*(1-Math.exp(-12*dt));f.pitch=A[3]*tip*small;f.toe=A[6]*tip*small;
      }else if(f.mode===STEP){step(f,dt,soleAt,tall);f.pitch=f.sp;f.toe=Math.max(f.pitch,-.05)}
      else{f.pitch=A[3]*tip*small;f.toe=A[6]*tip*small}
      // Down a stair the toes come first and the heel follows.
      if(b.grade<-.2&&f.mode!==STEP){
        const a=fract(phi-C.on[i]),toes=a>.5?ease(clamp((a-1+.65*swing)/(.42*swing),0,1)):1-ease(clamp(a/.17,0,1));
        if(toes>0){const q=toes*clamp((-b.grade-.2)/.16,0,1);f.pitch+=(-.36-f.pitch)*q;f.toe+=(-.05-f.toe)*q}
      }
    }else{
      // Standing. A foot moves only when its owner has moved away from it.
      const v=b.stand*(i?7.31:3.17),X=p.x+(rest||0)*sn,Z=p.z+(rest||0)*cs;let px=x+side*g.wide*.5+(fract(v*5.3)-.5)*.03,pz=z+(fract(v)-.5)*.085;
      if(p.exact){px=x;pz=z;f.keep=false} // on the very spot, for what is drawn from there on
      // The foot he stopped over stays as it stands. The other is set beside it.
      if(came){const lx=((f.x-X)*cs-(f.z-Z)*sn)/wide,lz=((f.x-X)*sn+(f.z-Z)*cs)/wide;f.keep=!f.mode&&Math.hypot(lx-px,lz-pz)<.15;if(f.keep){f.kx=lx;f.kz=lz}}
      if(f.keep){px=f.kx;pz=f.kz}
      goal(f,px,pz,p.yaw,X,Z);
      if(fresh){f.x=f.gx;f.z=f.gz;f.yaw=p.yaw+out;f.y=soleAt(f.x,f.z);f.h=0;f.mode=STAND;f.tilt=tilt(f,soleAt,tall)}
      const far=Math.hypot(f.x-f.gx,f.z-f.gz)/wide,off=Math.abs(wrap(f.yaw-out-p.yaw));f.need=f.mode?0:far+Math.max(0,off-.10)*.20;
      if(f.mode===SWING)lift(f,clamp(.20+.5*far,.26,.44),soleAt); // caught in mid stride: put it down
      if(f.mode===STEP){
        if(f.t<.6){const yaw=p.yaw+clamp(b.turn*.22,-.4,.4),s=Math.sin(yaw),c=Math.cos(yaw);f.px=X+(px*c+pz*s)*wide;f.pz=Z+(pz*c-px*s)*wide;f.gyaw=yaw+out}else f.gyaw=f.py;
        f.py=f.gyaw;f.gx=f.px;f.gz=f.pz;step(f,dt,soleAt,tall);f.pitch=f.sp;f.toe=Math.max(f.pitch,-.05);
      }else{f.pitch=clamp(A[3]*(was?tip*small:1),-.9,.3);f.toe=A[6]}
    }
  }
  if(!gait&&!F[0].mode&&!F[1].mode&&!fresh){
    // The foot that is farther from its place goes first. The other follows.
    const f=F[0].need>F[1].need?F[0]:F[1];
    if(f.need>(p.exact?.012:b.busy>0?.05:.085)){lift(f,clamp(.31+.40*f.need,.31,.52),soleAt);b.busy=.7}
  }
  b.skips=C?.skips;F[0].pull=F[1].pull=0;b.busy=Math.max(0,b.busy-dt);
  // Which leg carries him.
  let load;
  if(C.skips){
    const s=fract(phi-C.beat+.04);load=s<.5?ease(clamp(s/.08,0,1)):1-ease(clamp((s-.5)/.08,0,1)); // two landings on the left, then two on the right
  }else if(gait){
    // From one leg to the other while both are down, or while neither is.
    const d1=near(C.off[1]-C.on[0]),d2=near(C.off[0]-C.on[1]),up=near(phi-C.on[0]-d1/2)/Math.max(.05,Math.abs(d1))+.5,down=near(phi-C.off[0]+d2/2)/Math.max(.05,Math.abs(d2))+.5;
    load=Math.abs(up-.5)<Math.abs(down-.5)?ease(clamp(up,0,1)):1-ease(clamp(down,0,1));
  }else{
    const r=Math.floor(ra),px=S.feet.hip[r*3],l=S.feet.sole[r*2*SOLE],q=S.feet.sole[(r*2+1)*SOLE];load=ease(clamp((px+.022*b.sway-q)/Math.max(.05,l-q),0,1));
  }
  if(F[0].mode===STEP&&!F[1].mode)load=0;else if(F[1].mode===STEP&&!F[0].mode)load=1;
  b.load=fresh?load:b.load+(load-b.load)*(1-Math.exp(-(gait&&G>.99&&F[0].mode!==STEP&&F[1].mode!==STEP?60:14)*dt));
  for(const i of [0,1]){
    const f=F[i];read(S,ra,i,A);if(m){read(S,rb,i,B);for(let j=0;j<5;j++)A[j]+=(B[j]-A[j])*m}
    f.was=A[4];f.ox=f.x-(p.x+(A[0]*cs+A[1]*sn)*wide);f.oz=f.z-(p.z+(A[1]*cs-A[0]*sn)*wide);f.oy=clamp(f.y-p.y,-.45,.45);f.lift=(f.h-A[2])*tall;f.down=!f.mode;
  }
  // The feet go up by steps, the hips climb evenly: along the line from one
  // footfall to the next, on a slope and on a flight of stairs.
  const l=F[0],r=F[1],a0=l.mode?(l.gx-p.x)*sn+(l.gz-p.z)*cs:(l.x-p.x)*sn+(l.z-p.z)*cs,a1=r.mode?(r.gx-p.x)*sn+(r.gz-p.z)*cs:(r.x-p.x)*sn+(r.z-p.z)*cs,y0=l.mode?l.gy:l.y,y1=r.mode?r.gy:r.y;
  const apart=a1-a0,along=gait&&Math.abs(apart)>.12,floor=along?y0+(y1-y0)*clamp(-a0/apart,-.35,1.35):y1+(y0-y1)*b.load;
  if(fresh||!(Math.abs(floor-b.base)<.6)){b.base=floor;b.climb=0}else{const e=floor-b.base;b.climb+=60*e*dt;b.base+=(b.climb+12*e)*dt}
  if(fresh)p.hang=null;dangle(p,dt,b,gait);
  b.snap+=((gait?(l.snap+r.snap)/2:0)-b.snap)*(1-Math.exp(-5*dt));
  b.grade+=((along?clamp((y1-y0)/apart,-.8,.8):0)-b.grade)*(1-Math.exp(-(along?6:1.5)*dt));
}
/** How far a foot must land before or beyond a place to stand in the middle of
 * a tread, the next one after the tread where the other foot o is. Zero where
 * there is no edge near. The sole reaches from -.08 to .15. */
function onTread(x,z,s,c,floorAt,o,tall){
  const at=d=>floorAt(x+s*d,z+c*d),y=at(.02),same=d=>Math.abs(at(d)-y)<.075;if(same(.24)&&same(-.20))return 0;
  const back=o.mode?(o.gx-x)*s+(o.gz-z)*c:(o.x-x)*s+(o.z-z)*c;let d=back,last=at(d),near=NaN,end=NaN;
  for(let n=0;n<26&&!(end>near)&&!(d-near>.6);n++){d+=.04;const h=at(d);if(Math.abs(h-last)>.075){if(near===near)end=d-.02;else near=d-.02}last=h}
  if(near===near){const g=end>near?(near+end)/2-.03:near+.13;if(g-back<Math.max(-1.12*back,.55*tall)&&g>-.50)return g} // nobody strides out for a stair
  let a=0,b=0;while(b<.44&&same(b+.06))b+=.04;while(a>-.44&&same(a-.02))a-=.04;
  return b-a>.6?b>=.44?Math.max(0,a+.12):Math.min(0,b-.17):(a+b)/2-.03;
}
/** A slope tips the sole. The edge of a step does not. */
function tilt(f,floorAt,tall){
  const s=Math.sin(f.yaw+f.out)*tall,c=Math.cos(f.yaw+f.out)*tall,b=floorAt(f.x-s*.07,f.z-c*.07),d=floorAt(f.x+s*.11,f.z+c*.11)-b;
  if(Math.abs(d)>.085){f.y=Math.max(f.y,b);return 0}
  return Math.atan2(d,.18*tall);
}
function land(f,floorAt,tall){f.mode=STAND;f.h=f.s0=f.sp=f.free=0;f.y=floorAt(f.x,f.z);f.tilt=tilt(f,floorAt,tall)}
/** Begin a step that keeps its own time: to stand, to turn, to give way. */
function lift(f,took,floorAt){f.mode=STEP;f.t=0;f.took=took;f.fx=f.x;f.fy=f.y;f.fz=f.z;f.fyaw=f.yaw;f.fh=f.h;f.fp=f.pitch;f.gy=floorAt(f.gx,f.gz);f.need=0;f.py=f.gyaw}
function step(f,dt,floorAt,tall){
  f.t=Math.min(1,f.t+dt/f.took);const t=f.t,q=glide(clamp((t-.06)/.86,0,1)),far=Math.hypot(f.gx-f.fx,f.gz-f.fz),up=f.gy>f.fy;
  f.x=mix(f.fx,f.gx,q);f.z=mix(f.fz,f.gz,q);f.yaw=f.fyaw+wrap(f.gyaw-f.fyaw)*q;f.y=mix(f.fy,f.gy,ease(clamp(up?t/.6:(t-.3)/.7,0,1)));
  // The heel comes up first and goes down first.
  f.h=f.fh*(1-ease(Math.min(1,t*1.4)))+(.016+.10*Math.min(.30,far))*Math.sin(Math.PI*Math.min(1,t*1.04))**1.4;
  f.sp=f.fp*(1-ease(Math.min(1,t*2)))-(.16+.7*Math.min(.35,far))*Math.sin(Math.PI*clamp(t/.72,0,1))+.10*Math.min(1,far/.2)*Math.sin(Math.PI*clamp((t-.55)/.45,0,1));
  f.tilt*=Math.exp(-9*dt);f.free=.20*(1-t)**2;if(t>=1)land(f,floorAt,tall);
}
