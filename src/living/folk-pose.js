// The whole body of a person near the lens, solved anew for every picture.
// The movement tables hold recorded and drawn poses. Here they are taken as a
// starting point: the legs are bent so that each foot stands where
// folk-feet.js put it, the hips ride on the leg that carries the weight, sink
// on the other side and turn, the shoulders answer, the arms swing with a
// loose wrist and the head stays level and looks where it wants.
//
// The result is one row of skinning matrices for each person, read by the
// shader in folk.js in place of the table, so a near person costs the
// graphics card less than before and this file a few millionths of a second.
import {GAIT,PLAIN,ran,stick,STICK} from './folk-gait.js';
import {TRUNK,ease,rowAt,footfalls,FOOT,seedOf} from './folk-feet.js';
import {SIZE,SHAPES,alive,bend,grasp,within} from './hands.js';

/** People solved at once, and the joints along the two forearms (see limbs.js). */
export const LIVE=48,ALONG=4;
// Fingers have a life of their own as far off as it can be seen, in metres; it fades over the last few.
const FINGERS=11,SPEECH=[SHAPES.open,SHAPES.pinch,SHAPES.hollow,SHAPES.open,SHAPES.slack,SHAPES.pinch,SHAPES.point];
// The range of an ankle in use, from the foot at right angles to the shin: toes up, toes down.
const RISE=.47,DROP=-.64;
const TAU=Math.PI*2,share=v=>v-Math.floor(v),clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>a-TAU*Math.round(a/TAU),mix=(a,b,t)=>a+(b-a)*t;
// Parts of the body that move as one, each after the part it hangs from.
const PARTS=[['Pelvis',-1],['Spine',0],['Spine1',1],['Spine2',2],['Neck',3],['Head',4],['L_Clavicle',3],['R_Clavicle',3],['L_UpperArm',6],['R_UpperArm',7],
  ['L_Forearm',8],['R_Forearm',9],['L_Hand',10],['R_Hand',11],['L_Thigh',0],['R_Thigh',0],['L_Calf',14],['R_Calf',15],['L_Foot',16],['R_Foot',17],['L_Toe0',18],['R_Toe0',19]];
const N=PARTS.length,[HIP,SPINE,SPINE1,CHEST,NECK,HEAD,CLAV,,UPPER,,FORE,,HAND,,THIGH,,CALF,,SOLE_,,TOE]=PARTS.keys();
// Arms that swing in each walk (left, right), and hands that belong to the head.
const FREE={walk:[1,1],carry:[1,0],shoulder:[1,0],shoulderPole:[1,0],walkStaff:[1,0]},HELD={carry:[0,1],balance:[0,1],chin:[0,1],peer:[0,1],mourn:[1,1],
  // Hands on the thighs stay there under a bent back; these go with the hips.
  sit:[1,1],sitTalk:[1,0],sitPoint:[1,0],sitLean:[0,1]};
// Tools that stand on the ground under a hand: the foot stays, the top
// follows. And ways to stand in which the weight wanders from leg to leg.
const PROPPED=/^(lean|guard|walkStaff|standStaff)$/,LOOSE=/^(standStaff|idle|talk|listen|stand|standR|hip|clasp|behind|chin|cloak|folded|peer|hold|show|point|balance|restLoad|restPole|standBag|write)$/;
// Of the hips and the breast as recorded only so much stays, for life; the rest is each one's own (folk-gait.js).
const KEPT=.3;
/** Ways to stand for which the mantle has a drape of its own (assets/dress/himation.cloth) */
export const DRAPED=/^(folded|chin|clasp|behind|write)$/;
/** A mantle hangs over the left arm. Two ways to stand lift that arm and have no drape of their own: a man in a mantle stands in another way instead. */
const UNHUNG={cloak:['clasp','folded','behind','chin'],hip:['behind','clasp']};
export const seemly=(look,act,u=0,held=null)=>look?.garment!=='himation'||!UNHUNG[act]?act:held?/staff/.test(held)?'standStaff':'standR':UNHUNG[act][Math.floor(Math.abs(u)%1*UNHUNG[act].length)];
/** How far the mantle lies over his arms, for the shader: 1 where the left arm is under it, 2 where the right forearm rests upon it, 3 for both; .5 for one who sits, whose left hand comes out of it on his knee. */
const UNDER=/^(folded|chin|clasp|idle|talk|listen|stand|standR|standStaff|lean|point|shout|handUp|walk|stroll|walkStaff)$/,UPON=/^(folded|clasp|chin|write)$/,SEATED=/^(sit|sitTalk|sitEat|sitPoint|sitChin|sitCheer)$/;
export const wraps=(look,act)=>look.garment!=='himation'?0:SEATED.test(act)?.5:+UNDER.test(act)+2*UPON.test(act);
const CALM={jr:0,jp:0,jy:0,wr:0,wp:0,ward:0,wardSide:1}; // nobody has struck him (jostle.js)
const known={},NONE=[0,0],traits=act=>known[act]??={flat:+/sleep/.test(act),loose:+LOOSE.test(act),held:HELD[act]??NONE,pin:/^sit/.test(act)?HIP:HEAD,prop:+PROPPED.test(act),load:+/^(carry|balance)$/.test(act),drape:+DRAPED.test(act),hangs:+(LOOSE.test(act)||DRAPED.test(act)||/^(lean|shout|handUp)$/.test(act)),stick:+(act==='walkStaff')};

