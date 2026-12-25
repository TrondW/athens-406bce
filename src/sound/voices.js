// Every sound in the city by name, and how it is made. There are no
// recordings. Each recipe is worked out once, away from the picture, into a
// few seconds of sound (src/sound/bank.js). To use a recording instead, put
// one line into src/sound/recordings.js; nothing else changes.
//
//   text   what a visitor would call it          kind  heading on the listening page
//   n      how many different takes              loop  plays round without a seam
//   make   (r, sr, i) → one take. r: dice, sr: samples a second, i: take number
//   persons  how many people speak: take i belongs to person i % persons
//
// All sounds are conjectural. Where a detail follows evidence it says so.
import {TAU,buf,white,pink,filter,lp,hp,bp,add,wrap,gain,shape,hit,ring,grains,bubble,drift,seam,speed,soft,fade,lerp,clamp,dice} from './dsp.js';
import {sing} from './throat.js';
import {people,forgetPhrases} from './people.js';
import {music} from './music-voices.js';
import {things} from './things.js';

const V={};
const voice=(id,text,kind,spec)=>{V[id]={id,text,kind,n:1,sr:32000,...spec}};
export const voices=V;

// ------------------------------------------------------------------ footsteps
// A step is heel, roll and toe. Walking keeps them apart by a tenth of a
// second; running brings them together and strikes harder.
const surfaces={
  stone(o,sr,r,{run,bare}){
    const gap=run?r.in(.028,.045):r.in(.085,.125),heel=(at,g,k)=>{
      ring(o,sr,[[r.in(118,160),.13,.035],[r.in(230,310),.26,.03]],at,g);
      if(bare)add(o,hit(lp(white(r,sr*.05|0),sr,r.in(1200,2100)),sr,.0012,.03),at*sr,g*1.5);
      else{ // a leather sole on limestone: short, dry, a little woody
        add(o,hit(bp(white(r,sr*.05|0),sr,r.in(1100,2000)*k,.8),sr,.0006,.026),at*sr,g*1.45);
        ring(o,sr,[[r.in(560,760)*k,.3,.016],[r.in(1350,1900)*k,.22,.011],[r.in(2600,3500),.12,.007]],at,g);
      }};
    heel(.008,1,1);heel(.008+gap,run?.7:.45,1.22);
    grains(o,sr,r,{from:.01,to:.02+gap*1.6,count:bare?14:r.int(40,90),f:[2000,8200],t:[.0008,.0028],g:bare?.05:r.in(.14,.30),env:u=>(.35+Math.sin(Math.PI*u)*.65)*(1-u**4)});
    if(!bare&&r()<.5)add(o,shape(bp(white(r,sr*.07|0),sr,r.in(2600,3800),.9),sr,[[0,0],[.03,1],[.07,0]]),(.03+gap)*sr,.10);  // the sole drags
  },
  gravel(o,sr,r,{run}){
    const gap=run?.05:r.in(.1,.14),len=run?.2:.3;
    add(o,hit(lp(white(r,sr*.08|0),sr,240),sr,.004,.07),.008*sr,1.5);
    grains(o,sr,r,{from:.004,to:len,count:run?430:360,f:[900,7200],t:[.0012,.0055],g:.55,skew:3.2,env:u=>{const t=u*len;return Math.exp(-(((t-.022)/.022)**2))+.8*Math.exp(-(((t-gap-.03)/.036)**2))+.12*(1-u)}});
  },
  dirt(o,sr,r,{run,bare}){
    const gap=run?.04:r.in(.09,.13),k=bare?.8:1;
    for(const [at,g] of [[.006,1],[.006+gap,run?.6:.42]]){
      add(o,hit(lp(white(r,sr*.09|0),sr,r.in(260,380),.9),sr,.004,.06),at*sr,1.25*g);
      ring(o,sr,[[r.in(84,112),.38,.05],[r.in(170,240),.5,.035]],at,g*.7);
      add(o,hit(bp(white(r,sr*.07|0),sr,r.in(900,1400)*k,.8),sr,.004,.035),at*sr,(bare?.75:1.05)*g);
      if(!bare)add(o,shape(bp(white(r,sr*.08|0),sr,r.in(2100,3300),.7),sr,[[0,0],[.02,1],[.08,0]]),at*sr,.34*g);   // grit under the sole
    }
    grains(o,sr,r,{from:.01,to:.09+gap,count:bare?60:150,f:[1400,5600],t:[.001,.0035],g:bare?.28:.5,skew:3,env:u=>Math.sin(Math.PI*u)});
  },
  grass(o,sr,r,{run}){
    const len=run?.19:.3;add(o,hit(lp(white(r,sr*.09|0),sr,210),sr,.006,.07),.02*sr,1.8);
    const w=add(gain(hp(white(r,o.length),sr,2600,.8),.5),bp(white(r,o.length),sr,4600,.9),0,.5),d=drift(r,o.length,sr*.006,false);
    for(let i=0;i<o.length;i++){const t=i/sr;o[i]+=w[i]*.23*(Math.exp(-(((t-.05)/.04)**2))+.55*Math.exp(-(((t-len*.62)/.05)**2)))*(.55+.6*Math.abs(d[i]))}
    grains(o,sr,r,{from:.01,to:len,count:60,f:[2500,8000],t:[.0006,.002],g:.16,skew:3});
  },
  stubble(o,sr,r,{run}){       // cut straw: dry snaps
    const len=run?.18:.28;add(o,hit(lp(white(r,sr*.09|0),sr,260),sr,.004,.06),.01*sr,1.9);
    grains(o,sr,r,{from:.004,to:len,count:190,f:[1700,8800],t:[.0006,.0028],g:.42,skew:4,env:u=>(.3+Math.sin(Math.PI*Math.sqrt(u)))*(1-u*u)});
    for(let i=0;i<4;i++)ring(o,sr,[[r.in(1500,3600),.5,.006],[r.in(3800,6000),.3,.004]],r.in(.01,len*.8),r.in(.3,.7));
  },
  wood(o,sr,r,{run,bare}){
    const gap=run?.035:r.in(.085,.12),f=r.in(118,142);
    for(const [at,g] of [[.006,1],[.006+gap,run?.7:.45]]){
      ring(o,sr,[[f*r.in(.94,1.06),.5,.085],[f*r.in(1.8,2.05),.6,.07],[f*r.in(2.5,3.3),r.in(.45,.8),.045],[f*r.in(4.2,5),r.in(.35,.6),.03],[f*r.in(6.6,7.7),r.in(.2,.45),.018]],at,g*r.in(.7,1),bare?.0012:.0003);
      add(o,hit(bp(white(r,sr*.04|0),sr,bare?700:1500,.9),sr,.0008,.018),at*sr,(bare?.6:1.1)*g);
    }
    if(r()<.3)add(o,creak(sr,r,.16,r.in(240,330),.5),.05*sr,.12);
  },
  sand(o,sr,r,{run}){
    const len=run?.2:.33,w=add(bp(white(r,o.length),sr,1500,.55),bp(white(r,o.length),sr,2900,.7),0,.2);
    for(let i=0;i<o.length;i++){const t=i/sr;o[i]+=w[i]*.5*(Math.exp(-(((t-.055)/.045)**2))+.5*Math.exp(-(((t-len*.62)/.06)**2)))}
    add(o,hit(lp(white(r,sr*.09|0),sr,170),sr,.01,.08),.02*sr,1.9);
  },
  water(o,sr,r,{run}){
    const w=white(r,o.length),b=filter(w,sr,'bp',i=>900+2600*Math.min(1,i/sr/.14),.8);
    for(let i=0;i<o.length;i++){const t=i/sr;o[i]+=b[i]*.55*Math.exp(-(((t-.05)/(run?.045:.055))**2))+b[i]*.13*Math.exp(-t/.13)}
    for(let i=0;i<(run?34:24);i++)bubble(o,sr,{at:.02+.4*r()**1.8,f:r.in(420,2700),rise:r.in(.05,.5),t:r.in(.02,.07),g:r.in(.03,.2)});
    add(o,hit(lp(white(r,sr*.1|0),sr,320),sr,.008,.09),.012*sr,1.2);
  },
};
const surfaceNames={stone:'paving',gravel:'gravel',dirt:'dry earth',grass:'grass',stubble:'stubble',wood:'planks',sand:'sand',water:'shallow water'};
for(const s of Object.keys(surfaces))for(const how of ['walk','run'])
  voice(`step-${s}-${how}`,`${how==='run'?'Running':'Walking'} on ${surfaceNames[s]}, sandals`,'Hero',{n:8,
    make(r,sr){const o=buf(sr,s==='water'?.55:.42);surfaces[s](o,sr,r,{run:how==='run'});return fade(hp(hp(o,sr,95),sr,60),sr,.0008,.04)}});
