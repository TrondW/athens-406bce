// People: talk, laughter, calls, crowds, song. No words of any language; the
// throat and the sounds it draws on are in speech.js. Each grown man of the
// bank is one person with a pitch and a throat of his own and says several
// things, so that somebody near by keeps his voice (see `own` in voices.js).
import {buf,add,wrap,gain,shape,lp,hp,bp,white,pink,seam,speed,drift,fade,lerp,clamp,dice} from './dsp.js';
import {speaker,speak,laughing,chant} from './speech.js';
import {sing} from './throat.js';
import {diatonic as D} from './music-voices.js';

export const PERSONS={man:6,woman:4,child:3};                 // who; take i is spoken by person i % PERSONS
const cache=new Map();
/** Phrase i of a man, woman or child. Kept for the crowds that are built of them. */
function phrase(sr,kind,i){
  const k=kind+i+'@'+sr;if(cache.has(k))return cache.get(k);
  const who=speaker(dice('person/'+kind+i%PERSONS[kind]),kind),r=dice('phrase/'+k),x=speak(sr,r,who,{words:kind==='child'?r.int(2,4):r.int(3,6),effort:kind==='child'?r.in(.55,.85):r.in(.38,.68)});
  cache.set(k,x);return x;
}
export const forgetPhrases=()=>cache.clear();
const COUNT={man:18,woman:10,child:6};                        // the crowds know more phrases than the bank plays singly
function crowd(sr,r,len,{men,women,kids,loud=1,laughs=2,calls=0}){
  const o=buf(sr,len),spots=[...Array(men).fill('man'),...Array(women).fill('woman'),...Array(kids).fill('child')];
  for(const s of spots){
    let t=r()*len;const far=r(),end=t+len*r.in(.55,.9),cut=lerp(7600,1700,far),g=lerp(.62,.13,far)*loud,own=r.in(.9,1.13);
    while(t<end){const y=lp(speed(phrase(sr,s,r.int(0,COUNT[s]-1)),own*r.in(.98,1.02)),sr,cut);wrap(o,y,t*sr,g*r.in(.7,1.1));t+=y.length/sr+r()**2*3.5+.15}
  }
  for(let i=0;i<laughs;i++){const w=r()<.35;wrap(o,lp(laughing(sr,r,speaker(r,w?'woman':'man'),{count:r.int(4,8),effort:r.in(.4,.8)}),sr,r.in(2600,5200)),r()*len*sr,r.in(.12,.3))}
  for(let i=0;i<calls;i++)wrap(o,lp(cry(sr,r,r()<.3?'woman':'man'),sr,r.in(1900,3600)),r()*len*sr,r.in(.08,.18));
  return o;
}
/** One mix laid over itself at other speeds and moments: hundreds from thirty. */
function swarm(sr,r,o,times,g=.8){const n=o.length,src=o.slice();for(let i=0;i<times;i++){const y=speed(src,r.in(.86,1.16));fade(y,sr,.4,.4);wrap(o,lp(y,sr,r.in(1500,3600)),r()*n,g*r.in(.5,1))}return o}
// A seller sings his goods out: high, bright, always the same few notes.
function cry(sr,r,kind,person=speaker(r,kind)){
  const f=kind==='woman'?r.in(285,345):kind==='child'?r.in(380,450):r.in(196,246),up=r.of([4/3,1.5,32/27]),v=()=>r.of(['a','o','e','A','ai']),c=()=>r.of(['p','t','k','d','m','n','b']);
  const shapes=[[[1,.2],[up,.52],[up,.17],[1,.72]],[[up,.62],[up*9/8,.18],[up,.2],[1,.8]],[[1,.16],[1,.16],[up,.95],[9/8,.42]],[[up,.24],[up,.24],[1,.24],[up,.9]],[[1,.3],[up,1.05]]];
  return chant(sr,r,person,r.of(shapes).map(([k,l],i)=>[f*k,l*r.in(.88,1.12),v(),1,i||r()<.6?c():'']),{effort:r.in(.82,1),wave:.010,slide:.06});
}
/** A longer line sung by several people, never quite together. */
export function choir(sr,r,line,who,{effort=.45,far=[2600,5600]}={}){
  const len=line.reduce((s,n)=>s+n[1],0)+.8,o=buf(sr,len);
  for(const [kind,oct] of who){const d=1+r.g()*.005,x=chant(sr,r,speaker(r,kind),line.map(([f,l,v,a,c])=>[f*d*oct,l,v,a??1,c??'']),{effort,wave:r.in(.004,.012),waveRate:r.in(4.6,5.8),slide:r.in(.05,.1),late:Math.abs(r.g())*.035});add(o,lp(x,sr,r.in(...far)),0,r.in(.5,1))}
  return fade(o,sr,.01,.3);
}

