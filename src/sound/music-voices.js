// Music for a few moments of the story, and what the city itself plays.
//
// Every melody here is new. No surviving score is quoted. What is borrowed is
// the material: seven strings; scales built from two like fourths a tone
// apart; and the sizes of the steps that Archytas of Taras, a younger
// contemporary of these events, gave for the diatonic (28:27, 8:7, 9:8) and
// the chromatic (28:27, 243:224, 32:27), as Ptolemy reports them, Harmonics
// 1.13. The pitch (a = 220) is ours.
// The ratios were checked in modern accounts of Archytas, not in Ptolemy
// himself.
import {TAU,buf,white,filter,lp,hp,bp,add,wrap,gain,shape,hit,ring,drift,fade,soft,lerp,clamp} from './dsp.js';

const e=165;
export const diatonic={e,f:e*28/27,g:e*32/27,a:e*4/3,b:e*1.5,c:e*1.5*28/27,d:e*1.5*32/27,E:e*2};
export const chromatic={e,f:e*28/27,k:e*9/8,a:e*4/3,b:e*1.5,c:e*1.5*28/27,C:e*1.5*9/8,E:e*2};
export const strings=[diatonic.e,diatonic.f,diatonic.g,diatonic.a,diatonic.b,diatonic.d,diatonic.E];

// One way for the string to swing. A string swings in two planes at once, and
// they do not agree about pitch or patience: that is what makes it sing on.
function swing(sr,r,f,burst,len,t60,dark,out,g){
  const n=out.length,P=sr/f,N=Math.floor(P-dark/(1-dark)-.05),frac=clamp(P-dark/(1-dark)-N,.05,1.2),line=new Float32Array(N+1),loss=Math.pow(10,-3*P/sr/t60),k=(1-frac)/(1+frac);let at=0,z=0,ap=0,px=0;
  for(let i=0;i<=N;i++)line[i]=burst[i%burst.length];
  for(let i=0;i<n;i++){const v=line[at];z=z*dark+(1-dark)*v;const y=k*z+px-k*ap;px=z;ap=y;line[at]=y*loss;out[i]+=v*g;if(++at>=N)at=0}
}
/** A gut string over a shell or a wooden box: a burst running round a leaky loop. */
export function pluck(sr,r,f,{hard=.6,len=1.9,where=.21}={}){
  const o=buf(sr,len),P=sr/f,N=Math.ceil(P)+2,burst=new Float32Array(N);
  // The finger or plektron rounds the corner of the plucked shape.
  const w=lp(white(r,N),sr,lerp(1100,6500,hard),.6),q=Math.max(1,Math.round(N*where));let mean=0;
  for(let i=0;i<N;i++){burst[i]=.6*(w[i]-(i>=q?w[i-q]:0))+.9*((i/N<where?i/N/where:(1-i/N)/(1-where))-.5);mean+=burst[i]/N}for(let i=0;i<N;i++)burst[i]-=mean;
  const t60=clamp(260/f,.5,1.5);swing(sr,r,f,burst,len,t60,.34,o,.8);swing(sr,r,f*(1+r.in(.0006,.0014)),burst,len,t60*1.9,.30,o,.3);
  const body=add(add(bp(o,sr,215,2.2),bp(o,sr,430,2.6),0,.8),bp(o,sr,980,1.6),0,.6),y=add(gain(hp(o,sr,120),.6),body,0,.8);
  add(y,hit(bp(white(r,sr*.02|0),sr,lerp(1800,3200,hard),.8),sr,.0006,.007),0,.13*hard);ring(y,sr,[[190,.12,.07],[330,.08,.05]],0,hard);
  return fade(y,sr,.0004,.25);
}
/**
 * One pipe of the aulos: a double reed on a narrow straight bore. Buzzing,
 * strong in the odd partials, never quite steady. notes: [[hertz,seconds,level]]
 */