for(const s of ['stone','dirt','wood'])voice(`step-${s}-bare`,`Bare feet on ${surfaceNames[s]}`,'Hero',{n:5,
  make(r,sr){const o=buf(sr,.36);surfaces[s](o,sr,r,{run:r()<.4,bare:true});return fade(hp(o,sr,45),sr,.0008,.04)}});
voice('cloth','Tunic and bag as he moves','Hero',{n:6,make(r,sr){
  const n=sr*.34|0,x=add(bp(white(r,n),sr,r.in(1700,2600),.6),bp(white(r,n),sr,5200,.8),0,.35),d=drift(r,n,sr*.012,false);
  for(let i=0;i<n;i++)x[i]*=(.4+Math.abs(d[i]))*Math.exp(-(((i/n-.4)/.22)**2));
  if(r()<.6)add(x,creak(sr,r,.12,r.in(380,560),.35),r.in(.05,.15)*sr,.09);                // the strap
  if(r()<.4)ring(x,sr,[[r.in(2100,3000),.05,.03],[r.in(3900,5000),.03,.02]],r.in(.08,.2)); // the ring against the strigil
  return fade(x,sr)}});
voice('land','Landing from a jump','Hero',{n:4,make(r,sr){
  const o=buf(sr,.6);for(const at of [.008,.008+r.in(.012,.03)]){add(o,hit(lp(white(r,sr*.14|0),sr,210,.9),sr,.004,.12),at*sr,2.2);ring(o,sr,[[r.in(60,78),1,.11],[r.in(120,150),.5,.07]],at,.9)}
  grains(o,sr,r,{from:.01,to:.22,count:120,f:[1300,6000],t:[.001,.003],g:.2,skew:3,env:u=>1-u});
  add(o,V.cloth.make(r,sr),.03*sr,.5);add(o,breathOut(sr,r,.24,.8),.05*sr,.32);return fade(o,sr,.001,.05)}});
voice('jump','Pushing off, breath and cloth','Hero',{n:4,make(r,sr){
  const o=buf(sr,.5);surfaces.dirt(o,sr,r,{run:true});add(o,V.cloth.make(r,sr),.02*sr,.8);add(o,breathOut(sr,r,.18,1),.01*sr,.35);return fade(o,sr,.001,.05)}});
voice('vault','Hand on the wall, over','Hero',{n:3,make(r,sr){
  const o=buf(sr,.7);add(o,hit(bp(white(r,sr*.05|0),sr,950,.8),sr,.0015,.04),.01*sr,1.2);ring(o,sr,[[r.in(150,190),.7,.05]],.01);
  add(o,V.cloth.make(r,sr),.05*sr,.9);add(o,breathOut(sr,r,.26,.9),.09*sr,.5);
  add(o,shape(bp(white(r,sr*.2|0),sr,2300,.8),sr,[[0,0],[.08,1],[.2,0]]),.2*sr,.16);return fade(o,sr,.001,.05)}});
voice('breath','Out of breath','Hero',{n:4,make(r,sr){const o=buf(sr,1.15);add(o,breathOut(sr,r,.36,.55,true),0,.55);add(o,breathOut(sr,r,.5,.7),.46*sr,.8);return fade(o,sr,.02,.1)}});
voice('breath-run','Breath in step, running','Hero',{n:7,make(r,sr,i){const inn=i%2===1,l=inn?r.in(.24,.32):r.in(.3,.42),o=buf(sr,l+.05);add(o,breathOut(sr,r,l,inn?.6:.8,inn),0,1);return fade(o,sr,.02,.06)}});
voice('satchel','The satchel knocks against his hip','Hero',{n:7,make(r,sr){const o=buf(sr,.3);add(o,hit(lp(white(r,sr*.1|0),sr,r.in(420,680)),sr,.004,.05),.004*sr,1);ring(o,sr,[[r.in(130,170),.35,.04]],.005);
  add(o,shape(bp(white(r,sr*.16|0),sr,r.in(1300,2100),.7),sr,[[0,0],[.04,1],[.16,0]]),r.in(.01,.05)*sr,.3);if(r()<.5)add(o,creak(sr,r,.12,r.in(380,560),.35),.05*sr,.16);if(r()<.35)ring(o,sr,[[r.in(2900,4100),.06,.05]],r.in(.02,.06));return fade(o,sr,.001,.05)}});
function breathOut(sr,r,len,open,inward){
  const n=len*sr|0,w=white(r,n),x=buf(sr,len);
  for(const [f,q,g] of inward?[[1500,2.2,.8],[2700,3,.5],[4300,2,.3]]:[[650,2,1],[1250,2.5,.8],[2500,3,.35]])add(x,bp(w,sr,f*r.in(.92,1.08)*(.8+open*.3),q),0,g);
  return shape(x,sr,[[0,0],[len*.25,1],[len*.6,.7],[len,0]]);
}
/** Dry wood or leather that sticks and slips. */
function creak(sr,r,len,f,rough=.5){
  const o=buf(sr,len);let t=0;const top=r.in(1.1,1.5);
  while(t<len){const u=t/len,e=Math.sin(Math.PI*u)**.6;ring(o,sr,[[f*2.1,.5,.012],[f*4.3,.35,.008],[f*7.7,.2,.005]],t,e*r.in(.5,1));t+=1/(f*.35*lerp(1,top,Math.sin(Math.PI*u))*(1+r.g()*rough*.2))}
  return o;
}

// ------------------------------------------------------------------ the horse
// Greek horses were not shod with nailed iron, so the hoof is horn on stone:
// a hollow knock without any ring.
const hoof=(o,sr,r,at,g,hard)=>{
  const f=r.in(500,730);
  if(hard){ring(o,sr,[[f,1,.032],[f*1.62,.55,.022],[f*2.45,.3,.014],[f*3.9,.14,.008]],at,g*.75,.00018);add(o,hit(bp(white(r,sr*.03|0),sr,2100,.8),sr,.0005,.012),at*sr,g*.55)}
  add(o,hit(lp(white(r,sr*.1|0),sr,hard?260:190),sr,.004,hard?.05:.09),at*sr,g*(hard?1.4:1.5));if(!hard)add(o,hit(bp(white(r,sr*.06|0),sr,r.in(480,800),.8),sr,.003,.04),at*sr,g*r.in(.9,1.5));ring(o,sr,[[r.in(54,98),r.in(.5,1),hard?.05:r.in(.06,.11)],[r.in(105,170),r.in(.2,.7),.04]],at,g*(hard?.5:1));
  grains(o,sr,r,{from:at,to:at+.09,count:hard?34:110,f:[1100,5000],t:[.001,.003],g:hard?.2:.5,skew:3,env:u=>1-u});
};
for(const [s,t] of [['stone','paving'],['earth','earth']])voice('hoof-'+s,'One hoof on '+t+', unshod','Horse',{n:8,make(r,sr){const o=buf(sr,.3);hoof(o,sr,r,.005,1,s==='stone');
  if(s==='stone')hoof(o,sr,r,.005+r.in(.018,.035),.3,true);return fade(hp(o,sr,s==='stone'?110:85),sr,.0008,.05)}});
voice('snort','The horse blows','Horse',{n:3,make(r,sr){
  const len=r.in(.6,.95),n=len*sr|0,w=white(r,n),x=add(add(bp(w,sr,620,1.3),bp(w,sr,1500,1.4),0,.6),bp(w,sr,3600,1),0,.3),f=r.in(21,27);let p=0;
  for(let i=0;i<n;i++){const u=i/n;p+=f*(1-.35*u)*(1+.1*Math.sin(i*.0007))/sr;const flap=Math.pow(.5+.5*Math.cos(TAU*p),2.2);x[i]*=(u<.12?u/.12:Math.pow(1-(u-.12)/.88,1.3))*lerp(1,flap,clamp((u-.1)*5,0,.88))}
  return fade(x,sr,.01,.04)}});
voice('whinny','A horse calls','Horse',{n:2,make(r,sr){
  const track=[{t:0,f:620,v:'e',amp:0}],top=r.in(980,1180),len=r.in(1.5,1.9);let t=.05;
  for(let i=0;t<len;i++){const u=t/len,f=(u<.18?lerp(700,top,u/.18):lerp(top,390,((u-.18)/.82)**.8))*(i%2?1.07:.93);track.push({t,f,v:u<.4?[1000,2100,3200,4300]:[750,1500,2600,3700],amp:(u<.1?.6:1-u*.72)*(i%2?1:.6),breath:.12+.2*u});t+=1/22+u*.02}
  track.push({t:len+.1,f:360,v:'e',amp:0});return sing(sr,r,len+.15,track,{tense:.8,rough:.02,q:.7})}});
voice('harness','Bit, reins and cloth','Horse',{n:5,make(r,sr){
  const o=buf(sr,.5);for(let i=0,k=r.int(1,3);i<k;i++){const f=r.in(2300,3300);ring(o,sr,[[f,1,.09],[f*1.52,.6,.06],[f*2.31,.4,.045],[f*3.1,.2,.03]],r.in(.01,.2),r.in(.1,.35))}
  add(o,creak(sr,r,.2,r.in(210,300),.7),r.in(.02,.1)*sr,.35);add(o,V.cloth.make(r,sr),0,.5);return fade(o,sr,.001,.06)}});

