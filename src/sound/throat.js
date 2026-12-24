// Voices of people and beasts. A pulse of air from the folds, breath noise,
// and moving resonances of the throat. Nobody says a word of any language:
// syllables are drawn by chance from a plain set of vowels and stops.
import {TAU,dice,lerp,clamp,filter,add,gain,fade,hp,lp,white,shape,buf} from './dsp.js';

// First four resonances of an adult man's throat, in hertz.
const V={a:[730,1150,2440,3400],e:[520,1780,2480,3500],i:[310,2150,2900,3600],o:[540,900,2400,3300],y:[320,1750,2300,3300],ou:[350,780,2250,3200],eu:[430,1300,2300,3300]};
const names=Object.keys(V);
/**
 * track: [{t,f,v,amp,breath}] in seconds; f pitch in hertz, v a vowel or
 * resonance list. `size` scales the throat: man 1, woman 1.17, child 1.38.
 */
export function sing(sr,r,seconds,track,{size=1,tense=.5,rough=.012,vibrato=0,vrate=5.2,noise=.05,q=1,bursts=[]}={}){
  const n=Math.round(seconds*sr),src=new Float32Array(n),at=track.map(p=>({...p,v:(Array.isArray(p.v)?p.v:V[p.v]??V.a).map(f=>f*size),breath:p.breath??noise}));
  let k=0,ph=r(),jit=0,shim=1,prev=0;const F=[0,1,2,3].map(()=>new Float32Array(Math.ceil(n/32)+1)),mix=r()*9;
  for(let i=0;i<n;i++){
    const t=i/sr;while(k<at.length-2&&t>at[k+1].t)k++;
    const a=at[k],b=at[Math.min(k+1,at.length-1)],u=clamp((t-a.t)/((b.t-a.t)||1),0,1),s=u*u*(3-2*u),amp=lerp(a.amp,b.amp,s);
    if(!(i&31))for(let m=0;m<4;m++)F[m][i>>5]=lerp(a.v[m],b.v[m],s);
    const f=lerp(a.f,b.f,s)*(1+vibrato*Math.sin(TAU*vrate*t+mix)+jit);
    ph+=f/sr;if(ph>=1){ph-=1;jit=r.g()*rough;shim=1+r.g()*rough*4}
    // Air flow opens slowly, shuts fast; its slope is what we hear.
    const shut=.66-.18*tense,top=shut*.72,flow=ph<top?.5-.5*Math.cos(Math.PI*ph/top):ph<shut?Math.cos(Math.PI/2*(ph-top)/(shut-top)):0;
    const d=flow-prev;prev=flow;
    src[i]=amp*(shim*d*sr/f*.055+(r()*2-1)*lerp(a.breath,b.breath,s)*(ph<shut?1:.35));
  }
  let y=new Float32Array(n);
  const G=[1,.63,.36,.2],Q=[7,10,13,14];
  for(let m=0;m<4;m++)add(y,filter(src,sr,'bp',i=>F[m][i>>5]??F[m][0],Q[m]*q),0,G[m]*(m%2?-1:1)*(tense*.5+.75));
  // Above the four moving resonances: a fifth that stays, and the breath of the consonants.
  if(sr>=16000){add(y,filter(src,sr,'bp',Math.min(sr*.42,4500*size),6),0,.1*(.6+tense));add(y,filter(src,sr,'hp',Math.min(sr*.4,5200*Math.sqrt(size))),0,.035)}
  for(const b of bursts){const w=white(r,Math.round(b.len*sr));shape(w,sr,[[0,0],[b.len*.25,1],[b.len,0]]);add(y,filter(w,sr,'bp',b.f*size,b.q??1.6),b.t*sr,b.g)}
  return fade(hp(y,sr,70),sr,.006,.02);
}
/** One spoken phrase of invented syllables. */
export function talk(sr,r,{f0=120,size=1,syllables=8,rate=5.6,effort=.5,fall=.8,range=.16,question=false}={}){
  const track=[],bursts=[];let t=.03;const high=new Set([r.int(1,2),r.int(3,5),r.int(6,9)]);
  track.push({t:0,f:f0,v:'e',amp:0});let v=r.of(names);
  for(let i=0;i<syllables;i++){
    const u=i/Math.max(1,syllables-1),last=i===syllables-1,long=r()<.28||last,len=(long?1.55:r.in(.75,1.05))/rate*(last?1.25:1);
    // Greek accent was a rise of the voice, up to about a fifth on one syllable
    // (Dionysios of Halikarnassos, On Composition 11). A lively, sung line.
    const base=f0*lerp(1.08,fall,u)*(question&&last?1.35:1),f=base*(1+(high.has(i)?range*r.in(1.2,2.3):r.g()*range*.3));
    const stop=r(),gap=stop<.36?r.in(.035,.06):stop<.6?.012:0,next=r()<.8?r.of(names):v,amp=(high.has(i)?1:.72)*r.in(.8,1.1)*(last?.7:1);
    if(stop<.36)bursts.push({t:t+gap*.7,len:r.in(.012,.028),f:r.of([700,1700,3600]),g:r.in(.12,.3)*effort});       // p k t
    else if(stop>.86)bursts.push({t:t-.02,len:r.in(.07,.11),f:r.of([4300,5200]),g:.17*effort,q:1.1});               // s
    const nasal=stop>=.6&&stop<.75;
    track.push({t:t+gap*.35,f:base,v:nasal?[260,1100,2200,3000]:v,amp:gap>.02?0:.32*amp});
    if(gap>.02)track.push({t:t+gap,f:base,v:next,amp:.05*amp});
    track.push({t:t+gap+.035,f:lerp(base,f,.7),v:next,amp:amp*.92},{t:t+gap+len*.55,f,v:next,amp},{t:t+gap+len*.9,f:lerp(f,base,.6),v:next,amp:amp*(last?.35:.62)});
    t+=gap+len;v=next;
    if(!last&&r()<.1){track.push({t:t+.03,f:base*.96,v,amp:0},{t:t+r.in(.1,.22),f:base,v,amp:0});t+=.2}
  }
  track.push({t:t+.07,f:f0*fall*.92,v,amp:0,breath:.1});
  for(let i=1;i<track.length;i++)if(track[i].t<=track[i-1].t)track[i].t=track[i-1].t+.004;
  return sing(sr,r,t+.12,track,{size,tense:effort,rough:.014,noise:.045,bursts});
}
export function laugh(sr,r,{f0=170,size=1,count=6}={}){
  const track=[{t:0,f:f0*1.2,v:'a',amp:0,breath:.3}],v=r.of(['a','e','eu']);let t=.05,f=f0*r.in(1.35,1.7);
  for(let i=0;i<count;i++){const d=r.in(.155,.2)*(1+i*.035),a=Math.sin(Math.PI*(i+1.2)/(count+1.6))*r.in(.8,1.1);
    track.push({t,f,v,amp:0,breath:.5},{t:t+d*.28,f:f*1.06,v,amp:a,breath:.16},{t:t+d*.55,f:f*.93,v,amp:a*.5,breath:.3},{t:t+d*.8,f:f*.9,v,amp:0,breath:.5});t+=d;f*=r.in(.9,.97)}
  track.push({t:t+.1,f,v,amp:0,breath:.4});return sing(sr,r,t+.15,track,{size,tense:.55,rough:.025,noise:.2});
}
/** notes: [[hertz,seconds,vowel,level]] sung on one breath with small slides. */
export function melody(sr,r,notes,{size=1,vibrato=.008,tense=.6,late=0,noise=.05,glide=.06}={}){
  const track=[{t:0,f:notes[0][0]*.94,v:notes[0][2],amp:0}];let t=.05+late;
  for(const [f,len,v,a=1] of notes){track.push({t,f:track.at(-1).f,v,amp:a*.55},{t:t+Math.min(glide,len*.4),f:f*(1+r.g()*.003),v,amp:a},{t:t+len*.86,f:f*(1+r.g()*.002),v,amp:a*.86});t+=len}
  track.push({t:t+.14,f:track.at(-1).f*.97,v:notes.at(-1)[2],amp:0});
  for(let i=1;i<track.length;i++)if(track[i].t<=track[i-1].t)track[i].t=track[i-1].t+.004;
  return sing(sr,r,t+.2,track,{size,vibrato,vrate:r.in(4.8,5.8),tense,noise});
}
export const vowels=V;
