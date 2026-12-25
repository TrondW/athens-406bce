// People talking, without a word of any language. A throat in series (after
// Klatt, "Software for a cascade/parallel formant synthesizer", JASA 67, 1980):
// folds, breath, nine resonances one after the other, and noise made at the
// teeth and lips. The syllables are drawn by chance from the sounds Attic had
// (Allen, Vox Graeca: long and short vowels, p t k, b d g, breathed ph th kh,
// a tapped r) and carry its accent, a rise of the voice (Dionysios of
// Halikarnassos, On Composition 11). What comes out is speech behind a corner.
import {TAU,clamp,lerp,fade,filter} from './dsp.js';

// first five resonances of a grown man
const VOWEL={a:[760,1280,2480,3450,4300],A:[790,1220,2500,3450,4300],e:[470,1790,2500,3550,4350],E:[600,1720,2460,3450,4300],i:[300,2180,2880,3600,4400],I:[285,2280,2960,3650,4400],
  o:[480,890,2420,3350,4200],O:[610,960,2420,3350,4200],u:[325,790,2280,3250,4150],y:[300,1720,2180,3300,4200],h:[540,1500,2500,3500,4300]};
// how often each is heard, roughly as in Attic prose; two letters glide
const NUCLEI=[['a',14],['A',4],['e',13],['E',7],['i',10],['I',2],['o',12],['O',6],['y',4],['u',4],['ai',7],['ei',5],['oi',6],['au',2.5],['eu',2]];
const ONSETS=[['t',14],['k',8],['p',7],['n',8],['m',5],['s',7],['l',5],['r',5],['d',6],['g',3],['b',1.5],['th',4],['ph',2.5],['kh',2.5],['h',3],['st',3],['pr',2],['tr',2],['sk',1.5],['pl',1.2],['gn',.6],['',10]];
const CODAS=[['',52],['n',15],['s',14],['r',5],['l',2]];
//            place: where the second and third resonance point to; noise centre and width; loudness of the burst
const PLACE={p:[820,2250,900,1.0,.5],t:[1750,2650,4300,.9,.8],k:[1900,2350,2000,2.2,.75]};
const like={b:'p',d:'t',g:'k',ph:'p',th:'t',kh:'k',m:'p',n:'t'};
const draw=(r,rows)=>{let s=0;for(const x of rows)s+=x[1];let u=r()*s;for(const x of rows)if((u-=x[1])<0)return x[0];return rows[0][0]};