// ------------------------------------------------------------------ insects
// Cicada orni, the voice of the Greek summer: bursts of about 80 ms, five or
// so a second, energy round 4.7 kHz. Each burst is a run of ribs snapping.
function cicada(sr,r,seconds,{per=5.2,fc=4700,on=.45,ribs=420,wide=1}={}){
  const o=buf(sr,seconds),n=o.length,ex=new Float32Array(n),count=Math.max(1,Math.round(seconds*per)),slow=drift(r,count*8,8);
  for(let b=0;b<count;b++){
    const at=(b+r.g()*.035)*n/count,len=on/per*(1+r.g()*.06),lev=1+.18*slow[b*8]+r.g()*.05,k=Math.round(len*ribs);
    for(let i=0;i<k;i++){const u=i/k,j=((Math.round(at+(u*len+r.g()*.00012)*sr)%n)+n)%n;ex[j]+=lev*Math.min(1,u*5)*(.55+.45*u)*(u>.94?.5:1)*(i%2?1:-.72)*r.in(.8,1.1)}
  }
  add(o,ringLoop(ex,sr,fc,7),0,1);add(o,ringLoop(ex,sr,fc*1.27*wide,9),0,.62);add(o,ringLoop(ex,sr,fc*1.72,8),0,.27);add(o,ringLoop(ex,sr,fc*.8,8),0,.24);
  return hp(o,sr,1500);
}
// run the resonator twice round so the loop closes
function ringLoop(ex,sr,f,q){const n=ex.length,x=new Float32Array(n+4000);x.set(ex.subarray(n-4000));x.set(ex,4000);return bp(x,sr,f,q).subarray(4000)}
// Lyristes plebejus, the large cicada: a long rattle that swells and sinks.
function bigCicada(sr,r,seconds){
  const o=buf(sr,seconds),n=o.length,ex=new Float32Array(n),sw=drift(r,n,sr*1.5);let t=0;const cyc=r.in(11,13);
  while(t<seconds){const i=Math.min(n-1,t*sr|0),pulse=.55+.45*Math.sin(TAU*cyc*t),lev=(.62+.38*sw[i])*lerp(1,pulse,.55);ex[i]+=lev*r.in(.7,1.1)*(r()<.5?1:-1);t+=(1/760)*(1+r.g()*.13)}
  add(o,ringLoop(ex,sr,6300,5),0,1);add(o,ringLoop(ex,sr,8200,6),0,.7);add(o,ringLoop(ex,sr,4900,6),0,.4);return hp(o,sr,2000);
}
voice('cicada','Cicada, ash (one male)','Insects',{n:4,loop:true,make:(r,sr,i)=>cicada(sr,r,r.in(4.2,5.4),{per:r.in(4.6,5.9),fc:r.in(4450,4950),on:r.in(.4,.5),ribs:r.in(380,460)})});
voice('cicada-large','Large cicada (one male)','Insects',{n:2,loop:true,make:(r,sr)=>bigCicada(sr,r,r.in(6,7))});
voice('cicadas','Many cicadas farther off','Insects',{loop:true,n:2,make(r,sr){
  const len=11,o=buf(sr,len);for(let i=0;i<13;i++){const own=i%5===4?bigCicada(sr,r,5.5):cicada(sr,r,5.5,{per:r.in(4.4,6.2),fc:r.in(4150,5100),on:r.in(.36,.5),ribs:r.in(370,470)}),far=r()**1.1,l=r.in(2.2,5.4),
    y=shape(lp(own,sr,lerp(8200,3400,far)).slice(0,l*sr|0),sr,[[0,0],[l*.3,1],[l*.7,.9],[l,0]]);wrap(o,y,r()*len*sr,lerp(.55,.12,far));if(r()<.6)wrap(o,y,r()*len*sr,lerp(.4,.1,far))}
  return o}});
// Tree cricket (Oecanthus): a soft pure trill about once a second at 2.8 kHz.
voice('tree-cricket','Tree cricket','Insects',{n:3,loop:true,make(r,sr){
  const count=5,per=r.in(1.05,1.4),o=buf(sr,count*per),f=r.in(2650,3050),rate=r.in(40,46);
  for(let b=0;b<count;b++){const at=(b+.12+r.g()*.03)*per,len=per*r.in(.52,.62),k=Math.round(len*rate);
    for(let i=0;i<k;i++){const u=i/k,m=sr*.0165|0,s=(at+i/rate)*sr|0,g=Math.min(1,u*4,(1-u)*7)*(.8+.2*Math.sin(i*1.7));let ph=0;
      for(let j=0;j<m;j++){ph+=TAU*f*(1.012-.02*j/m)/sr;const e=Math.sin(Math.PI*j/m);o[(s+j)%o.length]+=(Math.sin(ph)+.06*Math.sin(2*ph))*e*e*g}}}
  return o}});
// Field cricket (Gryllus): three or four quick syllables near 4.7 kHz.
voice('field-cricket','Field cricket','Insects',{n:3,loop:true,make(r,sr){
  const count=9,per=r.in(.36,.52),o=buf(sr,count*per),f=r.in(4500,4950);
  for(let b=0;b<count;b++){const at=(b+.1+r.g()*.04)*per,syl=r()<.7?3:4,lev=r.in(.85,1);
    for(let i=0;i<syl;i++){const m=sr*.0155|0,s=(at+i*.0275)*sr|0,g=lev*(.55+.45*i/(syl-1));let ph=0;for(let j=0;j<m;j++){ph+=TAU*f*(1.015-.03*j/m)/sr;const u=j/m;o[(s+j)%o.length]+=Math.sin(ph)*Math.sin(Math.PI*u**.7)**2*g}}}
  return o}});
voice('crickets','The night field','Insects',{loop:true,n:2,make(r,sr){
  const len=11,o=buf(sr,len);for(let i=0;i<11;i++){const y=V[i%5<3?'tree-cricket':'field-cricket'].make(r,sr),far=r()**.8,z=lp(y,sr,lerp(7000,2700,far)),g=lerp(.42,.07,far),l=Math.min(z.length/sr,r.in(2.4,6));
    wrap(o,shape(z.slice(0,l*sr|0),sr,[[0,0],[.5,1],[l-.5,1],[l,0]]),r()*len*sr,g)}return o}});
function wings(sr,r,seconds,f){ // bee: a buzz with strong overtones
  const n=seconds*sr|0,o=new Float32Array(n),w=drift(r,n,sr*.12);let p=0;
  for(let i=0;i<n;i++){p+=f*(1+.035*w[i])/sr;const u=p%1,s=u<.5?4*u-1:3-4*u;o[i]=Math.sin(TAU*p)*.6+Math.sin(TAU*2*p+.6)*.5+Math.sin(TAU*3*p+1.1)*.28+s*s*s*.5+(r()*2-1)*.02}
  return o;
}
voice('bee','A bee goes by','Insects',{n:4,make(r,sr){
  const len=r.in(2,3.2),x=wings(sr,r,len+.2,r.in(215,250)),n=len*sr|0,o=new Float32Array(n),c=r.in(.35,.65),near=r.in(.25,.6);let q=0;
  for(let i=0;i<n;i++){const d=(i/n-c)*len*2.2,D=Math.hypot(d,near),dop=1-d/D*2.2/340;q+=dop;const j=q|0;o[i]=(x[j]??0)*near/D*Math.min(1,i/n*6,(1-i/n)*6)}
  return bp(add(lp(o,sr,3200),o,0,.2),sr,520,.35)}});
voice('bees','Bees in thyme','Insects',{loop:true,make(r,sr){
  const len=9,o=buf(sr,len);for(let i=0;i<13;i++){const b=V.bee.make(r,sr);wrap(o,b,r()*len*sr,r.in(.25,1));}
  // visits: the note drops and stops while she feeds
  for(let i=0;i<9;i++){const l=r.in(.3,.8),b=shape(wings(sr,r,l,r.in(200,235)),sr,[[0,0],[.06,1],[l*.8,.7],[l,0]]);wrap(o,lp(b,sr,2400),r()*len*sr,r.in(.08,.3))}return o}});

