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
import {melody} from './throat.js';

const e=165;
export const diatonic={e,f:e*28/27,g:e*32/27,a:e*4/3,b:e*1.5,c:e*1.5*28/27,d:e*1.5*32/27,E:e*2};
export const chromatic={e,f:e*28/27,k:e*9/8,a:e*4/3,b:e*1.5,c:e*1.5*28/27,C:e*1.5*9/8,E:e*2};
export const strings=[diatonic.e,diatonic.f,diatonic.g,diatonic.a,diatonic.b,diatonic.d,diatonic.E];

/** A gut string over a tortoise shell: a burst running round a leaky loop. */
export function pluck(sr,r,f,{hard=.6,len=1.9,where=.21}={}){
  const o=buf(sr,len),n=o.length,P=sr/f,N=Math.floor(P-.5),frac=P-.5-N,line=new Float32Array(N+2);
  // The finger or plektron rounds the corner of the plucked shape.
  const w=lp(white(r,N+2),sr,lerp(900,5200,hard),.6),q=Math.max(1,Math.round(N*where));
  for(let i=0;i<N+2;i++)line[i]=(w[i]-(i>=q?w[i-q]:0))+.9*((i/N<where?i/N/where:(1-i/N)/(1-where))-.5);
  let at=0,z=0,ap=0,px=0;const t60=clamp(230/f,.5,1.45),loss=Math.pow(10,-3*P/sr/t60),dark=.42;
  for(let i=0;i<n;i++){
    const v=line[at],next=line[(at+1)%(N+1)],s=v+(next-v)*0;z=z*dark+(1-dark)*s;                  // gut swallows the high notes
    const g=(1-frac)/(1+frac),y=g*z+px-g*ap;px=z;ap=y;line[at]=y*loss;o[i]=v;at=(at+1)%(N+1);
  }
  const body=add(add(bp(o,sr,215,2.2),bp(o,sr,430,2.6),0,.8),bp(o,sr,980,1.6),0,.6),y=add(gain(hp(o,sr,120),.5),body,0,.9);
  add(y,hit(bp(white(r,sr*.02|0),sr,2600,.8),sr,.0006,.008),0,.10*hard);ring(y,sr,[[190,.12,.07],[330,.08,.05]],0,hard);
  return fade(y,sr,.0004,.2);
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
  one('wander','A phrase from somewhere (rare)',{n:4,make(r,sr,i){const s=i%2?[C.e,C.f,C.k,C.a,C.b,C.c,C.C,C.E]:[D.e,D.f,D.g,D.a,D.b,D.c,D.d,D.E],score=[];let t=.05,k=r.int(3,6);const n=r.int(7,10);
    for(let j=0;j<n;j++){score.push([t,s[k],r.in(.45,.9)]);if(r()<.25)score.push([t+.01,s[Math.max(0,k-4)],.3]);t+=r.of([.38,.38,.76,.76,1.14]);k=clamp(k+r.of([-1,-1,-2,1,1,2,-3]),0,7)}score.push([t,s[3],.8],[t+1.15,s[0],.6]);return play(sr,r,t+3.2,score)}});
  // What the city plays: a piper trying a dance for the chorus, a man tuning.
  one('piper','A double pipe, rehearsing',{n:3,make(r,sr,i){const s=[D.e,D.f,D.g,D.a,D.b,D.c,D.d,D.E].map(f=>f*2),b=.235,cell=r.of([[2,1,1,2],[1,1,2,1,1],[2,1,2,1]]),notes=[];let k=r.int(2,5);
    for(let j=0;j<r.int(4,5);j++)for(const l of cell){notes.push([s[k],b*l,l>1?1:.85]);k=clamp(k+r.of([-1,1,-1,1,2,-2]),0,7)}notes.push([s[r.of([0,3])],b*5,.9]);return aulos(sr,r,notes,s[0]/ (i%2?1:2)*(i%2?1:1))}});
  one('tuning','Someone tunes a lyre',{n:3,make(r,sr){const score=[];let t=.05;const a=r.int(0,4);for(let j=0;j<r.int(5,8);j++){const k=j%2?a:Math.min(6,a+r.int(1,3)),off=j<4?r.in(-.012,.012):0;score.push([t,strings[k]*(1+off),r.in(.5,.9)]);t+=r.of([.42,.55,.9])}return play(sr,r,t+1.5,score)}});
  // The trieraules piped the stroke on a trireme (attested in the naval lists
  // and in Attic writers; the tune is not). Long pull, short return.
  one('stroke','The piper who keeps the stroke',{n:2,make(r,sr,i){const s=[D.a,D.b,D.d,D.E].map(f=>f*2),notes=[];for(let j=0;j<3;j++)notes.push([s[i?1:0],.24],[s[2],.24],[s[i?2:3],.72,1],[s[i?0:1],.62,.6],[s[0],.38,0]);return aulos(sr,r,notes,s[0]/2)}});
  // A men's chorus learning a line: all in one voice, never quite together.
  one('chorus','A chorus practising (no words)',{n:3,sr:24000,make(r,sr,i){const s=[D.e,D.f,D.g,D.a,D.b,D.c,D.d],b=.31,line=[];let k=r.int(1,3);const vs=['a','o','e','a','ou','i'];
    for(const l of r.of([[2,1,2,1,1,1,2,2],[1,1,2,1,1,2,1,2],[2,2,1,1,2,1,1,2]])){line.push([s[k],b*l,r.of(vs),1]);k=clamp(k+r.of([1,1,-1,-1,2,-2]),0,6)}line.push([s[i%2?3:0],b*5,'a',.9]);
    const len=line.reduce((x,n)=>x+n[1],0)+1,o=buf(sr,len);for(let j=0;j<12;j++){const d=1+r.g()*.0055,y=melody(sr,r,line.map(([f,l,v,a])=>[f*d*(j===11?.5:1),l,v,a]),{size:r.in(.94,1.06),late:Math.abs(r.g())*.035,vibrato:r.in(.003,.011),tense:r.in(.5,.85),glide:r.in(.05,.1)});add(o,lp(y,sr,r.in(2600,5500)),0,r.in(.5,1))}return o}});
  return {};
}