/** A person: pitch, length of the throat, and the way the folds close. */
export function speaker(r,kind='man'){
  const m=kind==='man',w=kind==='woman',old=m&&r()<.25;
  return {kind,f0:m?r.in(98,152)*(old?1.12:1):w?r.in(182,238):r.in(262,345),size:m?r.in(.95,1.05):w?r.in(1.12,1.2):r.in(1.27,1.4),
    open:m?r.in(.48,.64):w?r.in(.56,.72):r.in(.54,.66),tilt:m?r.in(3,10):w?r.in(6,14):r.in(3,9),breath:(m?r.in(.012,.04):w?r.in(.03,.075):r.in(.02,.06))*(old?1.7:1),
    rough:old?r.in(.016,.026):r.in(.006,.013),rate:r.in(5.3,7.2)*(old?.88:1),tune:r.in(.75,1.3),bright:r.in(.9,1.1)};
}
class Lane{ // one thing that moves: points in time, eased between
  constructor(v){this.t=[0];this.v=[v];this.k=0}
  to(t,v){const n=this.t.length-1;if(t<=this.t[n])t=this.t[n]+.0004;this.t.push(t);this.v.push(v);return this}
  at(t){const T=this.t,V=this.v;let k=this.k;while(k<T.length-1&&T[k+1]<=t)k++;this.k=k;if(k>=T.length-1)return V[k];const u=(t-T[k])/(T[k+1]-T[k]);return V[k]+(V[k+1]-V[k])*u*u*(3-2*u)}
}
/** lanes → sound. Works at twice the rate and halves it at the end, so the folds may shut hard. */
export function throat(sr,r,seconds,L,p){
  const S=sr*2,n=Math.ceil(seconds*S),out=new Float32Array(Math.ceil(seconds*sr)),step=64;
  let ph=0,open=p.open,T0=1/p.f0,jit=0,shim=1,tl=0,noiseLow=0,wander=0,wt=0,hist=0;
  const M=9,[F,B,A,b1,c1,y1,y2]=Array.from({length:7},()=>new Float64Array(M));
  // nasal pair, noise pair
  let nA=1,nB=0,nC=0,nz1=0,nz2=0,np1=0,np2=0,npA=1,npB=0,npC=0,fA=0,fB=0,fC=0,f1=0,f2=0,gA=0,gB=0,gC=0,g1=0,g2=0;
  let av=0,ah=0,af=0,tilt=0,f0=p.f0,drop=0;const res=(f,b)=>{const c=-Math.exp(-TAU*b/S),d=2*Math.exp(-Math.PI*b/S)*Math.cos(TAU*f/S);return [1-d-c,d,c]};
  const fir=[.0035,-.0138,-.0276,.0465,.2745,.4338,.2745,.0465,-.0276,-.0138,.0035],ring=new Float64Array(11);let rp=0,o=0;
  const lip=Math.exp(-TAU*60/S);let hp=0,hx=0;
  for(let i=0;i<n;i++){
    if(i%step===0){
      const t=i/S;av=L.av.at(t);ah=L.ah.at(t);af=L.af.at(t);f0=L.f0.at(t);const nas=L.nas.at(t),lift=L.tilt.at(t);
      const loose=ah*.5;                                                  // open folds widen the first resonance
      for(let k=0;k<5;k++){F[k]=clamp(L.f[k].at(t)*p.size*(k>1?p.bright*.1+.9:1),150,S*.24);B[k]=[62,82,130,190,260][k]*(1+F[k]/9000)+(k===0?loose*160+90*nas:0)}
      F[5]=5350*p.size;B[5]=380;F[6]=6500*p.size;B[6]=560;F[7]=7700*p.size;B[7]=760;F[8]=9000*p.size;B[8]=980;
      for(let k=0;k<M;k++){const [a,b,c]=res(F[k],B[k]);A[k]=a;b1[k]=b;c1[k]=c}
      [npA,npB,npC]=res(275*p.size,110);{const z=lerp(275,480,nas)*p.size,[a,b,c]=res(z,110);nA=1/a;nB=-b/a;nC=-c/a}
      const fc=L.ff.at(t),q=L.fq.at(t);[fA,fB,fC]=res(Math.min(fc,sr*.46),fc/q);[gA,gB,gC]=res(Math.min(fc*1.55,sr*.47),fc*1.55/q*.9);
      tilt=Math.exp(-TAU*clamp(6200*Math.pow(10,-(p.tilt+lift)/14),240,9000)/S);
    }
    // ---- the folds: they open slowly and shut fast; their slope is what sounds
    ph+=f0*(1+jit+wander)/S;
    if(ph>=1){ph-=1;jit=r.g()*p.rough;shim=1+r.g()*p.rough*5;wt+=.11;wander=.006*Math.sin(wt*1.3)+.004*Math.sin(wt*2.9+1);open=clamp(p.open+.1*(1-av)+r.g()*.008,.3,.86)}
    let g=0;if(ph<open){const u=ph/open;g=(2*u-3*u*u)*1.9}               // KLGLOTT88: derivative of u²-u³
    const w=r()*2-1,air=w*(ph<open?1:.35);
    tl=g*shim*(1-tilt)+tl*tilt;let x=tl*av*1.35+air*(ah*.42+av*p.breath*1.5);
    // ---- the nose
    {const a=nA*x+nB*nz1+nC*nz2;nz2=nz1;nz1=x;const y=npA*a+npB*np1+npC*np2;np2=np1;np1=y;x=y}
    for(let k=0;k<M;k++){const y=A[k]*x+b1[k]*y1[k]+c1[k]*y2[k];y2[k]=y1[k];y1[k]=y;x=y}
    // ---- the teeth and lips
    if(af>.0005){const v=w*af*(1+.35*av*(ph<open?1:-1));noiseLow+=(v-noiseLow)*.35;const e=v-noiseLow*.7,y=fA*e+fB*f1+fC*f2;f2=f1;f1=y;const z=gA*e+gB*g1+gC*g2;g2=g1;g1=z;x+=(y*3.2+z*1.8)}
    hp=lip*(hp+x-hx);hx=x;ring[rp]=hp;rp=(rp+1)%11;
    if(i&1){let s=0;for(let k=0;k<11;k++)s+=ring[(rp+k)%11]*fir[k];if(o<out.length)out[o++]=s}
  }
  const y=filter(out,sr,'hs',2700,.6,6.5+(p.lift??0)*.5);               // what nine poles still lack of a real throat
  return p.lift?filter(y,sr,'hs',1000,.6,p.lift):y;                      // a raised voice is a brighter one
}
const lanes=(f0,v)=>({f0:new Lane(f0),av:new Lane(0),ah:new Lane(0),af:new Lane(0),ff:new Lane(4500),fq:new Lane(1),nas:new Lane(0),tilt:new Lane(0),f:v.slice(0,5).map(x=>new Lane(x))});
const form=(L,t,v)=>v.forEach((x,k)=>L.f[k].to(t,x));