// ------------------------------------------------------------------ birds
function whistle(sr,r,len,pitch,level,{h2=.05,h3=.02,air=.006,flutter=0,frate=30}={}){
  const n=Math.round(len*sr),o=new Float32Array(n);let p=0;
  for(let i=0;i<n;i++){const u=i/n;p+=pitch(u)*(1+flutter*Math.sin(TAU*frate*i/sr))/sr;const e=level(u);o[i]=e*(Math.sin(TAU*p)+h2*Math.sin(TAU*2*p)+h3*Math.sin(TAU*3*p)+air*(r()*2-1)*6)}
  return fade(o,sr,.003,.005);
}
// Scops owl: one short falling whistle near 1.3 kHz, again every three seconds.
voice('scops-owl','Scops owl','Birds',{n:3,make:(r,sr)=>{const f=r.near(1330,.012);return whistle(sr,r,.27,u=>f*(u<.12?.94+.5*u:1-.055*(u-.12)),u=>Math.min(1,u*9)*Math.pow(1-u,.55),{h2:.035,air:.003})}});
// Athena’s own little owl.
voice('little-owl','Little owl','Birds',{n:3,make:(r,sr)=>{const f=r.in(850,930);return whistle(sr,r,r.in(.42,.52),u=>f*(1+.1*u+.32*u**3),u=>Math.sin(Math.PI*u**.8)**.7,{h2:.22,h3:.08,air:.01,flutter:.006,frate:38})}});
voice('swallows','Swallows','Birds',{n:6,make(r,sr){
  const o=buf(sr,1.7);let t=.02;const many=r.int(4,13);
  for(let i=0;i<many&&t<1.35;i++){const k=r(),f=r.in(3000,5200),len=k<.7?r.in(.03,.07):r.in(.08,.13),a=r.in(.72,1.3),b=r.in(.75,1.35);
    add(o,whistle(sr,r,len,u=>f*(u<.4?lerp(a,1,u/.4):lerp(1,b,(u-.4)/.6)),u=>Math.sin(Math.PI*u)**.8,{h2:.16,air:.01}),t*sr,r.in(.5,1));t+=len+r.in(.012,.075)}
  if(r()<.45)add(o,whistle(sr,r,.24,()=>r.in(3300,3400),u=>Math.sin(Math.PI*u)*(.5+.5*Math.sin(u*95)),{h2:.3,air:.05}),Math.min(1.4,t)*sr,.45);  // the closing rattle
  return o}});
voice('sparrows','House sparrows','Birds',{n:7,make(r,sr){
  const o=buf(sr,1.5);let t=.01;for(let i=0,k=r.int(1,5);i<k&&t<1.2;i++){const f=r.in(2700,3700),len=r.in(.07,.14),m=r.in(1.15,1.5);
    add(o,whistle(sr,r,len,u=>f*(u<.3?lerp(1,m,u/.3):u<.6?lerp(m,.96,(u-.3)/.3):lerp(.96,1.12,(u-.6)/.4)),u=>Math.sin(Math.PI*u)**.6*(.7+.3*Math.sin(u*40)),{h2:.34,h3:.14,air:.02}),t*sr,r.in(.6,1));t+=len+r.in(.09,.32)}
  return o}});
// Rock doves were kept in Athens; the collared dove came to Greece much later.
voice('doves','Rock doves','Birds',{n:4,make(r,sr){
  const f=r.in(262,300),o=buf(sr,2.4);let t=.03;for(const [len,a,b,g] of [[.17,.92,1.08,.6],[.62,1.12,1.02,1],[.3,1,.9,.7]]){
    add(o,whistle(sr,r,len*r.in(.92,1.1),u=>f*lerp(a,b,u)*(1+.07*Math.sin(Math.PI*u)),u=>Math.sin(Math.PI*u)**.6*(.6+.4*Math.sin(TAU*u*len*r.in(21,22))),{h2:.38,h3:.1,air:.012}),t*sr,g);t+=len+r.in(.04,.1)}
  return bp(add(o.slice(),lp(o,sr,900)),sr,420,.5)}});
voice('turtle-dove','Turtle dove','Birds',{n:3,make(r,sr){
  const f=r.in(505,560),o=buf(sr,2.6);let t=.02;for(let i=0,k=r.int(2,3);i<k;i++){const len=r.in(.62,.75);add(o,whistle(sr,r,len,u=>f*(1-.06*u),u=>Math.sin(Math.PI*u)**.5*Math.pow(.5+.5*Math.sin(TAU*u*len*27),1.4),{h2:.2,h3:.08,air:.012}),t*sr);t+=len+.1}return o}});
// Swifts scream in parties round the roofs until they leave in early autumn.
voice('swifts','Swifts scream past','Birds',{n:5,make(r,sr){const o=buf(sr,2.2);for(let i=0;i<r.int(2,5);i++){const f=r.in(4300,5400),l=r.in(.35,.7),at=r()*1.2,g=r.in(.4,1);
  add(o,whistle(sr,r,l,u=>f*(1+.06*Math.sin(Math.PI*u)-.05*u),u=>Math.sin(Math.PI*u)**.7*(.62+.38*Math.sin(u*l*TAU*58)),{h2:.22,h3:.05,air:.05,flutter:.012,frate:58}),at*sr,g)}return fade(o,sr,.01,.1)}});
// Jackdaws, the birds of walls and rocks.
voice('jackdaw','Jackdaws about the rock','Birds',{n:6,make(r,sr){const o=buf(sr,1.7);let t=.02;for(let i=0;i<r.int(1,4)&&t<1.3;i++){const f=r.in(720,860),l=r.in(.11,.17);
  add(o,sing(sr,r,l+.06,[{t:0,f:f*.9,v:[1300,2300,3500,4600],amp:0},{t:.015,f:f*1.22,v:[1500,2600,3700,4800],amp:1},{t:l*.6,f:f*.95,v:[1250,2300,3500,4600],amp:.7},{t:l,f:f*.7,v:[1100,2100,3300,4500],amp:0}],{tense:1,rough:.05,noise:.16,q:.7}),t*sr,r.in(.6,1));t+=l+r.in(.1,.34)}return fade(o,sr,.002,.05)}});
// Yellow-legged gulls: a long laughing call, or a few short mews.
voice('gull','Gulls over the harbour','Birds',{n:7,make(r,sr,i){const long=i%3===0,o=buf(sr,long?3.4:1.7),f0=r.in(860,1000);let t=.03;const cry=(l,a,b,g)=>{const f=f0*r.in(.96,1.04);
    add(o,sing(sr,r,l+.08,[{t:0,f:f*a*.75,v:[1150,2300,3400,4700],amp:0},{t:.05,f:f*a,v:[1450,2700,3700,4900],amp:.9},{t:l*.5,f:f*b,v:[1650,2900,3900,5000],amp:1},{t:l,f:f*b*.66,v:[1050,2100,3300,4600],amp:0,breath:.15}],{tense:1,rough:.018,noise:.07,q:.6}),t*sr,g);t+=l};
  if(long){cry(.55,.8,1.05,.7);t+=.08;for(let k=0,n=r.int(6,9);k<n&&t<3;k++){cry(r.in(.19,.24),1.15,1.3-.03*k,1-.06*k);t+=.05}}else for(let k=0,n=r.int(1,3);k<n;k++){cry(r.in(.28,.45),1,1.25,r.in(.6,1));t+=r.in(.08,.2)}return fade(o,sr,.004,.08)}});
// The crested lark sits on walls and waysides all the year.
voice('lark','A crested lark','Birds',{n:6,make(r,sr){const o=buf(sr,1.5);let t=.02;const n=r.int(3,5);for(let i=0;i<n;i++){const f=r.in(2200,3500),l=r.in(.1,.24),a=r.in(.88,1.15),b=r.in(.86,1.2);add(o,whistle(sr,r,l,u=>f*(u<.5?lerp(a,1,u*2):lerp(1,b,u*2-1)),u=>Math.sin(Math.PI*u)**.7,{h2:.09,air:.006}),t*sr,r.in(.6,1));t+=l+r.in(.04,.12)}return o}});
voice('wings','Doves take off','Birds',{n:3,make(r,sr){
  const o=buf(sr,1.6);for(let b=0;b<3;b++){let t=r.in(0,.12);const rate=r.in(8.5,11);for(let i=0;i<13;i++){const g=Math.exp(-i*.13);add(o,hit(bp(white(r,sr*.05|0),sr,r.in(900,1900),.7),sr,.006,.045),t*sr,g);if(i<4)ring(o,sr,[[r.in(700,1100),.25,.02]],t,g);t+=1/rate*(1+r.g()*.05)}}return o}});
voice('cock','A cock crows','Birds',{n:3,make(r,sr){
  const f=r.in(440,510),v=[[900,1900,3000,4100],[1050,2150,3200,4300],[800,1500,2800,4000]];
  const track=[{t:0,f:f*.8,v:v[0],amp:0},{t:.05,f:f*1.05,v:v[0],amp:.8},{t:.17,f:f*1.1,v:v[0],amp:.55},{t:.21,f:f*1.1,v:v[0],amp:.05},{t:.26,f:f*1.42,v:v[1],amp:.8},{t:.38,f:f*1.5,v:v[1],amp:.7},{t:.43,f:f*1.45,v:v[1],amp:.1},
    {t:.49,f:f*1.72,v:v[1],amp:1},{t:.78,f:f*1.86,v:v[1],amp:1},{t:1.2,f:f*1.62,v:v[2],amp:.85},{t:1.75,f:f*1.2,v:v[2],amp:.5},{t:2.05,f:f*.86,v:v[2],amp:0,breath:.3}];
  return sing(sr,r,2.1,track,{tense:.95,rough:.02,noise:.12,q:.55})}});