export function people(voice){
  const one=(id,text,spec)=>voice(id,text,'People',{sr:24000,...spec});
  one('talk-man','A man talking (no words)',{n:24,persons:6,make:(r,sr,i)=>phrase(sr,'man',i).slice()});
  one('talk-woman','A woman talking (no words)',{n:20,persons:4,make:(r,sr,i)=>phrase(sr,'woman',i).slice()});
  one('talk-child','A child talking (no words)',{n:12,persons:3,make:(r,sr,i)=>phrase(sr,'child',i).slice()});
  one('laugh-man','A man laughs',{n:4,make:(r,sr,i)=>laughing(sr,r,speaker(dice('person/man'+i),'man'),{count:r.int(3,8),effort:r.in(.4,.8)})});
  one('laugh-woman','A woman laughs',{n:4,make:(r,sr,i)=>laughing(sr,r,speaker(dice('person/woman'+i),'woman'),{count:r.int(4,9),effort:r.in(.4,.8)})});
  one('laugh-crowd','A bench full of men laughs',{n:3,make(r,sr){const o=buf(sr,3.6);for(let i=0;i<20;i++)add(o,lp(laughing(sr,r,speaker(r,'man'),{count:r.int(4,10),effort:r.in(.5,.95)}),sr,r.in(2200,6500)),(r()**1.6*.9)*sr,r.in(.2,1));return fade(o,sr,.01,.5)}});
  one('children','Children at play',{n:5,make(r,sr){const o=buf(sr,4.6);for(let i=0;i<5;i++){const p=speaker(r,'child'),u=r();
    add(o,u<.35?laughing(sr,r,p,{count:r.int(4,9),effort:.9}):u<.75?speak(sr,r,p,{words:r.int(1,3),effort:1,rate:1.1}):chant(sr,r,p,[[p.f0*r.in(1.2,1.5),r.in(.15,.3),r.of(['a','e']),1,'k'],[p.f0*r.in(1.4,1.9),r.in(.3,.7),r.of(['a','i','e']),1]],{effort:1}),(i?r.in(0,3):0)*sr,r.in(.35,1))}return fade(o,sr,.005,.3)}});
  // Sellers called their goods in the streets (Aristophanes, Acharnians 33-36).
  one('hawker','A seller’s call (no words)',{n:7,persons:7,make(r,sr,i){const kind=i%3===2?'woman':'man';return cry(sr,r,kind,speaker(dice('person/seller'+i),kind))}});
  one('caller','Somebody calls a name, far off (no words)',{n:3,make(r,sr,i){const p=speaker(dice('person/caller'),'man'),f=r.in(208,222);return chant(sr,r,p,[[f,.58,'y',.9,'l'],[f*1.08,r.in(1.05,1.4),'o',1,'k'],[f*.84,.25,'o',.5]],{effort:.95,wave:.006,slide:.1})}});
  one('sung-note','A boy sings one note',{n:4,note:196,make:(r,sr,i)=>chant(sr,r,speaker(dice('person/boy'),'child'),[[196,1.3,['a','o','e','a'][i],1,['l','n','m','t'][i]]],{effort:.55,wave:.006})});
  one('wail','Voices far off, crying (no words)',{n:6,make(r,sr,i){const w=i%3<2,p=speaker(r,w?'woman':'man'),f=p.f0*r.in(1.5,1.95),l=r.in(1.4,2.6);return chant(sr,r,p,[[f*.9,l*.25,'a',.8],[f*1.1,l*.35,'a',1],[f*.8,l*.4,'o',.7]],{effort:.8,wave:.018,waveRate:r.in(4.4,6),slide:.25})}});
  one('murmur','A few groups talking',{loop:true,n:2,make:(r,sr)=>crowd(sr,r,12,{men:8,women:4,kids:1,laughs:1})});
  one('market','The market crowd',{loop:true,n:2,make:(r,sr)=>crowd(sr,r,14,{men:26,women:11,kids:5,laughs:4,calls:5})});
  one('assembly','Thousands on the hill',{loop:true,make:(r,sr)=>swarm(sr,r,crowd(sr,r,13,{men:32,women:0,kids:0,laughs:1}),9)});
  one('benches','Men murmuring on their benches',{loop:true,make:(r,sr)=>swarm(sr,r,crowd(sr,r,12,{men:22,women:0,kids:0,laughs:1,loud:.8}),3,.6)});
  one('roar','The crowd roars',{n:2,make(r,sr){const len=6,o=buf(sr,len);for(let i=0;i<44;i++){const p=speaker(r,'man'),f=p.f0*r.in(1.5,2.1),l=r.in(1.1,3.2);add(o,lp(chant(sr,r,p,[[f*.9,.2,'a',.7],[f*1.08,l*.5,r.of(['a','o','A']),1],[f*.9,l*.5,r.of(['a','o','u']),.7]],{effort:1,wave:.006}),sr,r.in(1800,6200)),r()**1.5*1.4*sr,r.in(.2,.8))}return fade(o,sr,.04,.8)}});
  one('baby','A baby cries',{n:3,make(r,sr){const track=[{t:0,f:380,v:'a',amp:0}],k=r.int(3,4);let t=.05;const v=[[1050,1900,3400,4600],[1150,2300,3600,4700]];
    for(let i=0;i<k;i++){const l=r.in(.65,1.1),f=r.in(410,470);track.push({t,f:f*.85,v:v[0],amp:0,breath:.3},{t:t+.1,f:f*1.12,v:v[1],amp:.9},{t:t+l*.45,f:f*1.2,v:v[1],amp:1},{t:t+l*.85,f:f*.95,v:v[0],amp:.6},{t:t+l,f:f*.8,v:v[0],amp:0,breath:.4},{t:t+l+.12,f:f*1.3,v:v[0],amp:.1,breath:1.2},{t:t+l+.26,f:f,v:v[0],amp:0,breath:.6});t+=l+r.in(.3,.45)}
    return sing(sr,r,t+.1,track,{tense:.85,rough:.018,vibrato:.02,vrate:7,noise:.1,q:.8})}});
  // A women’s song at the loom or the quern: grinding songs are attested
  // (Plutarch, Dinner of the Seven Sages 14). The tune is ours.
  one('work-song','A woman hums at work',{n:4,make(r,sr,i){const p=speaker(dice('person/singer'+i%2),'woman'),T=[D.a,D.b,D.c,D.d,D.E],k=[];let j=r.int(1,3);for(let n=0;n<r.int(6,9);n++){k.push([T[j],r.of([.36,.36,.72]),r.of(['u','o','y']),r.in(.7,1),r.of(['','m','n','l'])]);j=clamp(j+r.of([-1,-1,1,1,-2,2]),0,4)}k.push([T[0],1.3,'u',.8,'m']);return chant(sr,r,{...p,breath:p.breath*1.4},k,{effort:.36,wave:.009,slide:.08})}});
  // A men's chorus learning a line: all in one voice, never quite together.
  one('chorus','A chorus practising (no words)',{n:3,make(r,sr,i){const s=[D.e,D.f,D.g,D.a,D.b,D.c,D.d],b=.31,line=[];let k=r.int(1,3);
    for(const l of r.of([[2,1,2,1,1,1,2,2],[1,1,2,1,1,2,1,2],[2,2,1,1,2,1,1,2]])){line.push([s[k],b*l,r.of(['a','o','e','A','u','i']),1,r.of(['t','d','k','p','l','m','n',''])]);k=clamp(k+r.of([1,1,-1,-1,2,-2]),0,6)}line.push([s[i%2?3:0],b*5,'a',.9]);
    return choir(sr,r,line,Array.from({length:13},(_,j)=>['man',j===11?.5:1]),{effort:.6})}});
  // Singing behind other people's walls: men and children in one slow line, an octave apart.
  one('singing','A household sings (no words)',{n:2,make(r,sr,i){const s=[D.g/D.a,1,D.b/D.a,D.c/D.a,D.d/D.a].map(k=>147*k),b=.62,line=(i?[[1,2],[2,1],[3,1],[2,2],[1,1],[0,1],[1,3]]:[[1,2],[2,1],[3,1],[4,2],[3,1],[2,1],[1,2],[0,1],[1,3]]).map(([k,l],j)=>[s[k],l*b,r.of(['a','o','e','A','i']),j%3?.85:1,r.of(['t','d','l','k','m','p'])]);
    return choir(sr,r,line,[['man',1],['man',1],['man',1],['woman',2],['child',2],['child',2]],{effort:.42})}});
}