export function pipe(sr,r,notes,{len,cents=0,bright=1,slur=.03,wob=.004}={}){
  const T=2048,table=new Float32Array(T);for(let h=1;h<=26;h++){const f=h*240,bump=1+1.7*Math.exp(-(((f-1500)/650)**2))+1.1*Math.exp(-(((f-2900)/800)**2)),a=(h%2?1:.42)*bump/Math.pow(h,1.02/bright),p=h*h*.31;for(let i=0;i<T;i++)table[i]+=a*Math.sin(TAU*h*i/T+p)}
  const total=len??notes.reduce((s,n)=>s+n[1],0)+.25,o=buf(sr,total),n=o.length,dr=drift(r,n,sr*.25,false),fast=drift(r,n,sr*.018,false),k=2**(cents/1200),air=bp(white(r,n),sr,2600,.6);
  let p=r(),i=0,f=notes[0][0],lev=0;const vr=r.in(4.6,5.4);
  let j=0,start=0;for(const [,s] of notes)start+=0;let edge=notes[0][1]*sr,from=0;
  for(;i<n;i++){
    while(j<notes.length&&i>=edge){j++;from=edge;edge+=(notes[j]?.[1]??1e9)*sr}
    const note=notes[Math.min(j,notes.length-1)],on=j<notes.length?(note[2]??1):0,t=(i-from)/sr,left=(edge-i)/sr;
    f+=(note[0]-f)*(1-Math.exp(-1/(slur*sr*.4)));
    const aim=on*(t<.03?.6:1)*(left<.035?.45:1)*(.92+.1*Math.min(1,t));lev+=(aim-lev)*(aim>lev?.0032:.0016)*32000/sr;
    const vib=Math.sin(TAU*vr*i/sr)*wob*Math.min(1,t*1.6),scoop=-.018*Math.exp(-t/.022);
    p+=f*k*(1+vib+scoop+.0028*dr[i]+.0012*fast[i])/sr;const u=(p-Math.floor(p))*T,m=u|0,a=table[m],b=table[(m+1)%T];
    o[i]=(a+(b-a)*(u-m))*lev*(1+.07*fast[i])*.3+air[i]*lev*.05;
  }
  return fade(lp(hp(o,sr,130),sr,6800),sr,.004,.08);
}
/** Both pipes in one mouth: the lower holds or doubles, and the two beat. */
export function aulos(sr,r,notes,drone){
  const len=notes.reduce((s,n)=>s+n[1],0)+.45,o=pipe(sr,r,notes,{len}),low=pipe(sr,r,Array.isArray(drone)?drone:[[drone,len-.35,.8]],{len,cents:r.in(3,7),bright:.9,wob:.0015});
  return add(o,low,0,.55);
}
/** Tympanon: a skin on a hoop, held in one hand and struck with the other. */
export function drum(sr,r,kind='low'){
  const o=buf(sr,.9),f=r.near(92,.015);
  if(kind==='low'){ring(o,sr,[[f*1.03,1,.42],[f*1.59,.55,.26],[f*2.14,.38,.18],[f*2.65,.24,.12],[f*3.5,.14,.07]],.001,.9,.0009);add(o,hit(lp(white(r,sr*.06|0),sr,900),sr,.002,.04),0,.5)}
  else{ring(o,sr,[[f*1.6,.4,.1],[f*2.9,.5,.07],[f*4.2,.45,.05],[f*6.1,.3,.035]],.001,.7,.0002);add(o,hit(bp(white(r,sr*.04|0),sr,2300,.8),sr,.0008,.022),0,.6)}
  return fade(o,sr,.0005,.1);
}
/** Lips on bronze: the louder the breath, the more of the upper tones. notes: [[hertz,seconds,level]] */
export function brass(sr,r,notes,{bright=1,slur=.05}={}){
  const total=notes.reduce((s,n)=>s+n[1],0)+.35,o=buf(sr,total),n=o.length,dr=drift(r,n,sr*.3,false),air=bp(white(r,n),sr,1500,.6);let j=0,edge=notes[0][1],p=0,f=notes[0][0]*.92,lev=0,from=0;
  for(let i=0;i<n;i++){
    const t=i/sr;while(j<notes.length&&t>=edge){j++;from=edge;edge+=notes[j]?.[1]??1e9}
    const m=notes[Math.min(j,notes.length-1)],at=t-from,on=j<notes.length?(m[2]??1)*(edge-t<.05?.25:1)*(at<.09?.75+.5*at/.09:1):0;f+=(m[0]-f)*(1-Math.exp(-1/(slur*sr*.35)));lev+=(on-lev)*(on>lev?.0011:.0006)*32000/sr;
    p+=f*(1+.004*dr[i]+.004*Math.sin(TAU*5.1*t)*Math.min(1,Math.max(0,at-.35)))/sr;const w=TAU*(p%1),top=(500+3600*bright*lev**1.7)/f;let v=0;for(let h=1;h<=22;h++){const a=1/(1+Math.exp((h-top)*1.1));if(a<.004)break;v+=a*Math.sin(h*w+h*h*.13)/Math.sqrt(h)}
    o[i]=v*lev*.25+air[i]*lev*.03;
  }
  return fade(hp(o,sr,90),sr,.004,.12);
}
const play=(sr,r,len,score)=>{const o=buf(sr,len);for(const [at,f,g=1,o2={}] of score)add(o,pluck(sr,r,f,{hard:.35+.4*g,...o2}),(at+r.g()*.008)*sr,g);return fade(o,sr,.001,.5)};
const D=diatonic,C=chromatic;
// Five notes for Lykos: up a fourth, back past the start, and home.
export const lykos=[[D.a,.72],[D.d,.36],[D.b,.36],[D.g,.72],[D.a,1.7]];
// The sea: one long breath down through the narrow steps.
export const sea=[[C.e*2,1.7],[C.b,1.1],[C.C,1.0],[C.c,.55],[C.b,2.6]];