voice('hens','Hens in a yard','Birds',{n:4,make(r,sr){
  let t=0;const track=[{t:0,f:300,v:'e',amp:0}],k=r.int(3,7);for(let i=0;i<k;i++){const f=r.in(330,430),last=i===k-1&&r()<.4,l=last?.45:r.in(.05,.1);track.push({t:t+.02,f,v:[850,1700,2900,4000],amp:last?.9:.6},{t:t+l,f:f*(last?1.35:.92),v:[900,1900,2900,4000],amp:last?.7:.3},{t:t+l+.03,f,v:'e',amp:0});t+=l+r.in(.1,.3);track.push({t,f,v:'e',amp:0})}
  return sing(sr,r,t+.1,track,{tense:.8,rough:.05,noise:.25,q:.6})}});
// The marsh frog of Greek ponds: a cackle of pulses, then a long note.
voice('frogs','Marsh frogs','Birds',{n:5,make(r,sr){
  const o=buf(sr,1.6);let t=.02;const f=r.in(900,1150),laughs=r()<.6;
  const croak=(at,len,rate,g)=>{for(let u=0;u<len;u+=r.near(1/rate,.07))ring(o,sr,[[f*r.in(.94,1.06),1,r.in(.012,.02)],[f*r.in(1.8,2),r.in(.4,.9),.013],[f*r.in(2.5,2.9),.35,.01],[f*.5,.4,.02]],at+u,g*Math.sin(Math.PI*(u/len*.9+.06))*r.in(.8,1.1))};
  if(laughs)for(let i=0,k=r.int(4,8);i<k;i++){croak(t,.075,95,.8);t+=r.in(.13,.16)}
  croak(t,r.in(.35,.6),r.in(70,95),1);return fade(o,sr)}});

// ------------------------------------------------------------------ beasts
voice('dog','A dog barks','Beasts',{n:7,make(r,sr,i){
  const big=i%2,f=big?r.in(260,320):r.in(430,540),len=r.in(.15,.23),z=big?1:1.35,v=[[700*z,1250*z,2500,3500],[950*z,1700*z,2900,3900],[600*z,1100*z,2400,3400]];
  const x=sing(sr,r,len+.12,[{t:0,f:f*.8,v:v[0],amp:0,breath:.5},{t:.018,f:f*1.15,v:v[1],amp:1,breath:.35},{t:len*.45,f:f*1.3,v:v[1],amp:.9,breath:.3},{t:len,f:f*.78,v:v[2],amp:0,breath:.5}],{tense:1,rough:.07,q:.5});
  return fade(add(x,hit(lp(white(r,x.length),sr,400),sr,.004,.06),0,.25),sr,.002,.05)}});
voice('donkey','A donkey brays','Beasts',{n:2,make(r,sr){
  const track=[{t:0,f:300,v:'e',amp:0}];let t=.05;const k=r.int(4,6);
  for(let i=0;i<k;i++){const g=Math.min(1,.4+i*.25)*(i>=k-2?.5+.25*(k-1-i):1),a=r.in(.3,.5)*(1+i*.05),b=r.in(.36,.62)*(i===k-1?1.5:1),hi=r.in(520,740)*(1-i*.03),lo=r.in(215,270)*(1-i*.02);
    track.push({t,f:hi*.7,v:[600,1900,2900,3700],amp:0,breath:.8},{t:t+.06,f:hi,v:[620,2000,2900,3700],amp:.45*g,breath:.55},{t:t+a*.8,f:hi*.86,v:[600,1800,2800,3700],amp:.35*g,breath:.6},{t:t+a,f:lo,v:'a',amp:.05,breath:.4},
      {t:t+a+.05,f:lo*1.2,v:[850,1300,2500,3500],amp:g,breath:.16},{t:t+a+b*.7,f:lo,v:[760,1150,2400,3400],amp:.85*g,breath:.18},{t:t+a+b,f:lo*.8,v:'o',amp:0,breath:.4});t+=a+b+.03}
  return sing(sr,r,t+.15,track,{tense:1,rough:.06,q:.55,size:.86})}});
voice('goat','A goat','Beasts',{n:6,make(r,sr,i){
  const kid=i%3===2,f=kid?r.in(390,480):r.in(205,275),len=r.in(.55,1.05),w=r.in(9,12),track=[{t:0,f:f*.9,v:'e',amp:0}];
  for(let t=.03,j=0;t<len;t+=1/w/2,j++){const u=t/len;track.push({t,f:f*(1+.05*Math.sin(Math.PI*u))*(j%2?1.045:.955),v:u<.15?[400,1300,2500,3400]:[720,1850,2700,3600],amp:Math.sin(Math.PI*u**.6)**.5*(j%2?1:.38),breath:.1})}
  track.push({t:len+.06,f:f*.8,v:'e',amp:0});return sing(sr,r,len+.1,track,{tense:.9,rough:.03,size:kid?1.3:1.08,q:.7})}});
voice('sheep','A sheep','Beasts',{n:4,make(r,sr){
  const f=r.in(140,185),len=r.in(.7,1.2),w=r.in(6.5,8),track=[{t:0,f,v:'e',amp:0}];
  for(let t=.04,j=0;t<len;t+=1/w/2,j++){const u=t/len;track.push({t,f:f*(1-.1*u)*(j%2?1.03:.97),v:u<.12?[300,1000,2300,3300]:[620,1500,2500,3400],amp:Math.sin(Math.PI*u**.55)**.5*(j%2?1:.55),breath:.14})}
  track.push({t:len+.07,f:f*.8,v:'e',amp:0});return sing(sr,r,len+.12,track,{tense:.8,rough:.035,size:.98,q:.7})}});
voice('ox','An ox lows','Beasts',{n:2,make(r,sr){const f=r.in(92,112),len=r.in(1.5,2.1);return sing(sr,r,len+.2,[{t:0,f:f*.8,v:[250,700,2100,3000],amp:0},{t:.25,f:f*1.05,v:[280,750,2100,3000],amp:.7},{t:len*.45,f:f*1.45,v:[520,950,2200,3100],amp:1},{t:len*.8,f:f*1.2,v:[450,850,2100,3000],amp:.7},{t:len+.1,f:f*.85,v:[300,700,2000,3000],amp:0}],{tense:.8,rough:.03,size:.82,noise:.08})}});
voice('pigs','Pigs','Beasts',{n:4,make(r,sr){
  let t=0;const track=[{t:0,f:80,v:'o',amp:0}];for(let i=0,k=r.int(2,5);i<k;i++){const f=r.in(70,115),l=r.in(.09,.2);track.push({t:t+.02,f:f*1.2,v:[420,1150,2300,3300],amp:.9,breath:.5},{t:t+l,f,v:[380,1000,2200,3200],amp:.7,breath:.6},{t:t+l+.04,f,v:'o',amp:0,breath:.6});t+=l+r.in(.06,.22);track.push({t,f,v:'o',amp:0})}
  return sing(sr,r,t+.1,track,{tense:.9,rough:.12,q:.6})}});
// Small bells of beaten bronze, rather clonk than chime.
voice('bell','Goat bell','Beasts',{n:8,make(r,sr){
  const o=buf(sr,.9),f=r.in(760,1250);ring(o,sr,[[f,1,.42],[f*1.006,.6,.36],[f*2.32,.62,.24],[f*3.58,.38,.15],[f*4.9,.24,.1],[f*6.7,.12,.06]],.002,.5,.00006);
  add(o,hit(bp(white(r,sr*.02|0),sr,3400,.9),sr,.0004,.008),.002*sr,.35);if(r()<.4)ring(o,sr,[[f,1,.4],[f*2.32,.5,.2],[f*3.58,.3,.1]],r.in(.07,.16),.22);return o}});

// ------------------------------------------------------------------ wind and leaves
// The gusts themselves are made while playing, so all trees bend together.
voice('wind','Wind over open ground','Wind',{loop:true,sr:16000,n:2,make(r,sr){
  const len=14,n=(len+2)*sr|0,x=pink(r,n),d=drift(r,n,sr*1.1,false),e=drift(r,n,sr*.16,false),k=i=>d[Math.min(i,n-1)],y=filter(x,sr,'bp',i=>360*(1+.5*k(i)),.55),airy=filter(x,sr,'bp',i=>1250*(1+.35*k(i)),.5),howl=filter(x,sr,'bp',i=>610*(1+.2*k(i)),4.5);
  for(let i=0;i<n;i++)y[i]=(y[i]*.8+airy[i]*(.75+.3*d[i])+howl[i]*.16)*(1+.42*d[i]+.12*e[i]);return hp(hp(seam(y,sr,len),sr,125),sr,95)}});