export function bodyOf(rig,S){
  const n=rig.columns,W=n*12,rest=new Float64Array(n*3),seg=new Uint8Array(n).fill(255),main=PARTS.map(([k])=>rig.index[k]);
  rig.rest.forEach((m,b)=>rest.set(m.elements.slice(12,15),3*b));
  rig.names.forEach((name,b)=>{
    const own=PARTS.findIndex(([k])=>k===name);
    seg[b]=own>=0?own:/Finger/.test(name)?name[0]==='L'?HAND:HAND+1:HEAD;
  });
  if(main.some(b=>b===undefined))throw Error('Unknown skeleton');
  const M=new Float64Array(W),Ma=new Float64Array(W),Mb=new Float64Array(W),D=new Float64Array((N+3)*12),J=new Float64Array(N*3),K=new Float64Array(24);
  const data=S.texture.image.data,width=S.texture.image.width*4,tools=rig.list.length,toe=S.feet?.toe??[0,0];
  const LEG=['L','R'].reduce((sum,s)=>{const [a,b,c]=['_Thigh','_Calf','_Foot'].map(k=>3*rig.index[s+k]),l=(i,j)=>Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2]);return sum+.5*(l(a,b)+l(b,c))},0);
  // Along each forearm, from elbow to wrist.
  const long=[0,1].flatMap(i=>{const a=3*main[FORE+i],b=3*main[HAND+i],v=[0,1,2].map(k=>rest[b+k]-rest[a+k]),l=Math.hypot(...v);return v.map(x=>x/l)});
  const o3=new Float64Array(3),q3=new Float64Array(3),A2=new Float64Array(6),R=new Float64Array(9),Ra=new Float64Array(9),Rb=new Float64Array(9),qa=new Float64Array(4),qb=new Float64Array(4);
  const old=new Float64Array(18),L1=new Float64Array(3);

  // ---- fingers: the shape of each hand for every row of the table comes from bake()
  const digits=['L','R'].map(s=>[0,1,2,3,4].flatMap(f=>['','1','2'].map(e=>rig.index[`${s}_Finger${f}${e}`]))),shape=new Float32Array(SIZE),turns=new Float64Array(60),places=new Float64Array(60),hook=[];
  /** The hand i of p closes, opens and never quite rests; a hand that hangs, speaks or carries by a handle more than one that works. */
  const fingers=(p,out,o,i,ra,m,much)=>{
    const who=seedOf(p),A=S.shapes,h=rig.hands[i?'R':'L'],n=Math.floor(ra),k=ra-n,a=2*SIZE*n+SIZE*i,b=a+2*SIZE,loose=S.clips[p.act]?.free?.[i]??0;let free=loose;
    for(let j=0;j<SIZE;j++)shape[j]=A[a+j]+(A[b+j]-A[a+j])*k;
    if(m){const r=rowAt(S,p.was,p.wasTime),n=Math.floor(r),k=r-n,a=2*SIZE*n+SIZE*i,b=a+2*SIZE;for(let j=0;j<SIZE;j++)shape[j]+=(A[a+j]+(A[b+j]-A[a+j])*k-shape[j])*m;free+=((S.clips[p.was]?.free?.[i]??0)-free)*m}
    if(i&&free>0&&p.things)for(const t of p.things)if(t.palm){const g=hook[0]??=grasp(h,.011);for(let j=0;j<SIZE;j++)shape[j]+=(g[j]-shape[j])*free;free*=.08;break}
    const says=!(i&&p.gift)&&p.say>0&&i===p.hand?ease(p.say):0;
    if(says>0){ // a word is given by the open hand, the next one between finger and thumb
      const t=(p.beat??0)/1.9+(who%7)*.37,n=Math.floor(t),e=ease(clamp((t-n)*3.2,0,1)),pick=n=>SPEECH[Math.abs((n*5+Math.floor(who%97)*3))%SPEECH.length],from=pick(n-1),to=pick(n),beat=2.4*Math.sin(6.3*(p.beat??0));
      for(let j=0;j<SIZE;j++)shape[j]+=(from[j]+(to[j]-from[j])*e+(j<16&&j%4?beat:0)-shape[j])*says;
    }
    alive(shape,who%997,i,S.now??0,GAIT.test(p.act)?p.phase??-1:-1,much*(.12+.88*free));within(shape);bend(h,shape,turns,places);
    const w=o+12*main[HAND+i],W0=3*main[HAND+i];
    for(let j=0;j<15;j++){
      const q=4*j,x=turns[q],y=turns[q+1],z=turns[q+2],s=turns[q+3],c=digits[i][j],e=3*c,d=o+12*c;
      const r0=1-2*(y*y+z*z),r1=2*(x*y-z*s),r2=2*(x*z+y*s),r3=2*(x*y+z*s),r4=1-2*(x*x+z*z),r5=2*(y*z-x*s),r6=2*(x*z-y*s),r7=2*(y*z+x*s),r8=1-2*(x*x+y*y),X=rest[e],Y=rest[e+1],Z=rest[e+2];
      const tx=rest[W0]+places[3*j]-r0*X-r1*Y-r2*Z,ty=rest[W0+1]+places[3*j+1]-r3*X-r4*Y-r5*Z,tz=rest[W0+2]+places[3*j+2]-r6*X-r7*Y-r8*Z;
      for(let k=0;k<12;k+=4){const u=out[w+k],v=out[w+k+1],t=out[w+k+2];out[d+k]=u*r0+v*r3+t*r6;out[d+k+1]=u*r1+v*r4+t*r7;out[d+k+2]=u*r2+v*r5+t*r8;out[d+k+3]=u*tx+v*ty+t*tz+out[w+k+3]}
    }
  };

  const take=(row,out)=>{const r=Math.floor(row),k=row-r,a=r*width,b=a+width;if(k<1e-4)for(let i=0;i<W;i++)out[i]=data[a+i];else for(let i=0;i<W;i++)out[i]=data[a+i]+(data[b+i]-data[a+i])*k};
  /** Only the joints that are bent or asked for. The others are read when they are written. */
  const some=[...main,tools,tools+1,tools+2].map(b=>12*b),part=row=>{const r=Math.floor(row),k=row-r,a=r*width,b=a+width;for(let j=0;j<some.length;j++){const s=some[j];for(let i=s;i<s+12;i++)M[i]=data[a+i]+(data[b+i]-data[a+i])*k}};
  /** Point (x,y,z) of joint matrix m at offset o. */
  const at=(m,o,x,y,z,out,p=0)=>{out[p]=m[o]*x+m[o+1]*y+m[o+2]*z+m[o+3];out[p+1]=m[o+4]*x+m[o+5]*y+m[o+6]*z+m[o+7];out[p+2]=m[o+8]*x+m[o+9]*y+m[o+10]*z+m[o+11]};
  const joint=(m,s,out,p)=>{const b=main[s];at(m,b*12,rest[3*b],rest[3*b+1],rest[3*b+2],out,p)};
  const euler=(yaw,pitch,roll,r)=>{
    const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.sin(pitch),d=Math.cos(pitch),e=Math.sin(roll),f=Math.cos(roll); // Ry Rx Rz
    r[0]=b*f+a*c*e;r[1]=-b*e+a*c*f;r[2]=a*d;r[3]=d*e;r[4]=d*f;r[5]=-c;r[6]=-a*f+b*c*e;r[7]=a*e+b*c*f;r[8]=b*d;
  };
  /** Part s follows part q and turns by R about its own joint. */
  const hang=(s,q,r=R)=>{
    const o=12*s,p=12*q,x=J[3*s],y=J[3*s+1],z=J[3*s+2],tx=x-r[0]*x-r[1]*y-r[2]*z,ty=y-r[3]*x-r[4]*y-r[5]*z,tz=z-r[6]*x-r[7]*y-r[8]*z;
    for(let k=0;k<3;k++){const a=D[p+4*k],b=D[p+4*k+1],c=D[p+4*k+2];
      D[o+4*k]=a*r[0]+b*r[3]+c*r[6];D[o+4*k+1]=a*r[1]+b*r[4]+c*r[7];D[o+4*k+2]=a*r[2]+b*r[5]+c*r[8];D[o+4*k+3]=a*tx+b*ty+c*tz+D[p+4*k+3]}
  };
  const turn=(s,q,yaw,pitch,roll)=>{if(yaw||pitch||roll){euler(yaw,pitch,roll,R);hang(s,q)}else D.copyWithin(12*s,12*q,12*q+12)};
  const mul=(d,m,out)=>{ // out = D[d] M[m]
    for(let k=0;k<3;k++){const a=D[d+4*k],b=D[d+4*k+1],c=D[d+4*k+2];
      out[0+4*k]=a*M[m]+b*M[m+4]+c*M[m+8];out[1+4*k]=a*M[m+1]+b*M[m+5]+c*M[m+9];out[2+4*k]=a*M[m+2]+b*M[m+6]+c*M[m+10];out[3+4*k]=a*M[m+3]+b*M[m+7]+c*M[m+11]+D[d+4*k+3]}
  };

  // ---- from one movement into another: every joint turns, nothing shrinks
  const relative=(m,b,q,r)=>{const o=b*12,p=q*12;for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[3*i+j]=m[p+i]*m[o+j]+m[p+4+i]*m[o+4+j]+m[p+8+i]*m[o+8+j]};
  const quat=(r,q)=>{
    const t=r[0]+r[4]+r[8];
    if(t>0){const s=Math.sqrt(t+1)*2;q[3]=s/4;q[0]=(r[7]-r[5])/s;q[1]=(r[2]-r[6])/s;q[2]=(r[3]-r[1])/s}
    else if(r[0]>r[4]&&r[0]>r[8]){const s=Math.sqrt(1+r[0]-r[4]-r[8])*2;q[3]=(r[7]-r[5])/s;q[0]=s/4;q[1]=(r[1]+r[3])/s;q[2]=(r[2]+r[6])/s}
    else if(r[4]>r[8]){const s=Math.sqrt(1+r[4]-r[0]-r[8])*2;q[3]=(r[2]-r[6])/s;q[0]=(r[1]+r[3])/s;q[1]=s/4;q[2]=(r[5]+r[7])/s}
    else{const s=Math.sqrt(1+r[8]-r[0]-r[4])*2;q[3]=(r[3]-r[1])/s;q[0]=(r[2]+r[6])/s;q[1]=(r[5]+r[7])/s;q[2]=s/4}
  };
  const between=(t,r)=>{ // Ra to Rb by t, along the shorter arc
    quat(Ra,qa);quat(Rb,qb);const s=qa[0]*qb[0]+qa[1]*qb[1]+qa[2]*qb[2]+qa[3]*qb[3]<0?-1:1;let x=qa[0]+(s*qb[0]-qa[0])*t,y=qa[1]+(s*qb[1]-qa[1])*t,z=qa[2]+(s*qb[2]-qa[2])*t,w=qa[3]+(s*qb[3]-qa[3])*t;
    const l=1/Math.hypot(x,y,z,w);x*=l;y*=l;z*=l;w*=l;
    r[0]=1-2*(y*y+z*z);r[1]=2*(x*y-z*w);r[2]=2*(x*z+y*w);r[3]=2*(x*y+z*w);r[4]=1-2*(x*x+z*z);r[5]=2*(y*z-x*w);r[6]=2*(x*z-y*w);r[7]=2*(y*z+x*w);r[8]=1-2*(x*x+y*y);
  };
  const inside=(m,q,p,out)=>{const o=q*12,x=p[0]-m[o+3],y=p[1]-m[o+7],z=p[2]-m[o+11];out[0]=m[o]*x+m[o+4]*y+m[o+8]*z;out[1]=m[o+1]*x+m[o+5]*y+m[o+9]*z;out[2]=m[o+2]*x+m[o+6]*y+m[o+10]*z};
  // The recorded speaker waves both arms, and the left one came out through the mantle. A speaker of the old school kept his hand inside
  // it (Aischines 1.25); here the left arm at least stays as it hangs at rest, the elbow two centimetres in (see below), each joint
  // against the one before it.
  const quiet=S.clips.idle&&(()=>{
    const o=S.clips.idle.row*width,m=data.slice(o,o+W),p=PARTS.map((_,s)=>{const q=new Float64Array(3);joint(m,s,q,0);return q}),[a,e,h]=[UPPER,FORE,HAND].map(s=>p[s]),[x,y,z]=[0,1,2].map(k=>h[k]-a[k]),l=Math.hypot(x,y,z),u=[x/l,y/l,z/l],v=[0,1,2].map(k=>e[k]-a[k]);
    const c=[0,1,2].map(k=>u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3]),w=-Math.sign(c[0])*Math.min(.24,.020/Math.hypot(...c)),sn=Math.sin(w),t=1-Math.cos(w),X=[0,-u[2],u[1],u[2],0,-u[0],-u[1],u[0],0];
    for(const s of [UPPER,FORE]){const b=12*main[s],old=m.slice(b,b+12);for(let i=0;i<3;i++)for(let j=0;j<3;j++){let r=0;for(let k=0;k<3;k++)r+=((i===k)*(1-t)+t*u[i]*u[k]+sn*X[3*i+k])*old[4*k+j];m[b+4*i+j]=r}}
    return [[UPPER,CLAV],[FORE,UPPER],[HAND,FORE]].map(([s,q])=>{const r=new Float64Array(9);relative(m,main[s],main[q],r);return [s,q,r]});
  })();
  /** The left arm on its way there, by t. */
  const still=t=>{for(const [s,q,to] of quiet){
    const o=12*main[s],c=12*main[q];relative(M,main[s],main[q],Ra);Rb.set(to);between(t,Rb);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)Ra[3*i+j]=M[c+4*i]*Rb[j]+M[c+4*i+1]*Rb[3+j]+M[c+4*i+2]*Rb[6+j];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[3*i+j]=Ra[3*i]*M[o+4*j]+Ra[3*i+1]*M[o+4*j+1]+Ra[3*i+2]*M[o+4*j+2];
    hang(s,q);
  }};
  function fade(t){
    for(let s=0;s<N;s++){
      const b=main[s],o=b*12,q=PARTS[s][1];joint(Ma,s,o3,0);joint(Mb,s,q3,0);
      if(q<0){
        for(let i=0;i<3;i++)for(let j=0;j<3;j++){Ra[3*i+j]=Ma[o+4*i+j];Rb[3*i+j]=Mb[o+4*i+j]}
        between(t,R);for(let k=0;k<3;k++)o3[k]+=(q3[k]-o3[k])*t;
      }else{
        const c=main[q],p=c*12;relative(Ma,b,c,Ra);relative(Mb,b,c,Rb);between(t,Rb);
        for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[3*i+j]=M[p+4*i]*Rb[j]+M[p+4*i+1]*Rb[3+j]+M[p+4*i+2]*Rb[6+j];
        inside(Ma,c,o3,L1);inside(Mb,c,q3,o3);for(let k=0;k<3;k++)L1[k]+=(o3[k]-L1[k])*t;at(M,p,L1[0],L1[1],L1[2],o3);
      }
      const x=rest[3*b],y=rest[3*b+1],z=rest[3*b+2];
      for(let k=0;k<3;k++){const r=3*k;M[o+4*k]=R[r];M[o+4*k+1]=R[r+1];M[o+4*k+2]=R[r+2];M[o+4*k+3]=o3[k]-R[r]*x-R[r+1]*y-R[r+2]*z}
    }
    // Fingers and features keep their place on the hand and the head.
    for(let b=0;b<n;b++){
      const s=seg[b],o=b*12;if(s===255){for(let i=0;i<12;i++)M[o+i]=Ma[o+i]+(Mb[o+i]-Ma[o+i])*t;continue}
      const c=main[s];if(c===b)continue;const p=c*12;
      for(let i=0;i<3;i++)for(let j=0;j<4;j++){
        const w=j===3?1:0,a=Ma[p+i]*(Ma[o+j]-w*Ma[p+3])+Ma[p+4+i]*(Ma[o+4+j]-w*Ma[p+7])+Ma[p+8+i]*(Ma[o+8+j]-w*Ma[p+11]),d=Mb[p+i]*(Mb[o+j]-w*Mb[p+3])+Mb[p+4+i]*(Mb[o+4+j]-w*Mb[p+7])+Mb[p+8+i]*(Mb[o+8+j]-w*Mb[p+11]);
        K[4*i+j]=a+(d-a)*t;
      }
      for(let i=0;i<3;i++)for(let j=0;j<4;j++)M[o+4*i+j]=M[p+4*i]*K[j]+M[p+4*i+1]*K[4+j]+M[p+4*i+2]*K[8+j]+(j===3?M[p+4*i+3]:0);
    }
  }

  /** Two bones: J has the old joints of parts a, b, c. The new upper joint is in P, the new end in Q, pole turned by psi. */
  const P=new Float64Array(3),Q=new Float64Array(3),n0=new Float64Array(3),n1=new Float64Array(3),F0=new Float64Array(9),F1=new Float64Array(9);
  const frame=(ax,ay,az,p,f)=>{const l=1/Math.hypot(ax,ay,az);ax*=l;ay*=l;az*=l;const d=p[0]*ax+p[1]*ay+p[2]*az;let x=p[0]-d*ax,y=p[1]-d*ay,z=p[2]-d*az;const m=1/(Math.hypot(x,y,z)||1);x*=m;y*=m;z*=m;
    f[0]=ax;f[3]=ay;f[6]=az;f[1]=x;f[4]=y;f[7]=z;f[2]=ay*z-az*y;f[5]=az*x-ax*z;f[8]=ax*y-ay*x};
  const place=(s,x,y,z)=>{ // the rotation F0 to F1, joint s to (x,y,z)
    const o=12*s,j=3*s;for(let i=0;i<3;i++)for(let k=0;k<3;k++)D[o+4*i+k]=F1[3*i]*F0[3*k]+F1[3*i+1]*F0[3*k+1]+F1[3*i+2]*F0[3*k+2];
    D[o+3]=x-D[o]*J[j]-D[o+1]*J[j+1]-D[o+2]*J[j+2];D[o+7]=y-D[o+4]*J[j]-D[o+5]*J[j+1]-D[o+6]*J[j+2];D[o+11]=z-D[o+8]*J[j]-D[o+9]*J[j+1]-D[o+10]*J[j+2];
  };
  function limb(a,b,c,fx,fy,fz,psi){
    const i=3*a,j=3*b,k=3*c,ux=J[j]-J[i],uy=J[j+1]-J[i+1],uz=J[j+2]-J[i+2],lx=J[k]-J[j],ly=J[k+1]-J[j+1],lz=J[k+2]-J[j+2],l1=Math.hypot(ux,uy,uz),l2=Math.hypot(lx,ly,lz);
    // The old bend shows which way the knee points; a straight leg asks the shin.
    let dx=J[k]-J[i],dy=J[k+1]-J[i+1],dz=J[k+2]-J[i+2],l=1/(Math.hypot(dx,dy,dz)||1);dx*=l;dy*=l;dz*=l;let e=ux*dx+uy*dy+uz*dz;
    let px=ux-e*dx+.03*fx,py=uy-e*dy+.03*fy,pz=uz-e*dz+.03*fz;l=1/(Math.hypot(px,py,pz)||1);n0[0]=px*l;n0[1]=py*l;n0[2]=pz*l;
    const s=Math.sin(psi),co=Math.cos(psi);n1[0]=co*n0[0]+s*n0[2];n1[1]=n0[1];n1[2]=co*n0[2]-s*n0[0];
    dx=Q[0]-P[0];dy=Q[1]-P[1];dz=Q[2]-P[2];const far=Math.hypot(dx,dy,dz)||1,d=clamp(far,Math.abs(l1-l2)+.03,(l1+l2)*.9992);dx/=far;dy/=far;dz/=far;
    const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x));e=n1[0]*dx+n1[1]*dy+n1[2]*dz;px=n1[0]-e*dx;py=n1[1]-e*dy;pz=n1[2]-e*dz;l=y/(Math.hypot(px,py,pz)||1);
    const kx=P[0]+dx*x+px*l,ky=P[1]+dy*x+py*l,kz=P[2]+dz*x+pz*l;
    frame(ux,uy,uz,n0,F0);frame(kx-P[0],ky-P[1],kz-P[2],n1,F1);place(a,P[0],P[1],P[2]);
    frame(lx,ly,lz,n0,F0);frame(P[0]+dx*d-kx,P[1]+dy*d-ky,P[2]+dz*d-kz,n1,F1);place(b,kx,ky,kz);
  }
  /** Where the ankle is over foot i, for a sole at (x,y,z) turned by yaw. */
  function ankle(i,f,x,y,z,yaw,pitch){
    const q=yaw+toe[i],s=Math.sin(q),c=Math.cos(q),off=pitch>0?-FOOT.heel:FOOT.ball,a=pitch+f.tilt,sa=Math.sin(a),ca=Math.cos(a),e=.7*f.roll,H=rest[3*main[SOLE_+i]+1],h=H*Math.cos(e),w=-H*Math.sin(e);
    // From the part that touches: up by the height of the ankle, back to it.
    const up=h*ca-off*sa,along=off*Math.cos(f.tilt)-off*ca-h*sa;
    A2[3*i]=x+s*along+c*w;A2[3*i+1]=y+off*Math.sin(f.tilt)+up;A2[3*i+2]=z+c*along-s*w;
  }
  const flat=(r,yaw,pitch,roll,out)=>{euler(yaw+out,-pitch,roll,R);const s=Math.sin(-out),c=Math.cos(-out);for(let i=0;i<3;i++){const a=R[3*i],b=R[3*i+1],d=R[3*i+2];r[3*i]=a*c-d*s;r[3*i+1]=b;r[3*i+2]=a*s+d*c}};
  const direct=(b,out,o,r,x,y,z)=>{const X=rest[3*b],Y=rest[3*b+1],Z=rest[3*b+2];for(let i=0;i<3;i++){out[o+4*i]=r[3*i];out[o+4*i+1]=r[3*i+1];out[o+4*i+2]=r[3*i+2];out[o+4*i+3]=(i?i===1?y:z:x)-r[3*i]*X-r[3*i+1]*Y-r[3*i+2]*Z}};
  const angle=(g,row,j)=>{const r=Math.floor(row),k=row-r,t=S.feet.arms;return t[4*r+j]+(t[4*r+4+j]-t[4*r+j])*k};

  /** He leans into a start and back from a stop, more the harder he does it, and never past a bound. */
  const urge=a=>{const x=.050*a;return x/Math.hypot(1,x/(x>0?.15:.11))};
  // The trunk is heavy. It goes the way the legs take it, but never with a
  // knock: a critically damped spring, solved exactly for any length of frame.
  // Standing, he takes his time to come up over the other leg.
  const carried=(b,goal,G)=>{
    const HEAVY=12+33*G,AHEAD=.9*G;
    const t=b.dt;if(b.tick!==b.solved+1||!(t>0)||Math.abs(goal-b.hip)>.09){b.hip=b.goal=goal;b.fall=0}
    else{const u=AHEAD*(goal-b.goal)/t,e=b.hip-goal+u*t,v=b.fall-u,c=v+HEAVY*e,x=Math.exp(-HEAVY*t);b.hip=goal+(e+c*t)*x;b.fall=u+(v-HEAVY*c*t)*x;b.goal=goal}
    b.solved=b.tick;return b.hip;
  };

  /** Write the pose of p into out at o. near: 0 far to 1 close, for what would show as a jump. */
  function solve(p,out,o,near=1){
    const m=p.mix>.001?ease(p.mix):0,ra=rowAt(S,p.act,p.time),g=p.manner??PLAIN,b=p.move,look=p.look,tall=look.tall,wide=tall*look.broad;
    const carrying=p.gift&&S.clips.hold;
    if(m){take(ra,Ma);take(rowAt(S,p.was,p.wasTime),Mb);fade(m)}
    else if(carrying)take(ra,M);
    else part(ra);
    // Keep the accepting arm over the ordinary walk. Seat it at the
    // moving shoulder so the neck, free arm and stride stay independent.
    if(carrying){
      take(carrying.row,Mb);
      joint(M,UPPER+1,o3,0);joint(Mb,UPPER+1,q3,0);
      for(let b=0;b<tools;b++){
        const s=seg[b];
        if(s!==UPPER+1&&s!==FORE+1&&s!==HAND+1)continue;
        const k=12*b;for(let j=k;j<k+12;j++)M[j]=Mb[j];
        for(let j=0;j<3;j++)M[k+4*j+3]+=o3[j]-q3[j];
      }
    }
    for(let s=0;s<N;s++)joint(M,s,J,3*s);
    const F=p.planted&&b?p.feet:null,G=(b?.walk??0)*(F?1:0),act=GAIT.test(p.act)?p.act:G>0?p.was:p.act,C=S.feet?footfalls(S,p,act):null,r=!F||!C?.flies?0:p.act==='skip'?1-m:p.was==='skip'&&m?m:ran(p),w=1-r;
    const now=traits(p.act),old_=m?traits(p.was):now,of=k=>now[k]+(old_[k]-now[k])*m;
    const legs=!!F,ease_=near*G,free=legs?of('loose')*(1-G)*near:0,phi=b?.phase??0;
    // ---- the hips
    const struck=p.struck??CALM;
    let hx=0,hz=0,hyaw=0,hpitch=0,hroll=0,cyaw=p.twist+struck.jy,cpitch=look.stoop+p.lean+(p.breath??0)+struck.jp,croll=-struck.jr; // jy, jp, jr: a push (jostle.js)
    const own=ease_*w,walk=C?.skips?m&&/walk|carry/.test(p.was)?p.was:'walk':/^run/.test(act)?'walk':act,row=own>0?rowAt(S,walk,act===p.act?p.time:p.wasTime):0;
    if(ease_>0){
      const a=TAU*(phi-C.beat-C.half),c=TAU*(phi-C.beat),side=Math.cos(a);
      // The drawn run and the skip have their own turns of the hips and the shoulders.
      if(own>0){
        // Longer steps turn the hips farther. They tip as soon as one leg bears and are level again before the other does.
        const t=S.feet.trunk,q=(1-KEPT)*own,n=Math.floor(row),k=row-n,o=TRUNK*n,e=own*(.5+.5*Math.min(1.25,p.stride??1)),v=j=>q*(t[o+j]+(t[o+TRUNK+j]-t[o+j])*k);
        hx=g.sway*side*own+v(5)/(1-KEPT);hz=v(6)/(1-KEPT);hroll=g.drop*Math.cos(a+.55)*e-v(0);hyaw=-g.turn*Math.cos(c-.2)*e-v(1);hpitch=-v(2);
        cyaw+=g.chest*Math.cos(c-.15)*e-v(4);croll-=g.rock*side*own+v(3);
      }
      croll-=g.side*ease_;cpitch+=(g.lean+g.nod*Math.cos(2*c-.6)*w+urge(b.push)+clamp(b.grade,-.5,.5)*.20)*ease_;
      croll-=clamp(b.speed*b.turn*.058,-.09,.09)*ease_;hroll-=clamp(b.speed*b.turn*.02,-.03,.03)*ease_;
    }
    const breath=b?Math.sin(b.air):0,deep=near*(.6+.8*Math.min(1,(g.breath??1)-.5));
    if(free>0){hx+=.022*b.sway*free;hroll+=.030*b.sway*free;croll-=.012*b.sway*free;cyaw+=.03*Math.sin(b.air*.137)*free;hyaw+=.05*b.sway*free}
    // A mantle hangs from the left arm and lies about the hips, and was woven with the one straight above the other. A chest that turned to look
    // at something pulled the elbow out of it. So a man in a mantle who stands turns from the hips; and where the arm is lifted he stoops from them too.
    const wrapped=look.dress==='himation',drape=wrapped?of('drape'):0;
    if(wrapped){hyaw+=near*(1-G)*of('hangs')*(cyaw-hyaw);hpitch+=near*drape*.6*(cpitch-hpitch)}
    D.fill(0,0,12);D[0]=D[5]=D[10]=1;
    J.copyWithin(0,0,0);euler(hyaw,hpitch,hroll,R);
    { // about the hips themselves
      const x=J[0],y=J[1],z=J[2];for(let k=0;k<3;k++){D[4*k]=R[3*k];D[4*k+1]=R[3*k+1];D[4*k+2]=R[3*k+2];D[4*k+3]=J[k]-R[3*k]*x-R[3*k+1]*y-R[3*k+2]*z}D[3]+=hx;D[11]+=hz;
    }
    // ---- the height at which the leg that carries him keeps its bend
    if(legs){
      const s=Math.sin(p.yaw),c=Math.cos(p.yaw);let lift=0,top=9,need=0;
      for(const i of [0,1]){
        const f=F[i],x=f.x-p.x,z=f.z-p.z,yaw=K[6*i+3]=wrap(f.yaw-p.yaw);K[6*i]=(x*c-z*s)/wide;K[6*i+1]=(f.y-p.y-(p.rise??0))/tall+f.h;K[6*i+2]=(x*s+z*c)/wide;K[6*i+4]=clamp(f.pitch,-1.2,.6);
        ankle(i,f,K[6*i],K[6*i+1],K[6*i+2],yaw,K[6*i+4]);at(D,0,J[3*(THIGH+i)],J[3*(THIGH+i)+1],J[3*(THIGH+i)+2],P);
        const e=(A2[3*i]-P[0])**2+(A2[3*i+2]-P[2])**2,d=Math.min(LEG*.995,f.long-(g.flex+Math.max(0,(i?-1:1)*g.uneven)*.03)*G);
        lift+=(i?1-b.load:b.load)*(A2[3*i+1]-(f.y-b.base)/tall+Math.sqrt(Math.max(.16,d*d-e))-P[1]);
        // The reaching leg pulls the hips down as it lands. The leg behind lets
        // them rise as far as it can push with its heel up, and holds them less the
        // less it carries. A foot in the air leaves them free, and claims them by
        // degrees as it comes down, so that they sink with it and not after it.
        let far=e,free=3.2*f.h;const up=clamp(-7*K[6*i+2],0,1)*G; // who stands keeps both heels down and sinks
        const air=f.mode===1&&f.np===f.np;
        if(air){ankle(i,f,f.nx,f.ny,f.nz,yaw,f.np);far=(A2[3*i]-P[0])**2+(A2[3*i+2]-P[2])**2;free=f.free}
        else if(up>0){ankle(i,f,K[6*i],K[6*i+1],K[6*i+2],yaw,mix(K[6*i+4],Math.min(K[6*i+4],-.85),up));far=(A2[3*i]-P[0])**2+(A2[3*i+2]-P[2])**2;free+=.12*up*(i?b.load:1-b.load)}
        const most=A2[3*i+1]+Math.sqrt(Math.max(.16,LEG*LEG*.994-far))-P[1];top=Math.min(top,most+free);
        // How deep the hips must sink between this step and the next one, so that the foot in the air can reach its place.
        if(air&&C.heave&&!C.skips)need=(C.heave[0]+C.heave[1]-g.flex-J[1]-most+(b.base-p.y-(p.rise??0))/tall)/(1-Math.cos(2*TAU*(C.on[i]-C.heave[2])));
        if(up>0||f.mode===1)ankle(i,f,K[6*i],K[6*i+1],K[6*i+2],yaw,K[6*i+4]);
      }
      if(ease_>0){
        lift+=(g.bob-1)*.016*Math.cos(2*TAU*(phi-C.beat-C.half))*own;
        // On level ground the hips go as they were recorded, a smooth wave. It
        // grows with the square of the stride, like the height of a pair of compasses.
        // A runner rides a wave on any ground: low on the bent leg, high in the air.
        const level=ease_*Math.max(r,b.step>.15?0:1-ease(clamp((Math.abs(b.grade)-.06)/.12,0,1)));
        if(level>0){
          const h=C.heave,k=Math.min(1.35,p.stride??1)**2*g.bob,t=Math.max(h[1]*k,Math.min(need+.002,.05)),limp=.03*(b.load*Math.max(0,g.uneven)+(1-b.load)*Math.max(0,-g.uneven));
          if(!need&&b.deep)need=1;b.deep=b.deep?b.deep+(need===1?0:t-b.deep)*(1-Math.exp(-6*b.dt)):t;
          const e=C.flies,at=h[0]+h[1]-b.deep*(1-Math.cos(2*TAU*(phi-h[2])))+k*h[3]*Math.cos(4*TAU*(phi-h[4]))-g.flex-limp,fly=r&&e[0]+e[1]*Math.cos(2*TAU*(phi-e[2]))+e[3]*Math.cos(4*TAU*(phi-e[4]));
          lift+=level*(at*w+fly*r-J[1]+(b.base-p.y-(p.rise??0))/tall-lift);
        }
      }
      // A foot that trails too far lifts its heel sooner. It does not pull him down.
      if(ease_>0){const low=Math.min(top-.004,(b.base-p.y)/tall-.024-Math.max(0,g.flex)-2*Math.max(0,b.deep-C.heave[1])-.16*r)-lift;if(low>-.012)lift+=ease_*(low>.012?low:(low+.012)**2/.048)}
      // Down a stair the hips sink before the lower foot is there, or he would fall on to it.
      if(ease_>0&&b.grade<0)lift-=ease_*clamp(-.5*b.grade*S.speed*S.clips.walk.seconds*.5*(p.stride??1)-.035,0,.13);
      // What holds them down lets go by degrees, or he would bounce when the toes leave the ground.
      const over=lift-top,held=over>.012?over:over>-.012?(over+.012)**2/.048:0;b.sink=held>b.sink?held:b.sink+(held-b.sink)*(1-Math.exp(-7*b.dt));lift-=b.sink;
      const floor=p.y/tall;D[7]+=carried(b,clamp(lift,-.42,.30)+floor,G)-floor; // in the world, not over the tread under him
    }
    // ---- back, neck and head
    // A round back is bent between the shoulder blades, and the neck brings the face up again.
    const dyaw=cyaw-hyaw,droll=croll-hroll,bow=g.bow*near*(1-of('flat'));cpitch-=hpitch;
    turn(SPINE,HIP,dyaw*.28,cpitch*.30,droll*.34);turn(SPINE1,SPINE,dyaw*.34,cpitch*.32+.40*bow-.010*breath*deep,droll*.33);turn(CHEST,SPINE1,dyaw*.38,cpitch*.38+.60*bow+.004*breath*deep,droll*.33);
    const gy=p.twist+p.gaze+(p.aim??0)-cyaw,gp=p.pitch+(p.nod??0)-.55*cpitch+(g.head-g.nod*.6*Math.cos(2*TAU*(phi-(C?.beat??0))-.6))*ease_+.004*breath*deep;
    turn(NECK,CHEST,gy*.42,gp*.42+.15*bow+struck.wp*.4,-croll*.45-struck.wr*.4);turn(HEAD,NECK,gy*.58,gp*.58-.95*bow+struck.wp*.6,-croll*.55-struck.wr*.6);
    // ---- arms
    const swing=own>0?FREE[walk]??FREE.walk:null,slope=near*(1-of('flat')),plumb=.65*Math.max(0,cpitch+bow); // over a bent back the arms still hang down
    // The arm under the mantle moves as in the clip, a little closer to the body: its cloth was woven on that pose, and a swing of his own puts
    // the forearm through it.
    const hush=wrapped&&quiet?near*((p.act==='talk'?1-m:0)+(p.was==='talk'?m:0)):0;
    for(const i of [0,1]){
      const x=i?-1:1,held=now.held[i]+(old_.held[i]-now.held[i])*m;turn(CLAV+i,CHEST,-x*g.round*slope*(1-.6*held),0,x*(.014*breath*deep+g.shrug*slope*(1-held)));
      const says=p.say>0&&i===p.hand&&legs?ease(p.say)*near:0,moves=swing?.[i]&&(i||!wrapped),ward=struck.ward>.01&&i===struck.wardSide&&held<.01&&(i||!wrapped)?ease(Math.min(1,struck.ward))*near:0;
      if(i&&carrying){
        const w=p.gift.draw;
        turn(UPPER+i,CLAV+i,.14*w,.30*w,0);
        turn(FORE+i,UPPER+i,.13*w,-.42*w,0);
        turn(HAND+i,FORE+i,0,.12*w,0);
        continue;
      }
      if(moves||says>0||ward>0){
        let up_=0,bend_=0,out=0,palm=0,wrist=0;
        if(moves){
        const c=S.clips[walk],late=c.row+(((row-c.row-2.7)%c.frames)+c.frames)%c.frames,a=angle(g,row,i),lag=angle(g,late,i)-a,fwd=a-C.arm[i],drawn=angle(g,row,2+i);
        // The elbow opens as the arm goes back and bends as it comes forward. The recorded man opens his right one late.
        const bent=mix(drawn,C.arm[2+i]+.5*fwd,.6),e=bent-C.arm[2+i];
        const up=(g.arm[i]-1)*fwd-.35*Math.min(0,C.arm[i]+.10),bend=g.elbow[i]+bent-drawn+Math.max(-.3,g.arm[i]-1)*(.6*e+.35*Math.max(0,fwd))-.62*Math.max(0,bent-.42); // the recorded forearm rises too far
        up_=(up+g.hang+plumb)*own;bend_=bend*own;out=x*(g.clear??0)*own;wrist=-1.15*lag*g.arm[i]*own;
        }
        // He speaks or greets with this hand, going or standing: the forearm comes up and beats time to the words.
        if(says>0){
          const e=says,rb=m?rowAt(S,p.was,p.wasTime):ra,a=mix(angle(g,ra,i),angle(g,rb,i),m),drawn=mix(angle(g,ra,2+i),angle(g,rb,2+i),m),t=p.beat,h=ease(p.high??0),A=(1-h)*Math.sin(6.3*t+Math.sin(2.1*t)),B=(1-h)*Math.sin(3.7*t+1.1);
          up_=mix(up_,.26+.10*B+.24*h-a,e);bend_=mix(bend_,1.28+.17*A+.12*B+.42*h-drawn,e);out+=x*(.09+.05*B)*e;palm=x*(.45+.30*B)*e;wrist=mix(wrist,.18+.14*A,e);
        }
        // The hand he puts up against whoever walks into him: before the chest, the palm outward.
        if(ward>0){
          const rb=m?rowAt(S,p.was,p.wasTime):ra,a=mix(angle(g,ra,i),angle(g,rb,i),m),drawn=mix(angle(g,ra,2+i),angle(g,rb,2+i),m);
          up_=mix(up_,.52-a,ward);bend_=mix(bend_,1.62-drawn,ward);out=mix(out,x*.16,ward);palm=mix(palm,-x*.9,ward);wrist=mix(wrist,-.55,ward);
        }
        turn(UPPER+i,CLAV+i,0,-up_,out);turn(FORE+i,UPPER+i,palm*.4,-bend_,0);turn(HAND+i,FORE+i,palm*.6,wrist,0);
      }else if(swing?.[i]){turn(UPPER,CLAV,0,-.5*plumb*own,-.09*own);for(const s of [FORE,HAND])D.copyWithin(12*s,12*UPPER,12*UPPER+12)}
      else if(!i&&hush>.001)still(hush);
      else{
        for(const s of [UPPER,FORE,HAND])D.copyWithin(12*(s+i),12*(CLAV+i),12*(CLAV+i)+12);
        // Who stands in a mantle keeps the elbow under it two centimetres closer to the body, or the forearm shows through. The hand stays where it is.
        // Not in a way to stand that has a drape of its own: that was woven round the arm as it is.
        const pull=wrapped&&!i?near*(1-of('drape')):0;
        if(pull>.001){
          const S0=3*UPPER,E=3*FORE,H=3*HAND,l=Math.hypot(J[H]-J[S0],J[H+1]-J[S0+1],J[H+2]-J[S0+2]),ax=(J[H]-J[S0])/l,ay=(J[H+1]-J[S0+1])/l,az=(J[H+2]-J[S0+2])/l,ex=J[E]-J[S0],ey=J[E+1]-J[S0+1],ez=J[E+2]-J[S0+2];
          const cx=ay*ez-az*ey,off=Math.hypot(cx,az*ex-ax*ez,ax*ey-ay*ex);
          if(off>.03&&Math.abs(cx)>.2*off){
            const q=-Math.sign(cx)*Math.min(.24,.020/off)*pull,sn=Math.sin(q),cs=Math.cos(q),v=1-cs;
            R[0]=cs+ax*ax*v;R[1]=ax*ay*v-az*sn;R[2]=ax*az*v+ay*sn;R[3]=ay*ax*v+az*sn;R[4]=cs+ay*ay*v;R[5]=ay*az*v-ax*sn;R[6]=az*ax*v-ay*sn;R[7]=az*ay*v+ax*sn;R[8]=cs+az*az*v;
            hang(UPPER,CLAV);D.copyWithin(12*FORE,12*UPPER,12*UPPER+12);
          }
        }
      }
      if(held>0){ // the hand stays on the load, the chin or the brow
        const h=3*(HAND+i),w=12*(HAND+i);at(D,12*(CLAV+i),J[3*(UPPER+i)],J[3*(UPPER+i)+1],J[3*(UPPER+i)+2],P);at(D,w,J[h],J[h+1],J[h+2],o3);const e=i&&p.grasp?of('load'):0,pin=12*(now.held[i]?now:old_).pin;at(D,pin,J[h]+(e&&e*p.grasp[0]),J[h+1]+(e&&e*p.grasp[1]),J[h+2]+(e&&e*p.grasp[2]),Q);
        for(let k=0;k<3;k++){Q[k]=o3[k]+(Q[k]-o3[k])*held;for(let j=0;j<3;j++){Ra[3*k+j]=D[w+4*k+j];Rb[3*k+j]=D[pin+4*k+j]}}
        const back=pin===12*HEAD?1:0;limb(UPPER+i,FORE+i,HAND+i,0,-.2*back,-back,0); // on the lap the elbow keeps to its own bend
        at(D,12*(FORE+i),J[h],J[h+1],J[h+2],o3);between(held,R);
        for(let k=0;k<3;k++){for(let j=0;j<3;j++)D[w+4*k+j]=R[3*k+j];D[w+4*k+3]=o3[k]-R[3*k]*J[h]-R[3*k+1]*J[h+1]-R[3*k+2]*J[h+2]}
      }
    }
    // ---- legs
    if(legs)for(const i of [0,1]){
      const f=F[i],k=6*i,h=3*(THIGH+i),c=12*main[CALF+i];at(D,0,J[h],J[h+1],J[h+2],P);
      const j=3*(CALF+i),l1=Math.hypot(J[j]-J[h],J[j+1]-J[h+1],J[j+2]-J[h+2]),e=3*(SOLE_+i),full=l1+Math.hypot(J[e]-J[j],J[e+1]-J[j+1],J[e+2]-J[j+2]);
      // While he pushes off, the knee gives: some 35 degrees when the toes leave
      // the ground, and no less until the foot has come forward.
      let push=0;
      if(ease_>0){const both=share(C.off[i]-C.on[1-i]),air=share(C.on[i]-C.off[i]),since=share(phi-C.off[i]+both);const fly=r&&share(phi-C.on[i])/share(C.off[i]-C.on[i]);push=ease_*((w&&both<.5?since<both?ease(since/both):1-ease(clamp(((since-both)/air-.35)/.4,0,1)):0)*w+(r&&(fly<1?ease(clamp((fly-.55)/.45,0,1)):1-ease(clamp((share(phi-C.off[i])/air-.35)/.4,0,1))))*r)}
      const most=full*(.998-.040*push),half=Math.acos(most/full),pole=.55*clamp(wrap(K[k+3]-f.was),-.9,.9),q=K[k+3]+toe[i],sq=Math.sin(q),cq=Math.cos(q);
      const gap=()=>Math.hypot(A2[3*i]-P[0],A2[3*i+1]-P[1],A2[3*i+2]-P[2])-most;
      // A leg that is too short lifts the heel, as far as the ankle goes. If
      // that is not enough the knee gives less, and only then the foot comes with the leg.
      const reach=mix(full*.998,most,clamp(f.h*30,0,1)),near_=()=>{const d=gap()+most;if(d>reach){if(!f.mode)f.pull=d-reach;const r=reach/d;for(let n=0;n<3;n++)A2[3*i+n]=P[n]+(A2[3*i+n]-P[n])*r}};
      if(K[k+4]<.02||K[k+2]<0)for(let n=0;n<8;n++){
        const d=gap(),low=Math.max(-1.25,DROP-half-f.tilt-Math.atan2((P[0]-A2[3*i])*sq+(P[2]-A2[3*i+2])*cq,P[1]-A2[3*i+1]));
        if(d<=0||K[k+4]<=low)break;K[k+4]=Math.max(low,K[k+4]-.02-d*5);ankle(i,f,K[k],K[k+1],K[k+2],K[k+3],K[k+4]);
      }
      near_();
      const bends=RISE+.18*(1-G); // under a whole standing weight an ankle bends farther than in a stride
      for(let n=0;n<4;n++){
        Q[0]=A2[3*i];Q[1]=A2[3*i+1];Q[2]=A2[3*i+2];limb(THIGH+i,CALF+i,SOLE_+i,M[c+2],M[c+6],M[c+10],pole);if(n===3)break;
        // How far the shin leans over the foot. No ankle passes its range: the
        // heel comes up under a shin that leans far, the toes come up in the air.
        at(D,12*(CALF+i),J[j],J[j+1],J[j+2],o3);const lean=Math.atan2((o3[0]-Q[0])*sq+(o3[2]-Q[2])*cq,o3[1]-Q[1])+K[k+4]+f.tilt,over=lean>bends?lean-bends:lean<DROP?(lean-DROP)*Math.min(1,f.h*12):0;
        if(Math.abs(over)<.01)break;K[k+4]=Math.max(-1.3,K[k+4]-over);ankle(i,f,K[k],K[k+1],K[k+2],K[k+3],K[k+4]);near_();
      }
      K[k+5]=1;
    }else for(const i of [0,1])for(const s of [THIGH,CALF,SOLE_,TOE])D.copyWithin(12*(s+i),0,12);
    // ---- tools
    const T=N*12;for(let t=0;t<3;t++){if(t===2){D.fill(0,T+24,T+36);D[T+24]=D[T+29]=D[T+34]=1}else D.copyWithin(T+12*t,12*CHEST,12*CHEST+12)}
    const prop=of('prop');
    if(prop>0){ // its foot stays on the ground, its top in the hand
      const b=12*tools,x=M[b+3],y=M[b+7],z=M[b+11],h=3*(HAND+1);at(D,12*(HAND+1),J[h],J[h+1],J[h+2],q3);at(D,T,x,y,z,o3);
      let u=x,v=y,w=z;const walks=legs?of('stick'):0;
      if(walks>0){ // a stride of his own length, so the stick stands still on the ground
        const f=now.stick?p.time:p.wasTime,k=p.stride??1,T=S.clips.walk.seconds,a=stick(f/T,C.on[0],k,S.speed*T*k*tall/wide),c=stick(f/T,...STICK);
        u+=(a[0]-c[0])*walks;v+=(a[1]-c[1])*walks;w+=(a[2]-c[2])*walks;
      }
      if(m&&now.prop&&old_.prop)v+=.045*Math.sin(Math.PI*m);
      o3[0]+=(u-o3[0])*prop;o3[1]+=(v-o3[1])*prop;o3[2]+=(w-o3[2])*prop;n1[0]=0;n1[1]=0;n1[2]=1;
      frame(J[h]-x,J[h+1]-y,J[h+2]-z,n1,F0);frame(q3[0]-o3[0],q3[1]-o3[1],q3[2]-o3[2],n1,F1);
      for(let i=0;i<3;i++){const t=T+4*i;let a=0;for(let k=0;k<3;k++){const v=F1[3*i]*F0[3*k]+F1[3*i+1]*F0[3*k+1]+F1[3*i+2]*F0[3*k+2];D[t+k]+=(v-D[t+k])*prop;a+=D[t+k]*(k===0?x:k===1?y:z)}D[t+3]=o3[i]-a}
    }
    // ---- write
    const mixed=m||carrying;
    const from=mixed?M:data,r0=mixed?0:Math.floor(ra)*width,r1=mixed?0:r0+width,kr=mixed?0:ra-Math.floor(ra);
    for(let b=0;b<n;b++){
      const d=12*(b<tools?seg[b]:N+b-tools),q=o+12*b,e=r0+12*b,f=r1+12*b;
      const m0=from[e]+(from[f]-from[e])*kr,m1=from[e+1]+(from[f+1]-from[e+1])*kr,m2=from[e+2]+(from[f+2]-from[e+2])*kr,m3=from[e+3]+(from[f+3]-from[e+3])*kr,
        m4=from[e+4]+(from[f+4]-from[e+4])*kr,m5=from[e+5]+(from[f+5]-from[e+5])*kr,m6=from[e+6]+(from[f+6]-from[e+6])*kr,m7=from[e+7]+(from[f+7]-from[e+7])*kr,
        m8=from[e+8]+(from[f+8]-from[e+8])*kr,m9=from[e+9]+(from[f+9]-from[e+9])*kr,ma=from[e+10]+(from[f+10]-from[e+10])*kr,mb=from[e+11]+(from[f+11]-from[e+11])*kr;
      for(let r=0;r<12;r+=4){const u=D[d+r],v=D[d+r+1],w=D[d+r+2];
        out[q+r]=u*m0+v*m4+w*m8;out[q+r+1]=u*m1+v*m5+w*m9;out[q+r+2]=u*m2+v*m6+w*ma;out[q+r+3]=u*m3+v*m7+w*mb+D[d+r+3]}
    }
    if(legs)for(const i of [0,1]){
      const f=F[i],k=6*i,a=main[SOLE_+i],t=main[TOE+i],r=rest,x=A2[3*i],y=A2[3*i+1],z=A2[3*i+2];
      flat(Ra,K[k+3],K[k+4]+f.tilt,.7*f.roll,toe[i]);direct(a,out,o+12*a,Ra,x,y,z);
      at(out,o+12*a,r[3*t],r[3*t+1],r[3*t+2],o3);flat(Ra,K[k+3],Math.max(f.toe,K[k+4])+f.tilt,0,toe[i]);direct(t,out,o+12*t,Ra,o3[0],o3[1],o3[2]);
    }
    const far=p.away??0;
    if(S.shapes&&far<FINGERS){
      const much=near*clamp((FINGERS-far)/3,0,1);
      fingers(p,out,o,0,ra,m,much);
      fingers(p,out,o,1,carrying?carrying.row:ra,carrying?0:m,much);
    }
    // A nearby gift follows the middle knuckle through the blend back
    // to idle. Sample the final skin transform only for its recipient.
    if(p.giftPalm){
      const b=rig.index.R_Finger2,i=3*b,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      at(out,o+12*b,rest[i],rest[i+1],rest[i+2],o3);
      p.giftPalm.set(p.x+wide*(c*o3[0]+s*o3[2]),
        p.y+(p.rise??0)+(look.shod?.0095:0)+tall*(o3[1]+.038),
        p.z+wide*(c*o3[2]-s*o3[0]));
      if(p.gift){
        p.gift.pivot.position.copy(p.giftPalm);
        p.gift.pivot.rotation.y=p.yaw;
      }
    }
    // ---- the skin of a forearm turns with the hand, half of it halfway: as forearms() in limbs.js does for the tables
    for(const i of [0,1]){
      const f=o+12*main[FORE+i],h=o+12*main[HAND+i],e=3*main[FORE+i],ax=long[3*i],ay=long[3*i+1],az=long[3*i+2],x=rest[e],y=rest[e+1],z=rest[e+2];
      for(let a=0;a<3;a++)for(let b=0;b<3;b++)R[3*a+b]=out[f+a]*out[h+b]+out[f+4+a]*out[h+4+b]+out[f+8+a]*out[h+8+b];
      const all=2*Math.atan2((R[7]-R[5])*ax+(R[2]-R[6])*ay+(R[3]-R[1])*az,1+R[0]+R[4]+R[8]);
      for(const j of [0,1]){
        const s=Math.sin(all*(j+1)/2),c=Math.cos(all*(j+1)/2),d=1-c,q=o+12*(n+2*i+j);
        R[0]=c+d*ax*ax;R[1]=d*ax*ay-s*az;R[2]=d*ax*az+s*ay;R[3]=d*ax*ay+s*az;R[4]=c+d*ay*ay;R[5]=d*ay*az-s*ax;R[6]=d*ax*az-s*ay;R[7]=d*ay*az+s*ax;R[8]=c+d*az*az;
        const tx=x-R[0]*x-R[1]*y-R[2]*z,ty=y-R[3]*x-R[4]*y-R[5]*z,tz=z-R[6]*x-R[7]*y-R[8]*z;
        for(let k=0;k<3;k++){const u=out[f+4*k],v=out[f+4*k+1],w=out[f+4*k+2];for(let b=0;b<3;b++)out[q+4*k+b]=u*R[b]+v*R[3+b]+w*R[6+b];out[q+4*k+3]=u*tx+v*ty+w*tz+out[f+4*k+3]}
      }
    }
  }
  return {solve,columns:n+ALONG};
}
