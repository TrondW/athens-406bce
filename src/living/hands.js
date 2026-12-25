// How a hand is held: one description for everybody, the people of the town and
// Lykos. A shape is 21 numbers in degrees, as a doctor would write them down.
// Forefinger to little finger: how far it stands to the thumb's side, then the
// bend of knuckle, middle joint and end joint. The thumb: how far it stands off
// to the side, how far in front of the palm, its roll towards the fingers, and
// the bend of its two joints. A straight hand is all noughts.
//
// The rest positions of the fingers, their order and the sizes of a slack hand
// are drawn from looking at hands. The limits are those of any handbook of
// joints, rounded; nothing here may go beyond them.
export const SIZE=21,THUMB=16;
const shape=(index,middle,ring,little,thumb)=>Float32Array.from([...index,...middle,...ring,...little,...thumb]);
export const LEAST=shape([-12,-12,0,0],[-10,-12,0,0],[-14,-12,0,0],[-24,-12,0,0],[2,0,-12,-6,-6]);
export const MOST=shape([16,88,108,72],[10,90,110,74],[8,92,112,74],[8,94,108,76],[58,62,60,58,74]);
export const SHAPES={
  // Stretched, as far as anyone stretches a hand without thinking of it.
  open:shape([5,6,9,4],[0,5,11,5],[-5,8,13,6],[-13,9,14,6],[44,24,4,8,6]),
  // Hanging. Each finger a little more bent than the one before it, the thumb beside the forefinger.
  slack:shape([3,17,27,12],[0,24,33,15],[-3,29,38,17],[-7,31,40,18],[27,33,12,16,20]),
  // Round a ball.
  hollow:shape([4,36,46,24],[0,40,50,26],[-4,43,54,27],[-9,45,54,27],[27,46,28,20,26]),
  // Closed on nothing thick.
  closed:shape([2,62,82,40],[0,66,86,42],[-3,69,88,42],[-7,72,86,42],[17,50,40,30,38]),
  fist:shape([1,74,98,54],[0,78,100,56],[-3,81,101,56],[-6,84,98,56],[12,50,46,36,50]),
  // The forefinger stays out, the thumb lies on the middle finger.
  point:shape([1,3,9,5],[0,58,84,40],[-2,66,90,42],[-5,70,88,42],[16,48,40,30,40]),
  // What a speaker holds between finger and thumb is a fine point.
  pinch:shape([2,46,52,26],[0,30,40,20],[-5,22,32,15],[-11,18,27,12],[24,50,40,14,28]),
  // Laid flat: on a thigh, a table, dough.
  flat:shape([4,2,7,3],[0,1,8,4],[-4,3,9,4],[-10,5,9,4],[36,14,0,6,8]),
};
const KEYS=[[0,'open'],[.3,'slack'],[.6,'hollow'],[.92,'closed'],[1.15,'fist']];
export const mix=(a,b,t,out=new Float32Array(SIZE))=>{for(let i=0;i<SIZE;i++)out[i]=a[i]+(b[i]-a[i])*t;return out};
/** 0 open, .3 slack, .6 round something thick, .9 closed. */
export function curl(amount,out=new Float32Array(SIZE)){
  let k=0;while(k<KEYS.length-2&&amount>KEYS[k+1][0])k++;const [a,A]=KEYS[k],[b,B]=KEYS[k+1];
  return mix(SHAPES[A],SHAPES[B],Math.min(1.2,Math.max(-.2,(amount-a)/(b-a))),out);
}
export function within(s){for(let i=0;i<SIZE;i++)s[i]=s[i]>=LEAST[i]?s[i]<=MOST[i]?s[i]:MOST[i]:LEAST[i];return s}