function leaves(sr,r,len,{lo,hi,rate,ticks,tick,hiss,smooth=.05}){
  const n=(len+1)*sr|0,w=add(filter(white(r,n),sr,'bp',lo,.6),filter(white(r,n),sr,'bp',hi,.7),0,.8),d=drift(r,n,sr*smooth,false),s=drift(r,n,sr*.6,false);
  for(let i=0;i<n;i++)w[i]*=hiss*(.6+.35*Math.abs(d[i])+.35*s[i]);
  const o=seam(w,sr,len),g=buf(sr,.05);
  for(let i=0,k=ticks*len|0;i<k;i++){const a=r()**3;if(a<.02)continue;g.fill(0);ring(g,sr,[[r.in(...tick),1,r.in(...rate)],[r.in(...tick)*1.6,.5,rate[0]]],0,1);wrap(o,g,r()*o.length,a*.6)}
  return o;
}
voice('olive-leaves','Wind in olives','Wind',{loop:true,make:(r,sr)=>leaves(sr,r,9,{lo:3000,hi:6200,rate:[.0015,.004],ticks:420,tick:[2600,6500],hiss:.55,smooth:.04})});
voice('plane-leaves','Wind in a plane tree','Wind',{loop:true,make:(r,sr)=>leaves(sr,r,9,{lo:1500,hi:3600,rate:[.002,.007],ticks:360,tick:[900,3300],hiss:.6,smooth:.07})});
voice('pine-needles','Wind in pines','Wind',{loop:true,sr:24000,make(r,sr){
  const len=11,n=(len+1.5)*sr|0,w=white(r,n),d=drift(r,n,sr*.9,false),x=add(filter(w,sr,'bp',i=>880*(1+.3*d[Math.min(i,n-1)]),.75),filter(w,sr,'bp',i=>2300*(1+.22*d[Math.min(i,n-1)]),.7),0,.55);
  gain(x,i=>.7+.32*d[i]);return seam(x,sr,len)}});
voice('reeds','Wind in reeds','Wind',{loop:true,make(r,sr){const o=leaves(sr,r,9,{lo:2300,hi:5200,rate:[.002,.006],ticks:300,tick:[1200,4200],hiss:.55,smooth:.03}),g=buf(sr,.12);
  for(let i=0;i<34;i++){g.fill(0);const f=r.in(420,900);ring(g,sr,[[f,1,.03],[f*2.7,.5,.015]],0);wrap(o,g,r()*o.length,r.in(.05,.28))}return o}});
voice('dry-grass','Wind in dry grass','Wind',{loop:true,make:(r,sr)=>leaves(sr,r,8,{lo:4300,hi:8200,rate:[.0008,.002],ticks:240,tick:[4000,9500],hiss:.6,smooth:.025})});
voice('awning','An awning stirs','Wind',{n:4,make(r,sr){
  const o=buf(sr,1.1);let t=.02;for(let i=0,k=r.int(1,4);i<k;i++){add(o,hit(lp(white(r,sr*.2|0),sr,r.in(420,800),1.2),sr,.012,r.in(.08,.16)),t*sr,r.in(.5,1.2));add(o,hit(bp(white(r,sr*.12|0),sr,2100,.7),sr,.01,.06),t*sr,.18);t+=r.in(.1,.24)}return fade(o,sr,.002,.05)}});

// ------------------------------------------------------------------ water and weather
// Each wave is a sound of its own: it draws up, topples, runs out in foam and
// drags the shingle back. No two follow at the same distance.
voice('wave','A wave on the shingle','Water',{n:8,make(r,sr,i){
  const big=r.in(.55,1),up=r.in(.9,1.6),run=r.in(.8,1.4),back=r.in(1.8,2.8),len=up+run+back+.4,m=len*sr|0,w=white(r,m),o=buf(sr,len),d=drift(r,m,sr*.05,false),top=lerp(1500,5200,big);
  const body=filter(w,sr,'lp',j=>{const t=j/sr;return t<up?260+600*(t/up)**2:t<up+.12?lerp(860,top,(t-up)/.12):Math.max(500,top*Math.exp(-(t-up)*.85))},.6);
  for(let j=0;j<m;j++){const t=j/sr;o[j]=body[j]*(t<up?.34*(t/up)**2.2:t<up+.1?lerp(.34,1,(t-up)/.1):Math.exp(-(t-up-.1)*(1.5/run)))*(1+.3*d[j])}
  if(big>.7){const c=filter(w,sr,'bp',240,.8);for(let j=0;j<m;j++){const t=j/sr-up;o[j]+=c[j]*(t<0?0:Math.exp(-t*5)*Math.min(1,t*40))*1.6*big}}
  for(let k=0,n=30+60*big|0;k<n;k++)bubble(o,sr,{at:up+run*r()**.7+r.in(0,1),f:r.in(500,3400),rise:r.in(.05,.5),t:r.in(.01,.05),g:r.in(.01,.07)});
  grains(o,sr,r,{from:up+run*.55,to:len-.1,count:2300*big|0,f:[1300,6200],t:[.0015,.006],g:.30,skew:3.8,env:u=>Math.sin(Math.PI*Math.min(1,u*1.05)**.6)**1.4*(.7+.3*Math.sin(u*31+i))});
  return fade(hp(o,sr,60),sr,.05,.4)}});
voice('surf','Surf along the shore, far off','Water',{loop:true,n:2,sr:16000,make(r,sr){const len=15,o=buf(sr,len);for(let i=0;i<15;i++){const l=r.in(3,6),x=lp(white(r,l*sr|0),sr,r.in(420,1500),.5);shape(x,sr,[[0,0],[l*r.in(.25,.45),1],[l*.6,.5],[l,0]]);wrap(o,x,(i+r.in(-.4,.4))*len/15*sr,r.in(.25,1))}return hp(o,sr,90)}});
function lap(sr,r){const o=buf(sr,1);add(o,shape(lp(white(r,sr*.5|0),sr,r.in(500,1100)),sr,[[0,0],[.06,1],[.5,0]]),0,.5);
  for(let i=0;i<r.int(5,14);i++)bubble(o,sr,{at:r.in(0,.55),f:r.in(210,900),rise:r.in(.1,.7),t:r.in(.04,.13),g:r.in(.08,.34)});return o}
voice('sea-hulls','Water under hulls','Water',{loop:true,n:2,make(r,sr){const len=11,o=buf(sr,len);for(let i=0;i<26;i++)wrap(o,lap(sr,r),r()*len*sr,r.in(.2,1));
  for(let i=0;i<4;i++){const g=buf(sr,.5),f=r.in(82,120);ring(g,sr,[[f,1,.2],[f*2.2,.4,.1]],0,.5);wrap(o,g,r()*len*sr,r.in(.3,.8))}
  wrap(o,seam(bp(pink(r,(len+1)*sr|0),sr,420,.6),sr,len),0,.14);return hp(o,sr,60)}});
voice('rope','Rope and timber creak','Water',{n:4,make(r,sr){const len=r.in(.6,1.2);return fade(lp(creak(sr,r,len,r.in(120,190),.5),sr,2600),sr,.01,.05)}});
function flow(sr,r,len,{rate,f,t,hiss,hf,g=1}){const o=seam(gain(bp(white(r,(len+.6)*sr|0),sr,hf,.5),hiss),sr,len);for(let i=0,k=rate*len|0;i<k;i++){const a=r()**2.6;bubble(o,sr,{at:r()*len,f:f[0]*Math.pow(f[1]/f[0],r()),rise:r.in(-.05,.5),t:r.in(...t),g:a*g*.5,loop:true})}return o}
voice('stream','A shallow stream','Water',{loop:true,make:(r,sr)=>flow(sr,r,9,{rate:210,f:[330,2600],t:[.015,.07],hiss:.09,hf:1300})});
voice('fountain','Spouts into a basin','Water',{loop:true,make(r,sr){const len=8,o=flow(sr,r,len,{rate:430,f:[500,3800],t:[.008,.04],hiss:.3,hf:2400}),d=drift(r,o.length,sr*.05);return gain(add(o,seam(bp(white(r,(len+.6)*sr|0),sr,520,.8),sr,len),0,.22),i=>1+.16*d[i])}});
voice('drip','A drop falls in the dark','Water',{n:7,make(r,sr){const o=buf(sr,.5),f=r.in(620,1500);ring(o,sr,[[r.in(2800,4200),.18,.004]],.004);bubble(o,sr,{at:.012+r.in(0,.02),f,rise:r.in(.25,.8),t:r.in(.05,.1),g:.8});if(r()<.5)bubble(o,sr,{at:r.in(.07,.14),f:f*r.in(1.3,1.9),rise:.4,t:.04,g:.25});return o}});
voice('pour','Water poured into a jar','Water',{n:2,make(r,sr){ // the note climbs as the jar fills
  const len=4.6,o=buf(sr,len),n=o.length,w=white(r,n),f=i=>260*Math.pow(3,Math.min(1,i/n));add(o,filter(w,sr,'bp',f,7),0,.8);add(o,filter(w,sr,'bp',i=>f(i)*2.9,6),0,.4);
  for(let i=0;i<620;i++){const t=r()*len;bubble(o,sr,{at:t,f:r.in(.9,3)*f(t*sr)*1.4,rise:r.in(0,.4),t:r.in(.01,.05),g:.16*r()**2})}return shape(o,sr,[[0,0],[.15,1],[len-.5,1],[len,0]])}});