/**
 * One turn of talk. words: how many; effort 0 (to oneself) … 1 (across a square).
 * end: 'fall', 'rise' (a question) or 'hang' (he is not done yet).
 */
export function speak(sr,r,p,{words=4,effort=.45,end=null,rate=1,long=1}={}){
  const calm=.72,base=p.f0*(1+.55*Math.max(0,effort-.4)),L=lanes(base,VOWEL.h),up=x=>x.map((f,k)=>k===0?f*(1+.12*Math.max(0,effort-.4)):f);
  const q={...p,open:clamp(p.open-.12*(effort-.45),.36,.8),tilt:Math.max(0,p.tilt*(1.35-.9*effort)-2),lift:Math.max(0,effort-.5)*12},st=k=>2**(k/12);
  let t=.03,v=VOWEL.h;const total=words,way=end??(r()<.16?'rise':r()<.25?'hang':'fall');let left=0;
  const say=(at,av,ah=0,af=0)=>{L.av.to(at,av);L.ah.to(at,ah);L.af.to(at,af)};
  say(t,0);
  for(let w=0;w<total;w++){
    const n=draw(r,[[1,26],[2,36],[3,26],[4,10]]),acc=n===1?0:Math.max(0,n-1-draw(r,[[0,30],[1,45],[2,25]])),last=w===total-1;
    const down=lerp(1.5,-3.2,w/Math.max(1,total-1))*(way==='rise'?.4:1),peak=(r.in(3.2,6.5)*(w===0?1.15:1)-w*.25)*p.tune;
    for(let s=0;s<n;s++){
      const close=last&&s===n-1,on=draw(r,w===0&&s===0?ONSETS.slice(0,-1):ONSETS),nuc=draw(r,NUCLEI),coda=close?draw(r,CODAS.slice(0,3)):draw(r,CODAS),stress=s===acc;
      const heavy=nuc.length>1||/[AEIOu]/.test(nuc),speed=p.rate*rate/6,len=(heavy?.125:.074)*r.in(.85,1.2)*(stress?1.18:1)*(close?1.75:1)*long/speed,loud=(stress?1:calm)*r.in(.86,1.08)*(close&&way==='fall'?.72:1);
      // pitch: low, a rise on the accent, then back
      const lo=base*st(down+r.g()*.4),hi=stress?base*st(down+peak):s===acc+1?base*st(down+peak*.35):lo;
      const V=up(VOWEL[nuc[0]]),V2=nuc.length>1?up(VOWEL[nuc[1]]):V;
      // ---- what comes before the vowel
      const parts=on==='st'?['s','t']:on==='sk'?['s','k']:on==='pr'?['p','r']:on==='tr'?['t','r']:on==='pl'?['p','l']:on==='gn'?['g','n']:on?[on]:[];
      let lag=0;
      for(const c of parts){
        const k=/^[ptk]$/.test(c)?c:like[c],d=(c===parts[0]?1:.75)/speed;
        if(c==='s'||c==='h'){
          const m=(c==='s'?.085:.055)*d*r.in(.85,1.15);say(t+.012,.05,.05,c==='s'?.03:0);form(L,t+.02,c==='s'?[330,1650,2600,3600,4500]:V);L.ff.to(t+.01,r.in(4700,6100)*Math.sqrt(p.size));L.fq.to(t+.01,2.6);
          say(t+m*.5,0,c==='s'?.03:.5,c==='s'?.085:.008);say(t+m*.85,.02,.05,c==='s'?.06:0);t+=m;lag=.012;
        }else if(c==='l'||c==='r'){
          if(c==='l'){const m=.055*d;form(L,t+.02,[350,1150,2700,3500,4300]);say(t+.018,.55*loud);say(t+m,.62*loud);t+=m;lag=.02}
          else for(let i=0,z=parts.length>1||r()<.75?1:2;i<z;i++){say(t+.006,.6*loud);form(L,t+.012,[430,1350,2150,3300,4300]);say(t+.014,.12*loud);say(t+.026,.14*loud);say(t+.036,.7*loud);t+=.038;lag=.01}
        }else if(c==='m'||c==='n'){
          const m=.062*d*r.in(.85,1.2),[l2,l3]=PLACE[k];form(L,t+.018,[270,l2*.6+500,l3*.95,3400,4300]);L.nas.to(t,0);L.nas.to(t+.014,1);say(t+.014,.5*loud);say(t+m,.52*loud);L.nas.to(t+m,1);L.nas.to(t+m+.022,0);t+=m;lag=.018;
        }else{
          const [l2,l3,nf,nq,nb]=PLACE[k],voiced=/[bdg]/.test(c),puff=/h/.test(c),shut=(voiced?.048:.062)*d*r.in(.85,1.25),lf=k==='k'?clamp(V[1]*1.08,900,2350):l2,lt=k==='k'?clamp(V[1]*1.25,1900,2600):l3;
          form(L,t+.022,[voiced?230:300,lf,lt,3500,4300]);say(t+.012,voiced?.18:0);say(t+shut-.004,voiced?.12:0);L.ff.to(t+shut-.006,k==='k'?clamp(V[1]*1.15,1000,2700):nf);L.fq.to(t+shut-.006,nq);
          const g=nb*(voiced?.13:puff?.27:.24)*(.6+.6*effort)*r.in(.8,1.2);say(t+shut+.001,0,.05,g);say(t+shut+(k==='k'?.020:.010),voiced?.35:.02,puff?.5:.16,g*.12);
          t+=shut+(k==='k'?.020:.012);if(puff){say(t+.042*d,.03,.46,.015);form(L,t+.03,V);t+=.042*d}else if(!voiced)t+=.008;lag=.03;
        }
      }
      // ---- the vowel
      const a=t+Math.max(.012,Math.min(.03,lag));form(L,a,V.map((x,k)=>k<3?lerp(v[k]??x,x,.92):x));say(a,.95*loud,.015);
      L.f0.to(t,L.f0.v.at(-1)*.4+lo*.6);L.f0.to(t+len*(stress&&heavy?.62:.45),hi);L.tilt.to(a,stress?0:2.5);
      const z=V2!==V?[V2]:[V.map((x,k)=>k<2?lerp(x,VOWEL.h[k],r.in(.05,.2)):x)];form(L,t+len*.42,V.map((x,k)=>k<2?x*r.in(.98,1.02):x));form(L,t+len*.92,z[0]);say(t+len*.7,.9*loud,.015);
      L.f0.to(t+len,close?(way==='rise'?base*st(down+6.5):way==='hang'?lo*1.02:base*st(-6)):lerp(hi,lo,.6));
      v=z[0];t+=len;
      if(coda==='n'){form(L,t+.018,[280,1500,2600,3400,4300]);L.nas.to(t-.012,0);L.nas.to(t+.012,.9);say(t+.014,.45*loud);say(t+.055/speed,.35*loud);L.nas.to(t+.055/speed,.9);L.nas.to(t+.075/speed,0);t+=.055/speed}
      else if(coda==='s'){L.ff.to(t+.004,r.in(4700,6100)*Math.sqrt(p.size));L.fq.to(t+.004,2.6);say(t+.014,.05,.05,.03);say(t+.05/speed,0,.03,.068*(close?.7:1));say(t+(close?.11:.075)/speed,0,.02,close?.014:.045);t+=(close?.11:.075)/speed}
      else if(coda==='r'||coda==='l'){form(L,t+.02,coda==='r'?[430,1350,2150,3300,4300]:[350,1150,2700,3500,4300]);say(t+.02,.3*loud);say(t+.045/speed,.5*loud);t+=.045/speed}
      else if(close)say(t+.03,.25*loud,.07);
    }
    // a breath or a thought between two groups of words
    if(!last&&++left>r.int(2,4)){left=0;const m=r.in(.09,.34);say(t+.03,0,.02);say(t+m-.01,0,r()<.4?.07:.005);t+=m;L.f0.to(t,base)}
  }
  say(t+.045,0,.05);say(t+.11,0,0);L.f0.to(t+.1,L.f0.v.at(-1)*.97);
  return fade(throat(sr,r,t+.16,L,q),sr,.004,.03);
}
/** Laughter: puffs of voice, each a little lower and shorter than the last. */
export function laughing(sr,r,p,{count=6,effort=.6}={}){
  const V=VOWEL[r.of(['a','e','h','A'])],L=lanes(p.f0*1.4,V),st=k=>2**(k/12);let t=.04,k=r.in(5,9);form(L,.001,V);
  if(r()<.5){L.ah.to(t,.02).to(t+.05,.4).to(t+.1,.05);t+=.11}
  for(let i=0;i<count;i++){
    const d=r.in(.15,.2)*(1+.03*i),a=(i===0?.7:1)*Math.pow(.88,i)*r.in(.8,1.1);L.f0.to(t,p.f0*st(k-.5)).to(t+d*.25,p.f0*st(k+r.in(.4,1.6))).to(t+d*.6,p.f0*st(k-1.2));
    L.ah.to(t,.62*a).to(t+d*.18,.2*a).to(t+d*.55,.34*a).to(t+d*.8,.68*a);L.av.to(t,.02).to(t+d*.16,a).to(t+d*.42,a*.75).to(t+d*.62,.05).to(t+d*.95,0);form(L,t+d*.3,V.map((x,j)=>j<2?x*r.in(.95,1.08):x));t+=d;k-=r.in(.3,1.1);
  }
  L.ah.to(t+.08,.2).to(t+.25,0);return fade(throat(sr,r,t+.28,L,{...p,open:clamp(p.open+.05,.4,.8),breath:p.breath*3+.03,tilt:p.tilt*(.9-effort*.8),lift:3+7*effort}),sr,.004,.04);
}
/** notes: [[hertz,seconds,vowel,level,onset?]] sung or called on one breath. */
export function chant(sr,r,p,notes,{effort=.8,wave=.012,waveRate=5.3,slide=.07,late=0}={}){
  const L=lanes(notes[0][0]*.93,VOWEL[notes[0][2][0]]),up=x=>x.map((f,k)=>k===0?f*(1+.14*effort):f);let t=.04+late;L.av.to(t,0);
  for(const [i,[f,len,v,a=1,c='']] of notes.entries()){
    const V=up(VOWEL[v[0]]),W=v[1]?up(VOWEL[v[1]]):V,k=like[c]??c;
    if(PLACE[k]){const [l2,l3,nf,nq,nb]=PLACE[k],m=/[mn]/.test(c);form(L,t-.004,[m?270:300,l2,l3,3500,4300]);if(m){L.nas.to(t-.05,0);L.nas.to(t-.035,1);L.nas.to(t+.01,.6);L.nas.to(t+.05,0);L.av.to(t-.03,.45*a).to(t,.5*a)}else{L.av.to(t-.055,.2*a).to(t-.045,0).to(t,.0);L.ff.to(t-.01,nf);L.fq.to(t-.01,nq);L.af.to(t-.012,0).to(t-.005,nb*.6).to(t+.012,.01).to(t+.02,0)}}
    else if(i)L.av.to(t,a*.72);
    L.f0.to(t,i?L.f0.v.at(-1):f*.94);L.f0.to(t+Math.min(slide,len*.45),f*(1+r.g()*.004));form(L,t+.05,V);L.av.to(t+Math.min(.06,len*.4),a);
    for(let u=.16;u<len-.05;u+=.5/waveRate)L.f0.to(t+u,f*(1+(Math.round(u*waveRate*2)%2?1:-1)*wave*Math.min(1,u*2.2)));
    form(L,t+len*.6,V);form(L,t+len*.95,W);L.av.to(t+len*.88,a*.86);L.f0.to(t+len,f*(1+r.g()*.003));t+=len;
  }
  L.av.to(t+.09,0);L.ah.to(t,0).to(t+.05,.08).to(t+.14,0);L.f0.to(t+.09,L.f0.v.at(-1)*.95);
  return fade(throat(sr,r,t+.2,L,{...p,open:clamp(p.open-.1*effort,.36,.75),tilt:p.tilt*(1.1-effort),breath:p.breath*(1.3-effort*.6),lift:9*effort*effort}),sr,.004,.03);
}
export {VOWEL as vowels};