export function music(voice){
  const one=(id,text,spec)=>voice(id,text,'Music',{sr:32000,...spec});
  strings.forEach((f,i)=>one('string-'+(i+1),'Lyre, string '+(i+1),{n:2,make:(r,sr)=>pluck(sr,r,f,{hard:r.in(.45,.7),len:1.7})}));
  one('drum-low','Frame drum, middle of the skin',{n:3,make:(r,sr)=>drum(sr,r)});
  one('drum-rim','Frame drum, by the hoop',{n:3,make:(r,sr)=>drum(sr,r,'rim')});
  const at=notes=>{let t=.05;return notes.map(([f,l])=>{const a=t;t+=l;return [a,f]})};
  one('theme-lykos','Lykos, five notes on the lyre',{make:(r,sr)=>play(sr,r,5.6,[...at(lykos).map(([t,f],i)=>[t,f,[.8,1,.8,.75,.95][i]]),[.05,D.e,.35],[2.21,D.e,.4]])});
  one('theme-lykos-pipe','Lykos, on the double pipe',{make:(r,sr)=>aulos(sr,r,lykos.map(([f,l],i)=>[f*2,l*1.12,[.8,1,.9,.8,.85][i]]),D.e*2)});
  one('theme-sea','The sea, low pipes',{make:(r,sr)=>aulos(sr,r,sea.map(([f,l])=>[f,l,.9]),[[C.a/1,1.7,.5],[C.e,5.25,.8]])});
  one('theme-sea-lyre','The sea, lyre alone',{make:(r,sr)=>play(sr,r,8.4,[...at(sea).map(([t,f],i)=>[t,f,[.9,.7,.7,.6,.85][i]]),[.05,C.e,.5],[3.85,C.a,.35],[4.4,C.e,.45]])});
  one('promise','A promise kept: lyre and drum',{make(r,sr){const o=play(sr,r,9,[...at(lykos).map(([t,f])=>[t,f,.8]),...at(lykos.slice(0,4)).map(([t,f])=>[t+4.1,f/ (4/3),.6]),[6.3,D.e,.9]]);for(const t of [0,4.05,6.26])add(o,drum(sr,r),(t+.04)*sr,.4);return o}});
  one('card','A card between acts: drum and one string',{make(r,sr){const o=play(sr,r,5,[[1.25,D.e,.8],[1.27,D.b,.35],[2.9,D.f,.3],[3.3,D.e,.5]]);add(o,drum(sr,r),.04*sr,.75);add(o,drum(sr,r),1.24*sr,.45);return o}});
  // Rare phrases while walking. Eight to twelve seconds, then silence for many minutes.
  one('wander','A phrase from somewhere (rare)',{n:6,make(r,sr,i){const s=i%2?[C.e,C.f,C.k,C.a,C.b,C.c,C.C,C.E]:[D.e,D.f,D.g,D.a,D.b,D.c,D.d,D.E],score=[];let t=.05,k=r.int(3,6);const n=r.int(7,10);
    for(let j=0;j<n;j++){score.push([t,s[k],r.in(.45,.9)]);if(r()<.25)score.push([t+.01,s[Math.max(0,k-4)],.3]);t+=r.of([.38,.38,.76,.76,1.14]);k=clamp(k+r.of([-1,-1,-2,1,1,2,-3]),0,7)}score.push([t,s[3],.8],[t+1.15,s[0],.6]);return play(sr,r,t+3.2,score)}});
  // Night falls on the town: low strings, and more rest than notes.
  one('night','Night: the low strings',{n:2,make:(r,sr,i)=>play(sr,r,13.4,(i?[[.05,C.a,.8],[1.15,C.k,.55],[1.75,C.f,.5],[2.7,C.e,.85],[2.72,C.b,.2],[6.9,C.e,.5],[7.6,C.f,.5],[8.2,C.k,.45],[9.3,C.f,.5],[10.5,C.e,.9]]:[[.05,D.b,.75],[.95,D.a,.55],[1.55,D.g,.5],[2.4,D.a,.8],[6.3,D.g,.55],[7.0,D.f,.5],[7.9,D.g,.4],[8.7,D.f,.45],[9.9,D.e,.9],[9.92,D.b,.22]]))});
  // A roof of his own: Lykos’ five notes go up instead of home, with the drum of a feast.
  one('house','A roof of his own: lyre and frame drum',{make(r,sr){const b=.29,n=[[0,D.e,.8],[2,D.a,.8],[3,D.b,.7],[4,D.d,.95],[6,D.b,.7],[7,D.a,.65],[8,D.b,.8],[10,D.d,.75],[11,D.E,1],[11.05,D.e,.5],[16,D.a,.7],[18,D.d,.7],[19,D.b,.65],[20,D.E,.95],[20.04,D.a,.45]],o=play(sr,r,9.2,n.map(([k,f,g])=>[.05+k*b,f,g]));
    for(const [k,g,kind] of [[0,.5],[3,.24,'rim'],[4,.42],[7,.24,'rim'],[8,.45],[10,.2,'rim'],[11,.5],[16,.4],[19,.22,'rim'],[20,.5]])add(o,drum(sr,r,kind),(.05+k*b+r.in(-.008,.012))*sr,g);return o}});
  // For the ones who were not found: a low pipe alone, down through the narrow steps.
  one('sorrow','Sorrow: the low pipes',{n:2,make:(r,sr,i)=>aulos(sr,r,i?[[C.b,1.3,.75],[C.a,.8,.7],[C.k,1.1,.7],[C.f,1.9,.8],[C.e,2.6,.8],[C.e,1.3,0],[C.a,1.4,.75],[C.k,.7,.65],[C.f,.7,.7],[C.e,3.2,.8]]:[[C.a,1.9,.8],[C.k,.8,.7],[C.f,1.6,.8],[C.e,2.5,.85],[C.e,1.5,0],[C.c,.9,.7],[C.b,1.2,.8],[C.a,.8,.7],[C.k,.8,.65],[C.f,1.5,.7],[C.e,3,.8]],i?[[C.e,7.7,.5],[C.e,1.3,0],[C.e,6,.5]]:[[C.e,6.8,.5],[C.e,1.5,0],[C.e,8.2,.5]])});
  // What the city plays: a piper trying a dance for the chorus, a man tuning.
  one('piper','A double pipe, rehearsing',{n:3,make(r,sr,i){const s=[D.e,D.f,D.g,D.a,D.b,D.c,D.d,D.E].map(f=>f*2),b=.235,cell=r.of([[2,1,1,2],[1,1,2,1,1],[2,1,2,1]]),notes=[];let k=r.int(2,5);
    for(let j=0;j<r.int(4,5);j++)for(const l of cell){notes.push([s[k],b*l,l>1?1:.85]);k=clamp(k+r.of([-1,1,-1,1,2,-2]),0,7)}notes.push([s[r.of([0,3])],b*5,.9]);return aulos(sr,r,notes,s[0]/ (i%2?1:2)*(i%2?1:1))}});
  one('tuning','Someone tunes a lyre',{n:3,make(r,sr){const score=[];let t=.05;const a=r.int(0,4);for(let j=0;j<r.int(5,8);j++){const k=j%2?a:Math.min(6,a+r.int(1,3)),off=j<4?r.in(-.012,.012):0;score.push([t,strings[k]*(1+off),r.in(.5,.9)]);t+=r.of([.42,.55,.9])}return play(sr,r,t+1.5,score)}});
  // The trieraules piped the stroke on a trireme (attested in the naval lists
  // and in Attic writers; the tune is not). Long pull, short return.
  one('stroke','The piper who keeps the stroke',{n:2,make(r,sr,i){const s=[D.a,D.b,D.d,D.E].map(f=>f*2),notes=[];for(let j=0;j<3;j++)notes.push([s[i?1:0],.24],[s[2],.24],[s[i?2:3],.72,1],[s[i?0:1],.62,.6],[s[0],.38,0]);return aulos(sr,r,notes,s[0]/2)}});
  // Single notes, to be asked for at any pitch: thing(id,{hz,long}).
  one('pipe-note','One note on the double pipe',{n:4,note:392,make:(r,sr)=>aulos(sr,r,[[392,1.5,.95]],196)});
  one('warp-note','A thread of the warp, plucked',{n:4,note:247,make:(r,sr)=>pluck(sr,r,247,{hard:r.in(.3,.5),len:1.1,where:.3})});
  one('salpinx','A trumpet blast, one note',{n:2,note:330,make:(r,sr)=>brass(sr,r,[[330,r.in(1.5,1.9),1]],{bright:1.1})});
  one('horn-call','A horn on the wall, two notes',{n:3,make:(r,sr)=>brass(sr,r,[[174,r.in(.8,.95),.8],[233,r.in(1.9,2.4),1]],{bright:.62,slur:.07})});
}