voice('windlass','Rope and bucket at the well','Water',{n:2,make(r,sr){const o=buf(sr,3);for(let i=0;i<4;i++)add(o,creak(sr,r,.45,r.in(150,210),.4),(i*.66+.05)*sr,.4);add(o,lap(sr,r),1.9*sr,.8);ring(o,sr,[[190,1,.1],[420,.6,.06],[860,.3,.03]],2.75,.8);return fade(o,sr)}});
function rain(sr,r,{f,t,big,hiss,hf,extra}){const len=7,o=seam(gain(bp(white(r,(len+.6)*sr|0),sr,hf,.45),hiss),sr,len);grains(o,sr,r,{from:0,to:len-.02,count:5200,f,t,g:.5,skew:4.5});
  for(let i=0;i<big;i++)extra(o,r()*(len-.3),r()**2);return o}
voice('rain-earth','Rain on earth','Weather',{loop:true,make:(r,sr)=>rain(sr,r,{f:[700,4200],t:[.001,.004],big:160,hiss:.42,hf:2100,extra:(o,at,g)=>bubble(o,sr,{at,f:dice(at*9e6)()*1600+500,rise:.4,t:.03,g:g*.3})})});
voice('rain-tiles','Rain on roof tiles','Weather',{loop:true,make:(r,sr)=>rain(sr,r,{f:[1500,6800],t:[.002,.008],big:240,hiss:.26,hf:3600,extra:(o,at,g)=>ring(o,sr,[[r.in(1100,1900),1,.022],[r.in(2600,3900),.5,.012]],at,g*.4)})});
voice('rain-awning','Rain on an awning','Weather',{loop:true,make:(r,sr)=>rain(sr,r,{f:[380,2400],t:[.003,.01],big:260,hiss:.26,hf:900,extra:(o,at,g)=>ring(o,sr,[[r.in(150,260),1,.05],[r.in(380,560),.5,.03]],at,g*.7)})});
voice('gutter','Water off the eaves','Weather',{loop:true,make:(r,sr)=>flow(sr,r,6,{rate:190,f:[600,3300],t:[.01,.05],hiss:.12,hf:2800})});
voice('thunder','Thunder far off','Weather',{n:3,sr:12000,make(r,sr){
  const len=r.in(8,10.5),o=buf(sr,len);for(let i=0;i<r.int(9,15);i++){const at=len*.62*r()**1.5,l=r.in(.7,2.4),x=lp(pink(r,l*sr|0),sr,r.in(70,230)*(1-at/len*.6),.8);shape(x,sr,[[0,0],[l*r.in(.05,.3),1],[l,0]]);add(o,x,at*sr,r.in(.4,1.2)*(1-at/len*.7))}
  return fade(hp(o,sr,24),sr,.05,.9)}});

// ------------------------------------------------------------------ work
const metal=(sr,r,f,g,soft)=>{const o=buf(sr,1);ring(o,sr,[[f,1,.32],[f*1.51,.5,.22],[f*2.74,.75,.2],[f*4.1,.4,.12],[f*5.38,.45,.1],[f*8.9,.25,.05]].map(([a,b,c])=>[a*r.in(.995,1.005),b*r.in(.7,1.2),c]),.001,g,soft);add(o,hit(bp(white(r,sr*.02|0),sr,3900,.8),sr,.0003,.007),.001*sr,g*.8);return o};
voice('bronze','Hammer on bronze sheet','Work',{n:8,make(r,sr){const o=metal(sr,r,r.in(560,700),.7,.00003);ring(o,sr,[[r.in(150,190),1,.05]],.001,.5);return fade(o,sr,.0003,.1)}});
voice('chisel','Mallet and chisel on marble','Work',{n:10,make(r,sr){const o=buf(sr,.34),f=r.in(2300,3000);ring(o,sr,[[f,.8,.035],[f*1.72,.5,.022],[f*2.6,.3,.012]],.002,.6);add(o,hit(bp(white(r,sr*.03|0),sr,r.in(2600,4200),.8),sr,.0004,.012),.002*sr,1);
  ring(o,sr,[[r.in(380,520),.8,.02],[r.in(900,1150),.5,.014]],.001,.7);grains(o,sr,r,{from:.02,to:.24,count:r.int(8,26),f:[2600,7800],t:[.001,.004],g:.18,skew:2.6,env:u=>1-u});return fade(o,sr,.0003,.03)}});
voice('mallet','Mallet on ship’s timber','Work',{n:7,make(r,sr){const o=buf(sr,.5),f=r.in(140,225);ring(o,sr,[[f,r.in(.5,1),.11],[f*r.in(1.6,1.85),r.in(.4,.9),.08],[f*r.in(2.7,3.1),r.in(.4,.9),.05],[f*r.in(4.3,4.9),r.in(.3,.6),.03],[f*r.in(6.8,7.6),r.in(.15,.35),.016]],.002,.9,.00025);add(o,hit(bp(white(r,sr*.03|0),sr,1700,.8),sr,.0006,.014),.002*sr,1.1);return fade(o,sr,.0005,.05)}});
voice('saw','A saw in wood','Work',{n:3,make(r,sr){const o=buf(sr,2.6),w=white(r,o.length),x=add(bp(w,sr,1700,.9),bp(w,sr,3900,1),0,.6);let p=0;for(let i=0;i<o.length;i++){const u=i/sr/.65,k=u%1,push=Math.floor(u)%2===0,e=Math.sin(Math.PI*k)**.7*(push?1:.45);p+=(push?150:120)*Math.sin(Math.PI*k)/sr;o[i]=x[i]*e*(.35+.65*Math.abs(Math.sin(Math.PI*p)))}return fade(o,sr,.01,.05)}});
// Warp-weighted loom: beating up the weft, clay weights knocking.
voice('loom','A loom, clay weights knocking','Work',{n:4,make(r,sr){const o=buf(sr,2.2);
  add(o,shape(bp(white(r,sr*.4|0),sr,2600,.7),sr,[[0,0],[.2,1],[.4,0]]),.05*sr,.16);                                   // the bobbin passes
  for(let i=0;i<r.int(2,3);i++){const at=.75+i*.27;add(o,hit(lp(white(r,sr*.1|0),sr,700),sr,.003,.05),at*sr,1.1);ring(o,sr,[[r.in(180,230),.6,.05]],at)}
  for(let i=0;i<r.int(7,14);i++){const f=r.in(900,1700),at=1.35+.7*r()**1.3;ring(o,sr,[[f,1,.022],[f*2.4,.45,.012],[f*.5,.4,.02]],at,r.in(.08,.38))}ring(o,sr,[[240,.7,.07],[520,.4,.04]],1.3,.6);return fade(o,sr,.004,.05)}});
// Hopper quern: a stone pushed to and fro. No turning hand mill in 406.
voice('quern','Grinding grain on a quern','Work',{loop:true,n:2,make(r,sr){const per=r.in(.62,.72),len=per*8,x=white(r,(len+.3)*sr|0),o=seam(add(add(bp(x,sr,420,.8),bp(x,sr,1500,.7),0,.6),bp(x,sr,3200,.8),0,.09),sr,len);
  for(let i=0;i<o.length;i++){const u=i/sr/per,k=u%1;o[i]*=(.12+Math.sin(Math.PI*k)**1.3)*(Math.floor(u)%2?.72:1)}
  grains(o,sr,r,{from:0,to:len-.01,count:900,f:[1300,4200],t:[.001,.0035],g:.3,skew:3.4,env:u=>Math.sin(Math.PI*((u*8)%1))});for(let i=0;i<8;i++)ring(o,sr,[[r.in(140,170),.4,.05]],Math.min(len-.1,i*per+.01),r.in(.3,.6));return o}});
voice('wheel','A potter’s wheel','Work',{loop:true,make(r,sr){const per=.62,len=per*10,x=pink(r,(len+.4)*sr|0),o=seam(add(gain(lp(x,sr,260),.6),bp(white(r,x.length),sr,1500,.9),0,.24),sr,len);
  gain(o,i=>.75+.25*Math.sin(TAU*i/sr/per));for(let i=0;i<10;i++){const g=buf(sr,.1);ring(g,sr,[[r.in(95,125),1,.05],[r.in(300,380),.4,.03]],0,r.in(.1,.22));wrap(o,g,(i*per+.2)*sr)}for(let i=0;i<9;i++)wrap(o,shape(bp(white(r,sr*.5|0),sr,r.in(700,1300),1.6),sr,[[0,0],[.2,1],[.5,0]]),r()*len*sr,.09);return o}});
