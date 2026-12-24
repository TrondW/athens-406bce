// Sound from arithmetic: the small set of tools every voice is built with.
// Runs in a worker, in Node (tools/sound-render.mjs) and nowhere near a frame.
// Everything works on Float32Array at the sample rate `sr`.
export const TAU=Math.PI*2;
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function dice(seed){
  let a=typeof seed==='number'?seed>>>0:[...String(seed)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
  const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.in=(lo,hi)=>lo+f()*(hi-lo);f.int=(lo,hi)=>Math.floor(f.in(lo,hi+1));f.of=a=>a[Math.floor(f()*a.length)];
  f.g=()=>{let s=0;for(let i=0;i<6;i++)s+=f();return (s-3)/.707};      // roughly normal, sd 1
  f.near=(v,part)=>v*(1+f.g()*part);
  return f;
}
export const buf=(sr,seconds)=>new Float32Array(Math.max(1,Math.round(sr*seconds)));
export function white(r,n){const x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=r()*2-1;return x}
export function pink(r,n){
  const x=new Float32Array(n);let a=0,b=0,c=0,d=0;
  for(let i=0;i<n;i++){const w=r()*2-1;a=.99765*a+w*.0990460;b=.96300*b+w*.2965164;c=.57000*c+w*1.0526913;d=w*.1848;x[i]=(a+b+c+d)*.22}
  return x;
}
// Second-order filters (RBJ cookbook). `f` may be a function of the sample
// index; it is then read every 32 samples.
function coef(type,f,q,sr,db){
  const w=TAU*clamp(f,8,sr*.49)/sr,c=Math.cos(w),s=Math.sin(w),al=s/(2*q);let b0,b1,b2,a0=1+al,a1=-2*c,a2=1-al;
  if(type==='lp'){b1=1-c;b0=b2=b1/2}
  else if(type==='hp'){b1=-(1+c);b0=b2=-b1/2}
  else if(type==='bp'){b0=al;b1=0;b2=-al}
  else if(type==='notch'){b0=1;b1=-2*c;b2=1}
  else{const A=10**(db/40);
    if(type==='peak'){b0=1+al*A;b1=-2*c;b2=1-al*A;a0=1+al/A;a2=1-al/A}
    else{const g=2*Math.sqrt(A)*al,k=type==='hs'?1:-1;           // hs high shelf, ls low shelf
      b0=A*((A+1)+k*(A-1)*c+g);b1=-k*2*A*((A-1)+k*(A+1)*c);b2=A*((A+1)+k*(A-1)*c-g);
      a0=(A+1)-k*(A-1)*c+g;a1=k*2*((A-1)-k*(A+1)*c);a2=(A+1)-k*(A-1)*c-g}}
  return [b0/a0,b1/a0,b2/a0,a1/a0,a2/a0];
}
export function filter(x,sr,type,f,q=.707,db=0){
  const y=new Float32Array(x.length),move=typeof f==='function';let [b0,b1,b2,a1,a2]=coef(type,move?f(0):f,q,sr,db),u=0,v=0;
  for(let i=0;i<x.length;i++){
    if(move&&!(i&31))[b0,b1,b2,a1,a2]=coef(type,f(i),q,sr,db);
    const s=x[i],o=b0*s+u;u=b1*s-a1*o+v;v=b2*s-a2*o;y[i]=o;
  }
  return y;
}
export const lp=(x,sr,f,q)=>filter(x,sr,'lp',f,q),hp=(x,sr,f,q)=>filter(x,sr,'hp',f,q),bp=(x,sr,f,q)=>filter(x,sr,'bp',f,q);
export function add(out,x,at=0,g=1){at=Math.round(at);for(let i=Math.max(0,-at),n=Math.min(x.length,out.length-at);i<n;i++)out[at+i]+=x[i]*g;return out}
/** Add around the end, so that a loop has no seam. */
export function wrap(out,x,at,g=1){const n=out.length;at=((Math.round(at)%n)+n)%n;for(let i=0;i<x.length;i++){out[at]+=x[i]*g;if(++at===n)at=0}return out}
export function gain(x,g){if(typeof g==='function')for(let i=0;i<x.length;i++)x[i]*=g(i);else for(let i=0;i<x.length;i++)x[i]*=g;return x}
/** Piecewise envelope from [seconds,value] pairs, eased. */
export function shape(x,sr,points){
  let k=0;for(let i=0;i<x.length;i++){const t=i/sr;while(k<points.length-2&&t>points[k+1][0])k++;
    const [a,p]=points[k],[b,q]=points[Math.min(k+1,points.length-1)],u=clamp((t-a)/((b-a)||1),0,1);x[i]*=p+(q-p)*u*u*(3-2*u)}
  return x;
}
/** exp decay after a short rise */
export function hit(x,sr,attack,t60,at=0){const n=attack*sr,k=Math.exp(-6.9/(t60*sr)),o=Math.round(at*sr);let e=1;for(let i=0;i<x.length;i++){if(i<o){x[i]=0;continue}const j=i-o;if(j<n)x[i]*=.5-.5*Math.cos(Math.PI*j/n);else{x[i]*=e;e*=k}}return x}
/** Ringing body: modes [[hertz,level,t60],…], struck at `at` seconds. */
export function ring(out,sr,modes,at=0,g=1,soft=0){
  const o=Math.round(at*sr);if(o>=out.length)return out;
  for(const [f,a,t] of modes){
    if(f>sr*.47)continue;
    // A soft striker cannot excite partials above about 1/contact time.
    const w=TAU*f/sr,k=Math.exp(-6.9/(t*sr)),c=Math.cos(w)*k,s=Math.sin(w)*k,amp=g*a*(soft?1/(1+(f*soft*3)**2):1);
    let x=1,y=0;const n=Math.min(out.length-o,Math.ceil(t*sr*1.25));
    for(let i=0;i<n;i++){out[o+i]+=y*amp;const z=x*c-y*s;y=x*s+y*c;x=z}
  }
  return out;
}
/** Many small collisions: count grains, each a tiny damped ring. */
export function grains(out,sr,r,{from=0,to,count,f:[lo,hi],t=[.001,.004],env=()=>1,g=1,skew=2}){
  const S=TAU/sr,end=out.length;
  for(let i=0;i<count;i++){
    const at=r.in(from,to),e=env((at-from)/(to-from));if(e<=.002)continue;
    const a=g*e*Math.pow(r(),skew)*(r()<.5?-1:1),f=lo*Math.pow(hi/lo,r()),d=r.in(t[0],t[1]),k=Math.exp(-6.9/(d*sr)),c=Math.cos(S*f)*k,s=Math.sin(S*f)*k;
    let x=0,y=a,j=Math.round(at*sr);for(let n=Math.min(end-j,Math.ceil(d*sr));n>0;n--){out[j++]+=y;const z=x*c-y*s;y=x*s+y*c;x=z}
  }
  return out;
}
/** A bubble under water: a tone that rises as it nears the surface (Minnaert). */
export function bubble(out,sr,{at,f,rise=.25,t=.05,g=1,loop=false}){
  let o=Math.round(at*sr),ph=0;const n=Math.ceil(t*sr*1.2),k=Math.exp(-6.9/(t*sr)),L=out.length;let e=g;
  for(let i=0;i<n;i++){let j=o+i;if(j>=L){if(!loop)break;j%=L}
    ph+=TAU*f*(1+rise*i/n)/sr;out[j]+=Math.sin(ph)*e*(i<24?i/24:1);e*=k}
  return out;
}
/** Slow wandering value per sample; periodic over n when `loop`. mean 0, about -1..1 */
export function drift(r,n,step,loop=true){
  const m=Math.max(4,Math.round(n/step)),p=Array.from({length:m},()=>r.g()*.6),x=new Float32Array(n);
  for(let i=0;i<n;i++){const u=i/n*m,k=Math.floor(u),t=u-k,at=j=>loop?p[((j%m)+m)%m]:p[clamp(j,0,m-1)],a=at(k-1),b=at(k),c=at(k+1),d=at(k+2);
    x[i]=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
  return x;
}
/** Make a longer take into a seamless loop of `seconds`: equal-power crossfade. */
export function seam(x,sr,seconds){
  const n=Math.round(seconds*sr),f=x.length-n;if(f<=0)return x;
  const y=x.slice(0,n);for(let i=0;i<f;i++){const t=i/f*Math.PI/2;y[i]=x[i]*Math.sin(t)+x[n+i]*Math.cos(t)}
  return y;
}
/** Change speed and pitch together, linear reading. */
export function speed(x,k){const y=new Float32Array(Math.floor(x.length/k));for(let i=0;i<y.length;i++){const u=i*k,j=u|0,t=u-j;y[i]=x[j]*(1-t)+(x[j+1]??0)*t}return y}
export const soft=(x,k=1)=>{for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*k);return x};
export const fade=(x,sr,a=.002,b=.01)=>{const m=Math.min(x.length>>1,a*sr|0),n=Math.min(x.length>>1,b*sr|0);for(let i=0;i<m;i++)x[i]*=i/m;for(let i=0;i<n;i++)x[x.length-1-i]*=i/n;return x};

// ---- measuring, ITU-R BS.1770 weighting at any rate ----
export function weigh(x,sr){return filter(filter(x,sr,'hs',1682,.7072,4),sr,'hp',38.1,.5003)}
/** Loudest 400 ms in LUFS, counting a shorter sound as if silence followed. */
export function loudest(chans,sr){
  const n=Math.round(.4*sr),h=n>>2;let best=0;const w=chans.map(c=>weigh(c,sr)),L=w[0].length;
  for(let a=0;a===0||a+n<=L;a+=h){let e=0;for(const c of w)for(let i=a,m=Math.min(L,a+n);i<m;i++)e+=c[i]*c[i];best=Math.max(best,e/n)}
  return best>1e-12?-.691+10*Math.log10(best):-120;
}
export const peak=chans=>{let p=0;for(const c of chans)for(let i=0;i<c.length;i++){const v=Math.abs(c[i]);if(v>p)p=v}return p};