const rad=Math.PI/180,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],less=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],long=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=long(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
/** The bones of one hand at rest. at(name): the place of a joint, 'Hand', 'Forearm', 'Finger0' to 'Finger42'. */
export function handOf(side,at){
  const wrist=at('Hand'),elbow=at('Forearm'),J=[0,1,2,3,4].map(f=>['','1','2'].map(e=>less(at('Finger'+f+e),wrist)));
  const along=unit(plus(J[2][0],J[3][0])),across=unit(plus(less(J[1][0],J[4][0]),along,-dot(less(J[1][0],J[4][0]),along)));
  const palm=cross(along,across).map(v=>v*(side==='L'?1:-1)),turn=cross(along,across),size=long(J[2][0])/.0957; // against the man's hand
  const h={side,wrist,elbow,along,across,palm,turn,size,J,fore:unit(less(wrist,elbow)),fingers:[]};
  // The last bone ends at the tip: these lengths are read off the skin.
  const tip=[.0245,.0195,.0195,.0190,.0155];
  for(let f=1;f<5;f++){
    const d=[less(J[f][1],J[f][0]),less(J[f][2],J[f][1])].map(unit),end=unit(plus(d[1],less(d[1],d[0]),.8)),flat=unit(plus(d[0],palm,-dot(d[0],palm)));
    const a=v=>Math.atan2(dot(v,palm),dot(v,flat)),hinge=cross(flat,palm);
    h.fingers[f]={spread:Math.atan2(dot(flat,across),dot(flat,along)),bent:[a(d[0]),a(d[1]),a(end)],hinge,bones:[less(J[f][1],J[f][0]),less(J[f][2],J[f][1]),end.map(v=>v*tip[f]*size)]};
  }
  {
    // The nail of the resting thumb looks away from the fingers and a little to the palm's side.
    const d=[less(J[0][1],J[0][0]),less(J[0][2],J[0][1])].map(unit),nail=unit(plus(across,palm,.18)),hinge=unit(cross(nail,d[1])),bend=(a,b)=>Math.atan2(dot(hinge,cross(a,b)),dot(a,b));
    // Its last bone goes on as the one before it does.
    h.fingers[0]={first:d[0],bent:[bend(d[0],d[1]),0],hinge,roll:Math.sign(dot(cross(across,palm),along)),bones:[less(J[0][1],J[0][0]),less(J[0][2],J[0][1]),d[1].map(v=>v*tip[0]*size)]};
  }
  return h;
}
// ---- quaternions as four numbers in a row
const about=(o,i,a,angle)=>{const s=Math.sin(angle/2);o[i]=a[0]*s;o[i+1]=a[1]*s;o[i+2]=a[2]*s;o[i+3]=Math.cos(angle/2)};
const times=(o,i,a,j,b,k)=>{const x=a[j],y=a[j+1],z=a[j+2],w=a[j+3],X=b[k],Y=b[k+1],Z=b[k+2],W=b[k+3];o[i]=w*X+x*W+y*Z-z*Y;o[i+1]=w*Y-x*Z+y*W+z*X;o[i+2]=w*Z+x*Y-y*X+z*W;o[i+3]=w*W-x*X-y*Y-z*Z};
const carry=(o,i,q,j,v)=>{const x=q[j],y=q[j+1],z=q[j+2],w=q[j+3],a=v[0],b=v[1],c=v[2],r=2*(y*c-z*b),s=2*(z*a-x*c),t=2*(x*b-y*a);o[i]=a+w*r+y*t-z*s;o[i+1]=b+w*s+z*r-x*t;o[i+2]=c+w*t+x*s-y*r};
const A=new Float64Array(4),B=new Float64Array(4),C=new Float64Array(4),aim=[0,0,0],T=[0,0,0];
/**
 * Bends the hand h to a shape. W: 15 turns (four numbers each) of thumb to
 * little finger, three bones each, against the same bones at rest, as the hand
 * has them; X: where those bones begin, measured from the wrist; with tips the
 * five finger ends after them.
 */
export function bend(h,s,W,X,tips=false){
  for(let f=1;f<5;f++){
    const g=h.fingers[f],k=4*(f-1),o=12*f;about(A,0,h.turn,s[k]*rad-g.spread);let sum=0;
    for(let j=0;j<3;j++){sum+=s[k+1+j]*rad;about(B,0,g.hinge,sum-g.bent[j]);times(W,o+4*j,A,0,B,0)}
  }
  const g=h.fingers[0],a=s[16]*rad,b=s[17]*rad,ca=Math.cos(a)*Math.cos(b),sa=Math.sin(a)*Math.cos(b),sb=Math.sin(b),d=g.first;
  for(let i=0;i<3;i++)aim[i]=ca*h.along[i]+sa*h.across[i]+sb*h.palm[i];
  // The shortest way from the bone at rest to there, then the roll about itself.
  let w=1+dot(d,aim),l;A[0]=d[1]*aim[2]-d[2]*aim[1];A[1]=d[2]*aim[0]-d[0]*aim[2];A[2]=d[0]*aim[1]-d[1]*aim[0];l=Math.hypot(A[0],A[1],A[2],w);A[0]/=l;A[1]/=l;A[2]/=l;A[3]=w/l;
  about(B,0,aim,g.roll*s[18]*rad);times(W,0,B,0,A,0);
  about(B,0,g.hinge,s[19]*rad-g.bent[0]);times(W,4,W,0,B,0);about(B,0,g.hinge,s[19]*rad-g.bent[0]+s[20]*rad);times(W,8,W,0,B,0);
  for(let f=0;f<5;f++){
    const r=h.J[f][0],g=h.fingers[f].bones,o=9*f;X[o]=r[0];X[o+1]=r[1];X[o+2]=r[2];
    for(let j=0;j<(tips?3:2);j++){carry(T,0,W,12*f+4*j,g[j]);const to=j<2?o+3*j+3:45+3*f;for(let i=0;i<3;i++)X[to+i]=X[o+3*j+i]+T[i]}
  }
}

/** What shape a hand has whose bones point along dir(f,j), seen from the resting hand: for recorded fingers, which bend moderately. */
export function read(h,dir,out=new Float32Array(SIZE)){
  const deg=1/rad;
  for(let f=1;f<5;f++){
    const d=[0,1,2].map(j=>dir(f,j)),k=4*(f-1),flat=Math.hypot(dot(d[0],h.along),dot(d[0],h.across)),x=dot(d[0],h.across),y=dot(d[0],h.along),own=[0,1,2].map(i=>(h.along[i]*y+h.across[i]*x)/(flat||1));
    let last=0;out[k]=Math.atan2(x,y)*deg;for(let j=0;j<3;j++){const a=Math.atan2(dot(d[j],h.palm),dot(d[j],own))*deg;out[k+1+j]=a-last;last=a}
  }
  const d=[0,1,2].map(j=>dir(0,j)),bow=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*deg;
  out[16]=Math.atan2(dot(d[0],h.across),dot(d[0],h.along))*deg;out[17]=Math.asin(dot(d[0],h.palm))*deg;out[18]=10;out[19]=bow(d[0],d[1]);out[20]=bow(d[1],d[2]);
  return out;
}

// ---- grips
const W_=new Float64Array(60),X_=new Float64Array(60),THICK=[[.0105,.0095,.0085],[.0088,.0078,.0068],[.0090,.0080,.0070],[.0086,.0075,.0066],[.0076,.0066,.0058]];
/** Where a shaft r thick lies in the hand: on the way from the wrist to the middle knuckle, a thick one farther out, or it would be in the thumb. */
export const seat=r=>.86+Math.max(0,r-.02)*9;
/** Round a shaft r thick from its middle. It lies on the palm at the knuckles, palm being the thickness of the flesh there,
 * and leans by tilt from the thumb's side towards the finger tips: nobody holds a stick square to his hand.
 * near: the shape found for a tilt close to this one, so that no finger or thumb changes its place in between. */
export function grasp(h,r,palm=.0145,tilt=.21,near=null){
  const start=near??curl(Math.min(.95,Math.max(.2,1.13-r*17)));
  const k_=unit(h.J[2][0]),side=less(h.J[1][0],h.J[4][0]),over=unit(plus(side,k_,-dot(side,k_))),up=cross(k_,over).map(v=>v*(h.side==='L'?1:-1));
  const at=plus(h.J[2][0].map(v=>v*seat(r)),up,palm+r),dir=plus(over.map(v=>v*Math.cos(tilt)),k_,Math.sin(tilt));
  const s=Float32Array.from(start),d=unit(dir),k=h.size,point=[0,0,0];
  const off=(p)=>{const v=less(p,at),t=dot(v,d);return Math.hypot(v[0]-d[0]*t,v[1]-d[1]*t,v[2]-d[2]*t)};
  const spot=(f,j,t)=>{const o=9*f+3*j,e=j<2?o+3:45+3*f;for(let i=0;i<3;i++)point[i]=X_[o+i]+(X_[e+i]-X_[o+i])*t;return point};
  const mm=1000;
  // How badly a finger lies: inside the shaft, in the flesh of the palm, or away from what it should touch.
  const finger=f=>()=>{
    bend(h,s,W_,X_,true);let bad=0;const n=4*(f-1);
    for(let j=0;j<3;j++){let near=1e9;for(const t of [.25,.5,.75,1]){
      const p=spot(f,j,t),gap=(off(p)-r-THICK[f][j]*k)*mm;if(gap<0)bad+=gap*gap*4;near=Math.min(near,gap);
      const deep=(dot(p,h.palm)-(.0125+THICK[f][j])*k)*mm;if(dot(p,h.along)<.088*k&&deep<0&&j)bad+=deep*deep*3;
    }if(j&&near>0)bad+=near*near*(j===2?.8:.5)}
    const c=s[n+3]-.5*s[n+2];return bad+.03*c*c+.05*((s[n+1]-start[n+1])**2+(s[n+2]-start[n+2])**2);
  };
  const search=(cost,free,first)=>{
    let best=cost();
    for(let step=first;step>.6;step*=.5)for(let turn=0;turn<2;turn++)for(const i of free)for(const way of [1,-1]){
      const old=s[i];s[i]=Math.min(MOST[i],Math.max(LEAST[i],old+way*step));const c=cost();if(c<best)best=c;else s[i]=old}
    return best;
  };
  // A finger that begins on the wrong side of the shaft would stay there: each is tried from a few beginnings.
  for(let f=1;f<5;f++){
    const n=4*(f-1),free=[n+1,n+2,n+3];let least=1e9,best=null;
    for(const [a,b] of [[start[n+1],start[n+2]],[12,40],[20,88],[62,40],[80,80]]){s[n+1]=a;s[n+2]=b;s[n+3]=b*.5;const c=search(finger(f),free,20);if(c<least-1){least=c;best=free.map(i=>s[i])}}
    free.forEach((i,j)=>s[i]=best[j]);
  }
  // The thumb comes round from the other side and lies on the shaft or, where that is thin, on the fingers.
  const apart=(p,f,j)=>{const a=9*f+3*j,b=j<2?a+3:45+3*f,v=[X_[b]-X_[a],X_[b+1]-X_[a+1],X_[b+2]-X_[a+2]],u=[p[0]-X_[a],p[1]-X_[a+1],p[2]-X_[a+2]],t=Math.min(1,Math.max(0,dot(u,v)/dot(v,v)));return Math.hypot(u[0]-v[0]*t,u[1]-v[1]*t,u[2]-v[2]*t)};
  const ease=1+(r/.016)**2; // round a cup it stands as it likes to, round a rod it goes where the rod is
  const thumb=()=>{
    bend(h,s,W_,X_,true);let bad=0,rest=1e9;
    for(let j=1;j<3;j++)for(const t of [.3,.65,1]){
      const p=[...spot(0,j,t)],thick=THICK[0][j]*k,gap=(off(p)-r-thick)*mm;if(gap<0)bad+=gap*gap*4;let near=gap;
      for(const f of [1,2])for(let i=0;i<3;i++){const g=(apart(p,f,i)-thick-THICK[f][i]*k)*mm;if(g<0)bad+=g*g*4;near=Math.min(near,g)}
      if(j===2)rest=Math.min(rest,near);
    }
    if(rest>0)bad+=rest*rest*1.5;
    // It lies across, over the forefinger's and the middle finger's side of the thing.
    const p=spot(0,2,1),c=(dot(p,h.across)-dot(h.J[2][0],h.across)-.004*k)*mm;bad+=.12/ease*c*c;
    for(const [i,v,w] of [[16,18,.010],[17,44,.010],[18,34,.004],[19,20,.006],[20,26,.006]])bad+=w*ease*(s[i]-v)**2;
    return bad;
  };
  const free=[16,17,18,19,20];let least=1e9,best=null;
  for(const from of [free.map(i=>start[i]),...(r>.03?[[50,60,45,0,10]]:near?[]:[[46,30,10,20,20],[10,58,40,10,10]])].slice(r>.03?1:0)){free.forEach((i,j)=>s[i]=from[j]);const c=search(thumb,free,20);if(c<least-1){least=c;best=free.map(i=>s[i])}}
  free.forEach((i,j)=>s[i]=best[j]);return within(s);
}

/** Small movements that a hand never quite stops making. who: a number of the
 * person, t: seconds, step: the place in the stride, from 0 to 1, or -1; much:
 * 0 for a hand that holds something. Adds to s. */
export function alive(s,who,i,t,step=-1,much=1){
  const own=(k)=>{const v=Math.sin(who*12.9898+k*78.233+i*37.719)*43758.5453;return v-Math.floor(v)};
  // Everybody carries his hands in his own way, and the left not like the right.
  const base=(own(1)-.42)*15,fan=(own(2)-.5)*9,breath=1.3*Math.sin(t*1.45+own(3)*6.3),shift=1.7*Math.sin(t*.37+own(4)*6.3)+1.1*Math.sin(t*.83+own(5)*6.3);
  const swing=step<0?0:3.2*Math.sin(6.2832*(step+(i?.5:0)+.12));
  for(let f=0;f<4;f++){
    const k=4*f,lag=.22*f,c=base+fan*(f-1.5)/1.5+breath+shift*Math.cos(lag*3)+(step<0?0:3.2*Math.sin(6.2832*(step+(i?.5:0)+.12-lag*.18)));
    s[k]+=much*(own(6+f)-.5)*3.5;s[k+1]+=much*c*.62;s[k+2]+=much*c;s[k+3]+=much*c*.5;
  }
  s[16]+=much*((own(11)-.5)*8+.5*breath);s[17]+=much*((own(12)-.5)*8+.3*swing);s[19]+=much*(own(13)-.5)*8;s[20]+=much*((own(14)-.4)*14+.5*shift);
  return s;
}