voice('fire','An oven or kiln burning','Work',{loop:true,make(r,sr){const len=8,x=pink(r,(len+1)*sr|0),d=drift(r,x.length,sr*.09,false),o=seam(gain(add(gain(bp(x,sr,210,.7),.34),bp(x,sr,900,.6),0,.45),i=>.8+.45*d[i]),sr,len);
  for(let i=0;i<150;i++){const g=buf(sr,.03),f=r.in(900,4800);ring(g,sr,[[f,1,r.in(.002,.008)],[f*1.7,.5,.003]],0,r()**3*3);add(g,hit(white(r,g.length),sr,.0003,.003),0,r()**4*1.4);wrap(o,g,r()*len*sr)}return o}});
// What goes on under the hands in the workshops.
voice('kiln','A kiln draws','Work',{loop:true,n:2,make(r,sr){const len=9,m=(len+1.5)*sr|0,x=pink(r,m),d=drift(r,m,sr*.09,false),e=drift(r,m,sr*.6,false),y=filter(x,sr,'lp',i=>420*(1+.5*Math.max(-.8,d[i])),.6);for(let i=0;i<m;i++)y[i]*=1+.5*d[i]+.25*e[i];const o=hp(hp(seam(y,sr,len),sr,125),sr,80);
  for(let i=0;i<34;i++){const k=buf(sr,.05),a=r()**2.2;ring(k,sr,[[r.in(700,2600),1,r.in(.003,.012)],[r.in(3000,6500),.5,.003]],.001,.2+a);wrap(o,k,r()*len*sr,.5)}return o}});
voice('slip','A wet hand on turning clay','Work',{loop:true,n:2,make(r,sr){const len=7,m=(len+1.2)*sr|0,x=white(r,m),d=drift(r,m,sr*.05,false),y=filter(x,sr,'bp',i=>1500*(1+.25*d[i]),1.1);for(let i=0;i<m;i++)y[i]*=.7+.3*Math.sin(TAU*1.55*i/sr)+.4*d[i];const o=seam(y,sr,len);for(let i=0;i<70;i++){const k=buf(sr,.08);bubble(k,sr,{at:.002,f:r.in(500,1500),rise:.4,t:r.in(.006,.02),g:r.in(.05,.25)});wrap(o,k,r()*len*sr,1)}return o}});
voice('trickle','A thin stream into a jar','Work',{loop:true,n:2,make(r,sr){const len=8,o=buf(sr,len);for(let i=0;i<620;i++){const k=buf(sr,.09);bubble(k,sr,{at:.002,f:r.in(420,2100)*(1+.2*r.g()),rise:r.in(.1,.6),t:r.in(.008,.035),g:r()**2*.5+.03});wrap(o,k,r()*len*sr,1)}wrap(o,seam(bp(white(r,(len+1)*sr|0),sr,1700,.7),sr,len),0,.05);return hp(o,sr,200)}});
voice('sweep','A broom','Work',{n:4,make(r,sr){const len=r.in(.38,.55),o=buf(sr,len);const x=add(bp(white(r,o.length),sr,2300,.6),bp(white(r,o.length),sr,5200,.7),0,.6),d=drift(r,o.length,sr*.006,false);for(let i=0;i<o.length;i++)o[i]=x[i]*Math.sin(Math.PI*(i/o.length)**.7)*(.6+.5*Math.abs(d[i]));return o}});
voice('mortar','Pestle in a mortar','Work',{n:5,make(r,sr){const o=buf(sr,.35),f=r.in(260,330);ring(o,sr,[[f,1,.05],[f*2.1,.5,.03],[f*4.2,.3,.016]],.002,.8);add(o,hit(bp(white(r,sr*.05|0),sr,1200,.7),sr,.001,.025),.002*sr,.8);grains(o,sr,r,{from:.03,to:.25,count:40,f:[1400,4800],t:[.001,.003],g:.2,skew:3,env:u=>1-u});return fade(o,sr,.0005,.03)}});
voice('pots','Pottery set down','Work',{n:5,make(r,sr){const o=buf(sr,.6);for(let i=0,at=.004,k=r.int(1,3);i<k;i++){const f=r.in(620,1350);ring(o,sr,[[f,1,.07],[f*1.6,.6,.05],[f*2.7,.4,.03],[f*4.3,.2,.015]],at,r.in(.35,.8));at+=r.in(.09,.24)}add(o,hit(lp(white(r,sr*.06|0),sr,600),sr,.002,.04),.004*sr,.6);return fade(o,sr,.0005,.05)}});
voice('coins','Obols counted on a table','Work',{n:3,make(r,sr){const o=buf(sr,1.1);for(let i=0,at=.01,k=r.int(3,6);i<k;i++){const f=r.in(5200,8200);ring(o,sr,[[f,1,.06],[f*1.37,.6,.04],[f*.52,.3,.02]],at,r.in(.2,.5));ring(o,sr,[[r.in(380,520),.5,.015]],at,.5);at+=r.in(.1,.22)}return o}});

// ------------------------------------------------------------------ carts, ships, doors
voice('cart','A cart on worn stone','Roads and ships',{loop:true,make(r,sr){const len=8,x=pink(r,(len+.6)*sr|0),o=seam(add(gain(lp(x,sr,170),.4),bp(x,sr,850,.6),0,.55),sr,len);
  for(let i=0;i<46;i++){const g=buf(sr,.22),f=r.in(85,135),a=r()**1.7;ring(g,sr,[[f,1,.09],[f*2.3,.5,.06],[f*4.4,.35,.03],[r.in(900,1500),.5,.014]],0,a*.7);add(g,hit(bp(white(r,g.length),sr,1300,.7),sr,.001,.03),0,a*1.1);wrap(o,g,r()*len*sr)}
  grains(o,sr,r,{from:0,to:len-.02,count:1700,f:[900,4600],t:[.001,.005],g:.95,skew:3.6});for(let i=0;i<7;i++)wrap(o,creak(sr,r,r.in(.25,.5),r.in(230,300),.3),(i+r.in(0,.3))*len/7*sr,.2);return o}});
voice('oars','A stroke of many oars','Roads and ships',{n:4,make(r,sr){const o=buf(sr,2.6);
  for(let i=0;i<26;i++){const at=.03+Math.abs(r.g())*.045,f=r.in(170,300);ring(o,sr,[[f,1,.05],[f*2.4,.5,.03]],at,r.in(.05,.22))}                                              // looms knock on the tholes
  add(o,shape(filter(white(r,sr*1.1|0),sr,'bp',i=>500+1100*Math.sin(Math.PI*Math.min(1,i/sr/1.1)),.7),sr,[[0,0],[.16,1],[.5,.5],[1.1,0]]),.08*sr,.8);
  for(let i=0;i<46;i++)bubble(o,sr,{at:r.in(.12,1.2),f:r.in(240,1300),rise:r.in(0,.6),t:r.in(.03,.1),g:r.in(.02,.12)});for(let i=0;i<60;i++)bubble(o,sr,{at:1.1+r()*1.2,f:r.in(1100,3600),rise:.2,t:.02,g:.05*r()});                       // drops off the blades
  add(o,creak(sr,r,.7,110,.3),.1*sr,.25);return fade(o,sr,.005,.1)}});
voice('door-open','A house door opens','Roads and ships',{n:2,make(r,sr){const o=buf(sr,1.1);ring(o,sr,[[640,.5,.03],[1480,.4,.03],[2350,.3,.025]],.01,.6);ring(o,sr,[[210,.8,.05]],.03,.6);add(o,creak(sr,r,.55,r.in(130,165),.35),.12*sr,.42);add(o,shape(lp(white(r,sr*.6|0),sr,420),sr,[[0,0],[.25,1],[.6,0]]),.12*sr,.35);return fade(o,sr)}});
voice('door-close','A house door closes','Roads and ships',{n:2,make(r,sr){const o=buf(sr,1.2);add(o,creak(sr,r,.4,r.in(140,175),.35),.02*sr,.35);add(o,shape(lp(white(r,sr*.4|0),sr,420),sr,[[0,0],[.2,1],[.4,0]]),.02*sr,.3);ring(o,sr,[[92,1.2,.16],[188,.7,.1],[330,.4,.05]],.46,1);add(o,hit(lp(white(r,sr*.1|0),sr,900),sr,.002,.05),.46*sr,1);ring(o,sr,[[720,.4,.03],[1560,.3,.025]],.53,.5);return fade(o,sr)}});

music(voice);things(voice);people(voice);
/** Let go of what was kept while the crowds were being built. */
export const forget=forgetPhrases;
