// The small sounds of things under the hand: silver, clay, wood, bronze, wax,
// papyrus, cloth, water. Struck things are bodies with their own few notes that
// die away as fast as the matter allows; rubbed and spilled ones are many small
// collisions. Every sound is made two to eight times over, so that no two coins
// and no two steps of the hand are the same. All conjectural.
import {TAU,buf,white,pink,lp,hp,bp,filter,add,gain,shape,hit,ring,grains,bubble,drift,fade,soft,lerp,clamp} from './dsp.js';

// ---- matter ---------------------------------------------------------------
// notes: how the notes of the body lie to each other; loss: how fast it swallows
// them (seconds to silence = 2.2 / (loss × pitch), never longer than `most`).
const MATTER={
  clay:  {notes:[[1,1],[1.58,.7],[2.41,.62],[3.37,.42],[4.62,.3],[6.1,.2],[7.9,.12]],loss:.022,most:.32,twin:.004},
  cracked:{notes:[[1,1],[1.47,.8],[2.3,.5],[3.6,.3],[5.3,.16]],loss:.075,most:.12,twin:0},
  wood:  {notes:[[1,.8],[1.43,.5],[1.87,.72],[2.31,.45],[2.76,.6],[3.45,.42],[4.1,.42],[5.4,.32],[6.6,.24],[8.3,.18],[10.6,.12]],loss:.12,most:.13,twin:0},
  box:   {notes:[[1,1],[1.6,.4],[2.76,.65],[3.9,.35],[5.4,.4],[8.93,.2]],loss:.045,most:.07,twin:0},          // boxwood, hard and small
  bronze:{notes:[[1,.8],[1.51,.45],[2.32,.7],[2.95,.4],[4.1,.42],[5.42,.35],[6.9,.24],[8.9,.18]],loss:.0024,most:1.5,twin:.0028},
  silver:{notes:[[1,.9],[1.73,.55],[2.33,.5],[3.05,.3],[3.9,.2]],loss:.0011,most:.9,twin:.0016},
  stone: {notes:[[1,1],[1.62,.6],[2.5,.5],[3.9,.35],[6.2,.2]],loss:.05,most:.06,twin:0},
};
/** Strike a body. f its lowest note, size of the blow g, touch the time of contact in seconds. */
export function strike(o,sr,r,matter,{f,at=.002,g=1,touch=.0004,spread=.012,least=0,most=null,tap=.5}={}){
  const m=MATTER[matter],modes=[];
  for(const [k,a] of m.notes){
    const h=f*k*(1+r.g()*spread),t=clamp(2.2/(m.loss*h),.006,most??m.most)*r.in(.85,1.15),v=a*r.in(.45,1.15);if(h<least)continue;
    if(m.twin){const d=m.twin*r.in(.4,1);modes.push([h*(1-d),v*.6,t],[h*(1+d),v*.45,t*.9])}else modes.push([h,v,t]);
  }
  ring(o,sr,modes,at,g,touch);
  if(tap)add(o,hit(bp(white(r,sr*.03|0),sr,clamp(.33/touch,500,sr*.36),.7),sr,Math.min(.002,touch*.8),clamp(touch*22,.005,.05)),at*sr,g*tap);
  return o;
}
/** Something with a hollow in it: the air inside answers low and short. */
const hollow=(o,sr,r,f,at,g)=>ring(o,sr,[[f,1,.09],[f*1.9,.25,.05]],at,g,.002);
const thud=(o,sr,r,at,g,f=80,len=.09)=>{ring(o,sr,[[f*r.in(.92,1.08),1,len*1.3],[f*1.7,.45,len*.8]],at,g,.002);add(o,hit(lp(white(r,sr*(len*2)|0),sr,f*4.5),sr,.003,len),at*sr,g*.8)};
/** Rubbing: noise in one or two bands, torn into threads. */
export function rub(sr,r,len,{lo=1500,hi=4000,thread=.004,rough=.6,q=.7,arc=null}={}){
  const n=sr*len|0,w=white(r,n),x=add(bp(w,sr,lo,q),bp(w,sr,hi,q),0,.6),d=drift(r,n,sr*thread,false),e=drift(r,n,sr*thread*7,false);
  for(let i=0;i<n;i++)x[i]*=(1-rough+rough*Math.abs(d[i])*1.6)*(1+.3*e[i]);
  return shape(x,sr,arc??[[0,0],[len*.3,1],[len*.65,.7],[len,0]]);
}
/** Wood, leather or rope that sticks and slips: a row of tiny knocks, drawing together and apart. */
export function groan(sr,r,len,{f=300,from=40,to=70,body=[[1,.5],[2.3,.4],[4.1,.2]],die=.014,jog=.12,arc=u=>Math.sin(Math.PI*u)**.6}={}){
  const o=buf(sr,len);let t=.004,k=0;const bend=r.in(.35,.65);
  while(t<len-.01){const u=t/len,rate=lerp(from,to,Math.exp(-(((u-bend)/.3)**2)))*(1+r.g()*jog),e=arc(u)*r.in(.55,1.1);ring(o,sr,body.map(([m,a])=>[f*m*(1+.03*Math.sin(k*.7)),a,die/Math.sqrt(m)]),t,e,.0001);t+=1/Math.max(8,rate);k++}
  return o;
}
/** Water moved by a body: a rush of noise that opens, and the bubbles it leaves. */
function rush(o,sr,r,{at=0,len=.5,from=500,to=1800,g=1,many=20,f=[320,1800],q=.6,rise=.2}){
  const n=sr*len|0,x=filter(white(r,n),sr,'bp',i=>lerp(from,to,Math.sin(Math.PI*Math.min(1,i/n*1.15))),q),low=lp(white(r,n),sr,from*.8),d=drift(r,n,sr*.012,false);
  for(let i=0;i<n;i++)x[i]=(x[i]+low[i]*.5)*(.72+.4*d[i]);
  add(o,shape(x,sr,[[0,0],[len*rise,1],[len*.6,.38],[len,0]]),at*sr,g);
  for(let i=0;i<many;i++)bubble(o,sr,{at:at+len*(.12+1.1*r()**1.4),f:f[0]*Math.pow(f[1]/f[0],r()),rise:r.in(.05,.6),t:r.in(.018,.08),g:g*r.in(.03,.22)});
  return o;
}
const drops=(o,sr,r,from,to,n,g=.1,f=[900,3600])=>{for(let i=0;i<n;i++){const t=lerp(from,to,r());bubble(o,sr,{at:t,f:f[0]*Math.pow(f[1]/f[0],r()),rise:r.in(.1,.6),t:r.in(.01,.035),g:g*r.in(.3,1)});if(r()<.4)ring(o,sr,[[r.in(3000,6000),.3,.004]],t,g)}return o};
/** Shards that come down one after another and rock till they lie still. */
function shards(o,sr,r,{at,len,many,f,g=.5}){
  for(let i=0;i<many;i++){let t=at+len*r()**2.5,h=f[0]*Math.pow(f[1]/f[0],r()),a=g*r.in(.25,1)*(1-.5*(t-at)/len),gap=r.in(.03,.11);
    for(let k=0,n=r.int(1,5);k<n&&t<o.length/sr-.03;k++){strike(o,sr,r,r()<.75?'clay':'cracked',{f:h*(1+r.g()*.02),at:t,g:a,touch:.00012,most:clamp(90/h,.02,.12),tap:.35});t+=gap;gap*=r.in(.55,.85);a*=r.in(.45,.75)}}
  return grains(o,sr,r,{from:at,to:Math.min(at+len*1.1,o.length/sr-.02),count:many*26,f:[1800,9000],t:[.0008,.004],g:g*.35,skew:3.4,env:u=>(1-u)**1.6});
}
const papyrus=(sr,r,len,{many=60,g=1,arc=u=>Math.sin(Math.PI*u)**.7}={})=>{ // stiff leaves: a dry rustle with small cracks in it
  const o=add(buf(sr,len),rub(sr,r,len,{lo:r.in(1700,2300),hi:r.in(4200,5600),thread:.0022,rough:.85}),0,.35*g);grains(o,sr,r,{from:0,to:len*.96,count:many,f:[1300,7000],t:[.0012,.006],g:.75*g,skew:2.6,env:arc});
  for(let i=0;i<many/12;i++)ring(o,sr,[[r.in(380,900),.35,.012],[r.in(1200,2200),.3,.006]],r.in(.02,len*.85),g*r.in(.3,1));return o};
const cloth=(sr,r,len,k=1)=>add(rub(sr,r,len,{lo:r.in(700,1200)*k,hi:r.in(2300,3400)*k,thread:.01,rough:.7}),rub(sr,r,len*.6,{lo:420*k,hi:1300*k,thread:.02,rough:.5}),len*.2*sr,.5);
const palm=(o,sr,r,at,g,f=900)=>{add(o,hit(bp(white(r,sr*.06|0),sr,f*r.in(.85,1.2),.7),sr,.0012,.022),at*sr,g);add(o,hit(lp(white(r,sr*.08|0),sr,330),sr,.003,.035),at*sr,g*.9)};
function puff(sr,r,len,open=.6,inward=false){const n=len*sr|0,w=white(r,n),x=buf(sr,len);for(const [f,q,g] of inward?[[1450,2.2,.8],[2600,3,.55],[4200,2,.35]]:[[620,2,1],[1250,2.4,.75],[2500,3,.34],[4600,1.4,.1]])add(x,bp(w,sr,f*r.in(.93,1.07)*(.82+open*.3),q),0,g);return shape(x,sr,[[0,0],[len*.22,1],[len*.55,.62],[len,0]])}
const jarNote={small:[620,1050],large:[210,330]};

export function things(voice){
  const it=(id,text,n,len,make,o={})=>voice(id,text,o.kind??'Things',{n,sr:o.sr??32000,make(r,sr,i){const x=buf(sr,typeof len==='function'?len(r):len);const y=make(x,sr,r,i)??x;return fade(hp(y,sr,o.low??55),sr,o.in??.0006,o.out??.03)},...o.spec});
  const ui={kind:'The hand on tablet, silver and papyrus'};
  // ---- the interface: a wax tablet in a wooden frame, a coin, a sheet of papyrus ----
  it('ui-next','A stylus set on wax',6,.12,(o,sr,r)=>{add(o,hit(bp(white(r,sr*.03|0),sr,r.in(1500,2100),.8),sr,.0012,.012),.002*sr,.9);strike(o,sr,r,'wood',{f:r.in(390,470),g:.5,touch:.0011,tap:0})},ui);
  it('ui-choose','A boxwood tally laid down',5,.22,(o,sr,r)=>{strike(o,sr,r,'box',{f:r.in(860,980),g:.7,touch:.0003,tap:.4});strike(o,sr,r,'wood',{f:r.in(210,250),g:.55,touch:.0012,tap:.1});strike(o,sr,r,'silver',{f:r.in(4300,4700),at:.004,g:.05,touch:.00006,most:.16,tap:0})},ui);
  it('ui-note','A small silver piece, touched',4,.8,(o,sr,r)=>{const f=r.in(3050,3300);strike(o,sr,r,'silver',{f,g:.5,touch:.00009,most:.55,tap:.18});strike(o,sr,r,'wood',{f:260,at:.002,g:.18,touch:.0014,tap:0})},ui);
  it('ui-act','A board, and silver on it',3,.9,(o,sr,r)=>{strike(o,sr,r,'wood',{f:r.in(150,175),g:1,touch:.0012,tap:.25});thud(o,sr,r,.002,.35,92,.08);strike(o,sr,r,'silver',{f:r.in(2500,2700),at:.012,g:.16,touch:.0001,most:.6,tap:.1})},ui);
  it('touch','A fingertip on wood',7,.12,(o,sr,r)=>{add(o,hit(lp(white(r,sr*.04|0),sr,r.in(900,1500)),sr,.0016,.016),.002*sr,1);strike(o,sr,r,'wood',{f:r.in(240,310),g:.6,touch:.0016,tap:0})},ui);
  it('papyrus','A sheet of papyrus unrolled',6,.62,(o,sr,r)=>add(o,papyrus(sr,r,r.in(.4,.58),{many:90}),0,1),ui);
  it('papyrus-close','A sheet of papyrus rolled up',4,.42,(o,sr,r)=>{add(o,papyrus(sr,r,.3,{many:60,arc:u=>(1-u)**.6*Math.min(1,u*9)}),0,.9);add(o,hit(bp(white(r,sr*.03|0),sr,900,.8),sr,.001,.02),.3*sr,.35)},ui);
  it('pen','A reed pen on papyrus',7,.34,(o,sr,r)=>{let t=.01;for(let i=0,k=r.int(2,4);i<k;i++){const l=r.in(.035,.085);add(o,rub(sr,r,l,{lo:r.in(2600,3300),hi:r.in(5200,6400),thread:.0012,rough:.9,q:1.1}),t*sr,r.in(.5,1));ring(o,sr,[[r.in(700,1100),.12,.008]],t,1);t+=l+r.in(.015,.04)}},ui);
  it('cloth-near','Wool drawn over wool',6,.42,(o,sr,r)=>add(o,cloth(sr,r,r.in(.26,.4)),0,1),ui);
  // ---- silver ----
  const clink=(o,sr,r,at,g,big)=>{const f=r.in(5200,7400)/Math.pow(big,.34);strike(o,sr,r,'silver',{f,at,g:g*.8,touch:.00005,most:.10+.05*big,tap:.6});strike(o,sr,r,'silver',{f:f*r.in(.58,.66),at,g:g*.35,touch:.00007,most:.07+.03*big,tap:0});add(o,hit(lp(white(r,sr*.03|0),sr,1400),sr,.001,.01+.004*big),at*sr,g*.12*big)};
  it('coin','An obol put down',8,.3,(o,sr,r)=>{clink(o,sr,r,.002,1,1);if(r()<.6)clink(o,sr,r,.002+r.in(.03,.07),r.in(.15,.4),1)});
  it('coin-big','Four drachmas in one piece, put down',6,.42,(o,sr,r)=>{clink(o,sr,r,.002,1,2.6);strike(o,sr,r,'wood',{f:240,at:.003,g:.25,touch:.0012,tap:0});let t=.05,g=.4;for(let i=0;i<r.int(1,3);i++){clink(o,sr,r,t,g,2.4);t+=r.in(.03,.05);g*=.55}});
  it('coin-found','A coin out of the dust',4,.95,(o,sr,r)=>{add(o,rub(sr,r,.2,{lo:1200,hi:3600,thread:.003}),0,.2);grains(o,sr,r,{from:0,to:.22,count:70,f:[1500,6000],t:[.001,.004],g:.18,skew:3});clink(o,sr,r,.24,.8,1.5);strike(o,sr,r,'silver',{f:r.in(3500,3900),at:.25,g:.3,touch:.00008,most:.6,tap:0});clink(o,sr,r,.36,.3,1.4)});
  it('ring-long','Good silver, rung on stone',3,1.7,(o,sr,r)=>{const f=r.in(3080,3180);ring(o,sr,[[f,.5,1.35],[f*1.0021,.38,1.2],[f*1.71,.3,.95],[f*1.713,.24,.85],[f*2.52,.2,.6],[f*3.4,.1,.4]],.002,.6,.00005);strike(o,sr,r,'stone',{f:r.in(1300,1600),g:.3,touch:.0002,tap:.4})});
  it('ring-short','Silver that is not all silver',3,.7,(o,sr,r)=>{const f=r.in(2600,2720);ring(o,sr,[[f,.6,.26],[f*1.004,.4,.22],[f*1.66,.35,.16],[f*2.4,.2,.1]],.002,.6,.00006);strike(o,sr,r,'stone',{f:r.in(1300,1600),g:.35,touch:.0002,tap:.4})});
  it('ring-dull','Bronze under a silver skin',3,.35,(o,sr,r)=>{const f=r.in(590,640);ring(o,sr,[[f,.8,.06],[f*2.2,.5,.045],[f*3.9,.25,.03]],.002,.8,.0003);strike(o,sr,r,'stone',{f:r.in(1000,1300),g:.5,touch:.0004,tap:.5})});
  // ---- wood, clay, bronze ----
  it('wood','A wooden thing set down',6,.34,(o,sr,r)=>{strike(o,sr,r,'wood',{f:r.in(150,230),g:1,touch:.0008,tap:.35});if(r()<.7)strike(o,sr,r,'wood',{f:r.in(180,260),at:r.in(.04,.09),g:r.in(.2,.45),touch:.0009,tap:.3});thud(o,sr,r,.002,.25,85,.05)});
  it('clay','A jug set down',6,.45,(o,sr,r)=>{const f=r.in(640,980);strike(o,sr,r,'clay',{f,g:.8,touch:.0003,most:.16,tap:.3});hollow(o,sr,r,f*.3,.002,.4);strike(o,sr,r,'clay',{f:f*1.01,at:r.in(.035,.07),g:.3,touch:.0004,most:.12,tap:.25})});
  it('metal','A bronze tool laid down',5,.6,(o,sr,r)=>{const f=r.in(1100,1500);strike(o,sr,r,'bronze',{f,g:.55,touch:.0002,most:.22,tap:.4});strike(o,sr,r,'bronze',{f:f*1.06,at:r.in(.03,.07),g:.3,touch:.0002,most:.16,tap:.3});strike(o,sr,r,'wood',{f:220,g:.4,touch:.001,tap:0})});
  it('hand-bell','The hand bell of the watch',3,1.9,(o,sr,r)=>{const f=r.in(1120,1200);let t=.004;for(let i=0;i<3;i++){strike(o,sr,r,'bronze',{f:f*(1+r.g()*.0015),at:t,g:r.in(.6,1),touch:.0001,most:.75,spread:.0008,tap:.2});t+=r.in(.3,.4)}},{out:.3});
  it('pebble','A pebble let fall',7,.36,(o,sr,r)=>{let t=.002,g=1,gap=r.in(.09,.13);const f=r.in(1500,2300);for(let i=0;i<r.int(3,5);i++){strike(o,sr,r,'stone',{f:f*(1+r.g()*.05),at:t,g,touch:.0001,tap:.6});t+=gap;gap*=.62;g*=.5}});
  it('pebble-bronze','A pebble into a bronze jar',5,1.1,(o,sr,r)=>{let t=.003,g=1,gap=r.in(.08,.12);const f=r.in(430,520);for(let i=0;i<r.int(2,4);i++){strike(o,sr,r,'bronze',{f:f*(1+r.g()*.002),at:t,g:g*.6,touch:.00014,most:.5,tap:.25});strike(o,sr,r,'stone',{f:2100,at:t,g:g*.4,touch:.0001,tap:.4});t+=gap;gap*=.6;g*=.42}hollow(o,sr,r,150,.004,.35)},{out:.2});
  it('pebble-wood','A pebble into a wooden jar',5,.5,(o,sr,r)=>{let t=.003,g=1,gap=r.in(.07,.1);const f=r.in(230,290);for(let i=0;i<r.int(2,4);i++){strike(o,sr,r,'wood',{f:f*(1+r.g()*.02),at:t,g:g*.9,touch:.0003,tap:.4});t+=gap;gap*=.6;g*=.42}});
  it('leaves','Dry leaves, touched',6,.5,(o,sr,r)=>{grains(o,sr,r,{from:.01,to:.42,count:110,f:[1800,8800],t:[.0008,.004],g:.7,skew:3,env:u=>Math.sin(Math.PI*u)**.8*(.5+.5*Math.sin(u*26+r()))});add(o,rub(sr,r,.4,{lo:3200,hi:6500,thread:.003,rough:.9}),0,.3)});
  it('water-cup','Water into a cup',5,.95,(o,sr,r)=>{const f=r.in(520,640);add(o,rub(sr,r,.8,{lo:1300,hi:3000,thread:.004,rough:.5,arc:[[0,0],[.08,1],[.6,.8],[.8,0]]}),0,.18);for(let i=0;i<46;i++){const u=r();bubble(o,sr,{at:.02+.74*u,f:f*(1+u*.9)*r.in(.9,2.4),rise:r.in(.1,.5),t:r.in(.012,.05),g:r.in(.06,.4)})}drops(o,sr,r,.78,.9,3,.3)});
  it('small-fire','A flame, close by',5,.8,(o,sr,r)=>{add(o,shape(lp(pink(r,sr*.75|0),sr,420),sr,[[0,0],[.12,1],[.5,.7],[.75,0]]),0,.7);for(let i=0;i<r.int(5,11);i++){const t=r.in(.02,.62),a=r()**1.6;ring(o,sr,[[r.in(900,3800),1,r.in(.003,.009)],[r.in(4000,7000),.5,.003]],t,a);add(o,hit(white(r,120),sr,.0002,.002),t*sr,a*.6)}});
  it('creak','A plank or a hinge complains',5,.7,(o,sr,r)=>add(o,groan(sr,r,r.in(.35,.62),{f:r.in(260,420),from:r.in(34,50),to:r.in(70,110)}),0,1));
  it('door-small','A door swings to',3,1.0,(o,sr,r)=>{add(o,groan(sr,r,.42,{f:r.in(300,380),from:40,to:85}),.01*sr,.4);add(o,shape(lp(white(r,sr*.4|0),sr,380),sr,[[0,0],[.3,1],[.4,0]]),.02*sr,.25);strike(o,sr,r,'wood',{f:r.in(112,130),at:.46,g:1,touch:.0014,tap:.3});thud(o,sr,r,.46,.8,74,.1);strike(o,sr,r,'wood',{f:310,at:.52,g:.3,touch:.0006})});
  // ---- what the story asks for ----
  const st={kind:'Story and work'};
  it('oar','One oar',5,1.5,(o,sr,r)=>{strike(o,sr,r,'wood',{f:r.in(140,190),g:.7,touch:.0016,tap:.2});add(o,groan(sr,r,.3,{f:190,from:26,to:44}),.02*sr,.25);rush(o,sr,r,{at:.12,len:.9,from:380,to:1500,g:.5,many:30,rise:.12});drops(o,sr,r,1.02,1.42,9,.12)},st);
  it('knock','Three knocks on a plank door',4,1.0,(o,sr,r)=>{const f=r.in(135,160);let t=.004;for(let i=0;i<3;i++){strike(o,sr,r,'wood',{f,at:t,g:r.in(.8,1),touch:.0011,spread:.004,tap:.45});hollow(o,sr,r,f*.62,t,.4);t+=r.in(.2,.26)}},st);
  it('hinge0','A hinge that has been oiled',3,.95,(o,sr,r)=>{add(o,shape(lp(white(r,sr*.6|0),sr,360),sr,[[0,0],[.3,1],[.6,0]]),0,.22);strike(o,sr,r,'wood',{f:125,at:.6,g:.5,touch:.002,tap:.15})},st);
  it('hinge1','A heavy door on a dry pivot',3,1.7,(o,sr,r)=>{add(o,groan(sr,r,.95,{f:r.in(170,200),from:24,to:52,body:[[1,.6],[1.9,.5],[3.3,.35],[6.2,.15]],die:.022}),0,.8);strike(o,sr,r,'wood',{f:88,at:1.08,g:1,touch:.002,tap:.25});thud(o,sr,r,1.08,1,58,.14)},st);
  it('hinge2','A small hinge that squeals',3,.85,(o,sr,r)=>add(o,groan(sr,r,.7,{f:r.in(1050,1250),from:190,to:300,body:[[1,.5],[2.02,.4],[3.1,.25],[4.4,.1]],die:.006,jog:.02}),0,.8),st);
  it('hand','A palm along plaster',6,.75,(o,sr,r)=>{palm(o,sr,r,.004,.35,700);add(o,rub(sr,r,.66,{lo:r.in(1300,1700),hi:r.in(3300,4200),thread:.006,rough:.6}),.02*sr,.8)},st);
  it('handdeep','A palm along a cut letter in stone',4,.95,(o,sr,r)=>{palm(o,sr,r,.004,.4,600);add(o,rub(sr,r,.4,{lo:1100,hi:3000,thread:.006}),.02*sr,.8);add(o,rub(sr,r,.45,{lo:620,hi:1900,thread:.009}),.38*sr,.9);ring(o,sr,[[r.in(300,380),.2,.03]],.4,.7,.002)},st);
  it('logs','Logs laid on logs',5,1.0,(o,sr,r)=>{let t=.004;for(let i=0,k=r.int(3,5);i<k;i++){strike(o,sr,r,'wood',{f:r.in(170,330),at:t,g:r.in(.5,1),touch:.0006,tap:.4});t+=r.in(.05,.17)}grains(o,sr,r,{from:.05,to:.75,count:120,f:[1000,5000],t:[.001,.005],g:.2,skew:3,env:u=>1-u})},st);
  it('toss','Grain and chaff leave the basket',5,1.0,(o,sr,r)=>{grains(o,sr,r,{from:.0,to:.42,count:900,f:[2200,8500],t:[.0006,.002],g:.35,skew:2.5,env:u=>Math.sin(Math.PI*u)**.7});grains(o,sr,r,{from:.4,to:.9,count:700,f:[1300,5200],t:[.0008,.003],g:.5,skew:2.8,env:u=>Math.exp(-u*3)*Math.min(1,u*8)});add(o,rub(sr,r,.5,{lo:3000,hi:7000}),0,.2)},st);
  it('gust','A gust goes by',4,3.0,(o,sr,r)=>{const n=o.length,x=pink(r,n),a=r.in(480,720),y=filter(x,sr,'bp',i=>a*(1+1.1*Math.sin(Math.PI*i/n)**2),.8),z=bp(white(r,n),sr,3200,.6),d=drift(r,n,sr*.12,false);for(let i=0;i<n;i++)o[i]=(y[i]*1.4+z[i]*.06)*(1+.35*d[i])*Math.sin(Math.PI*(i/n)**.8)**1.7},{...st,out:.3,in:.2});
  it('bucket','A bucket goes under',4,1.2,(o,sr,r)=>{thud(o,sr,r,.004,.6,r.in(95,130),.08);rush(o,sr,r,{at:.01,len:.42,from:500,to:1600,g:.6,many:14});for(let i=0;i<9;i++)bubble(o,sr,{at:.25+i*.075+r.in(0,.02),f:r.in(170,260)*(1+i*.07),rise:.35,t:r.in(.07,.12),g:.45*(1-i*.06)});drops(o,sr,r,.8,1.12,5,.14)},st);
  it('pour-in','Poured into a jar until it is full',3,1.8,(o,sr,r)=>{const n=o.length,w=white(r,n),f=i=>330*Math.pow(2.5,i/n);add(o,filter(w,sr,'bp',f,6),0,.7);add(o,filter(w,sr,'bp',i=>f(i)*2.7,5),0,.35);for(let i=0;i<230;i++){const t=r()*1.6;bubble(o,sr,{at:t,f:r.in(.9,3)*f(t*sr)*1.3,rise:r.in(0,.4),t:r.in(.01,.045),g:.2*r()**2})}shape(o,sr,[[0,0],[.08,1],[1.4,1],[1.8,0]])},st);
  it('slop','Water slops over a rim',6,.55,(o,sr,r)=>{rush(o,sr,r,{at:.004,len:.26,from:420,to:1500,g:.8,many:10,rise:.12});drops(o,sr,r,.2,.48,6,.2)},st);
  it('squelch','Feet in must or mud',8,.42,(o,sr,r)=>{rush(o,sr,r,{at:.004,len:.17,from:260,to:760,g:.8,many:8,f:[180,620],rise:.2});for(let i=0;i<r.int(4,9);i++){const at=r.in(.1,.32);bubble(o,sr,{at,f:r.in(240,900),rise:r.in(.5,1.4),t:r.in(.012,.03),g:r.in(.2,.6)})}grains(o,sr,r,{from:.12,to:.34,count:36,f:[700,2600],t:[.001,.004],g:.35,skew:2.4,env:u=>1-u})},st);
  it('snap','A dry stick breaks',6,.45,(o,sr,r)=>{for(let i=0,t=.003,k=r.int(2,4);i<k;i++){strike(o,sr,r,'wood',{f:r.in(620,1100),at:t,g:i===k-1?1:.4,touch:.00012,most:.03,tap:.9});t+=r.in(.006,.03)}grains(o,sr,r,{from:.02,to:.34,count:46,f:[1500,7000],t:[.0008,.004],g:.4,skew:3,env:u=>(1-u)**2})},st);
  it('vent','A clay lid, and the fire takes breath',4,1.0,(o,sr,r)=>{strike(o,sr,r,'clay',{f:r.in(330,420),g:.7,touch:.0007,most:.1,tap:.4});hollow(o,sr,r,95,.003,.8);add(o,rub(sr,r,.16,{lo:700,hi:2100,thread:.004}),.01*sr,.5);add(o,shape(lp(pink(r,sr*.85|0),sr,300),sr,[[0,0],[.25,1],[.85,0]]),.08*sr,.9)},st);
  // ---- the trades ----
  it('tick','A chisel, set and tapped',8,.16,(o,sr,r)=>{strike(o,sr,r,'stone',{f:r.in(1900,2500),g:.6,touch:.0001,tap:.5});strike(o,sr,r,'bronze',{f:r.in(2700,3300),g:.22,touch:.0001,most:.05,tap:0});strike(o,sr,r,'wood',{f:r.in(380,470),g:.35,touch:.0008,tap:0})},st);
  it('chip','A chip flies off',6,.42,(o,sr,r)=>{strike(o,sr,r,'stone',{f:r.in(1100,1600),g:1,touch:.00015,tap:.8});strike(o,sr,r,'wood',{f:r.in(330,400),g:.5,touch:.0008,tap:.2});let t=r.in(.1,.16),g=.35;for(let i=0;i<4;i++){strike(o,sr,r,'stone',{f:r.in(2600,4200),at:t,g,touch:.00006,tap:.3});t+=r.in(.02,.07);g*=.6}grains(o,sr,r,{from:.01,to:.3,count:40,f:[2400,8000],t:[.0008,.003],g:.3,skew:3,env:u=>1-u})},st);
  it('beaten-bronze','A hammer on a bronze bowl',7,.95,(o,sr,r)=>{const f=560;strike(o,sr,r,'bronze',{f,g:.7,touch:.00012,most:.42,spread:.006,tap:.4});strike(o,sr,r,'wood',{f:170,g:.5,touch:.001,tap:0})},{...st,out:.15});
  it('dull','A blow that does not ring',5,.3,(o,sr,r)=>{strike(o,sr,r,'cracked',{f:r.in(240,300),g:.8,touch:.0006,tap:.4});thud(o,sr,r,.002,.6,100,.06)},st);
  it('quench','Hot bronze into water',3,1.7,(o,sr,r)=>{const n=o.length,w=white(r,n),d=drift(r,n,sr*.007,false),x=add(filter(w,sr,'bp',i=>4300-1500*i/n,.6),bp(w,sr,7600,.7),0,.5);for(let i=0;i<n;i++){const t=i/sr;o[i]=x[i]*(.5+.5*Math.abs(d[i]))*Math.min(1,t*60)*Math.exp(-t*2.6)}rush(o,sr,r,{at:0,len:.5,from:500,to:1300,g:.35,many:24});for(let i=0;i<90;i++)bubble(o,sr,{at:1.3*r()**1.5,f:r.in(500,2600),rise:.3,t:r.in(.008,.02),g:.2*r()})},{...st,out:.2});
  it('oar-off','An oar misses the water',4,.8,(o,sr,r)=>{strike(o,sr,r,'wood',{f:r.in(210,270),g:1,touch:.0007,tap:.4});strike(o,sr,r,'wood',{f:r.in(260,330),at:.07,g:.5,touch:.0007,tap:.4});rush(o,sr,r,{at:.05,len:.4,from:700,to:2300,g:.4,many:12});drops(o,sr,r,.35,.7,6,.15)},st);
  it('sack','A sack set down',5,.5,(o,sr,r)=>{thud(o,sr,r,.004,1.1,r.in(62,78),.11);add(o,cloth(sr,r,.2,.7),.0,.8);grains(o,sr,r,{from:.01,to:.36,count:600,f:[900,3800],t:[.0008,.003],g:.3,skew:2.6,env:u=>Math.exp(-u*4)})},st);
  it('grain','Grain runs out of a measure',4,1.25,(o,sr,r)=>{grains(o,sr,r,{from:.0,to:1.1,count:3600,f:[1100,6200],t:[.0006,.0024],g:.5,skew:2.6,env:u=>Math.min(1,u*9)*(1-u)**.7});add(o,rub(sr,r,1.1,{lo:2100,hi:5200,thread:.002,rough:.7}),0,.22)},st);
  it('green-wood','Green wood on a fire',3,1.9,(o,sr,r)=>{add(o,rub(sr,r,1.8,{lo:2700,hi:5600,thread:.003,rough:.8}),0,.45);add(o,shape(lp(pink(r,sr*1.8|0),sr,330),sr,[[0,0],[.5,1],[1.8,0]]),0,.5);for(let i=0;i<r.int(5,9);i++){const t=r.in(.1,1.6);ring(o,sr,[[r.in(700,2200),1,.008],[r.in(3000,6000),.4,.003]],t,r.in(.4,1));add(o,hit(white(r,160),sr,.0002,.003),t*sr,.6)}},st);
  it('crack','A pot cracks in the kiln',4,.5,(o,sr,r)=>{strike(o,sr,r,'cracked',{f:r.in(480,700),g:1,touch:.0001,tap:1});strike(o,sr,r,'clay',{f:r.in(900,1300),at:.004,g:.5,touch:.0001,most:.08,tap:.3});hollow(o,sr,r,130,.004,.4)},st);
  it('cut-clay','A thread drawn through clay',5,.65,(o,sr,r)=>add(o,rub(sr,r,.55,{lo:r.in(520,700),hi:r.in(1500,2000),thread:.004,rough:.75}),0,1),st);
  it('brush','A brush on clay',6,.42,(o,sr,r)=>add(o,rub(sr,r,r.in(.24,.38),{lo:r.in(2300,3000),hi:r.in(5000,6200),thread:.007,rough:.45}),0,1),st);
it('axe','An axe in a tree trunk',6,.8,(o,sr,r)=>{strike(o,sr,r,'wood',{f:r.in(290,350),g:1,touch:.0009,tap:.5});thud(o,sr,r,.002,.5,120,.05);add(o,rub(sr,r,.09,{lo:1200,hi:4200,thread:.004}),.012*sr,.18);if(r()<.7)strike(o,sr,r,'wood',{f:r.in(900,1500),at:r.in(.16,.28),g:.07,touch:.001,tap:.2})},st);
  it('weft','The sword beats the weft up',6,.5,(o,sr,r)=>{add(o,rub(sr,r,.12,{lo:1700,hi:4200,thread:.003}),0,.3);strike(o,sr,r,'wood',{f:r.in(210,260),at:.13,g:.9,touch:.0014,tap:.25});thud(o,sr,r,.13,.45,96,.05);for(let i=0;i<r.int(3,7);i++)strike(o,sr,r,'clay',{f:r.in(900,1700),at:.17+.22*r()**1.4,g:r.in(.06,.22),touch:.0003,most:.05,tap:.2})},st);
  it('loaf','A loaf turned on the board',5,.36,(o,sr,r)=>{for(let i=0,t=.004;i<r.int(2,3);i++){add(o,hit(lp(white(r,sr*.08|0),sr,r.in(420,700)),sr,.003,.035),t*sr,r.in(.6,1));t+=r.in(.06,.1)}grains(o,sr,r,{from:.0,to:.28,count:60,f:[1600,6000],t:[.0006,.002],g:.25,skew:3})},st);
  it('peel','The peel slides over the oven floor',4,.55,(o,sr,r)=>{add(o,rub(sr,r,.42,{lo:r.in(800,1100),hi:r.in(2400,3000),thread:.005,rough:.6}),0,.9);strike(o,sr,r,'wood',{f:r.in(260,320),at:.4,g:.35,touch:.0008,tap:.3})},st);
  // ---- people's bodies ----
  const bo={kind:'Bodies'};
  it('stamp','A bare foot stamps',7,.32,(o,sr,r)=>{thud(o,sr,r,.003,1.2,r.in(70,88),.08);palm(o,sr,r,.003,.6,620);grains(o,sr,r,{from:.0,to:.12,count:50,f:[1200,5000],t:[.001,.003],g:.25,skew:3})},bo);
  it('clap','Two hands',9,.2,(o,sr,r)=>{const f=r.in(950,1500);for(let i=0,t=.002;i<3;i++){add(o,hit(bp(white(r,sr*.05|0),sr,f*(1+i*.12),.9),sr,.0004,i===2?.028:.006),t*sr,i===2?1:.5);t+=r.in(.003,.006)}add(o,hit(bp(white(r,sr*.03|0),sr,3600,.8),sr,.0003,.008),.002*sr,.45)},bo);
  it('drink','A swallow',4,.5,(o,sr,r)=>{for(let i=0,t=.02;i<r.int(1,2);i++){bubble(o,sr,{at:t,f:r.in(250,320),rise:-.32,t:.06,g:.8});add(o,hit(lp(white(r,sr*.04|0),sr,700),sr,.003,.02),t*sr,.3);t+=.24}},bo);
  it('grip','A hand takes hold of stone',7,.36,(o,sr,r)=>{palm(o,sr,r,.004,1,r.in(700,1000));add(o,rub(sr,r,.16,{lo:1300,hi:3500,thread:.004,rough:.8}),r.in(.03,.07)*sr,.4);grains(o,sr,r,{from:.03,to:.3,count:36,f:[1700,6500],t:[.0008,.004],g:.25,skew:3,env:u=>1-u})},bo);
  it('scuff','A sole finds a hold on a wall',7,.45,(o,sr,r)=>{add(o,rub(sr,r,r.in(.12,.24),{lo:r.in(900,1300),hi:r.in(2600,3600),thread:.003,rough:.85}),0,.9);palm(o,sr,r,r.in(.1,.18),.6,1100);grains(o,sr,r,{from:.05,to:.4,count:70,f:[1500,6500],t:[.0008,.004],g:.4,skew:3,env:u=>(1-u)**1.5})},bo);
  it('jostle','Two people brush past each other',7,.5,(o,sr,r)=>{thud(o,sr,r,.012,.65,r.in(88,120),.05);add(o,cloth(sr,r,r.in(.24,.38)),0,1);add(o,hit(lp(white(r,sr*.06|0),sr,620),sr,.004,.035),.012*sr,.7);if(r()<.5)add(o,puff(sr,r,.16,.4),.05*sr,.3)},bo);
  it('gasp','Up for air',4,1.4,(o,sr,r)=>{add(o,puff(sr,r,.42,.9,true),0,1);add(o,puff(sr,r,.6,.7),.55*sr,.8);drops(o,sr,r,.05,.9,8,.1)},bo);
  // ---- water and a body in it ----
  const wa={kind:'In the water'};
  it('splash','Into the water',5,1.7,(o,sr,r)=>{thud(o,sr,r,.004,1.1,r.in(70,95),.12);rush(o,sr,r,{at:.0,len:.75,from:600,to:3000,g:1,many:46,f:[240,1900],rise:.06});rush(o,sr,r,{at:.16,len:.9,from:380,to:1200,g:.55,many:26,f:[180,900]});drops(o,sr,r,.35,1.5,26,.16)},{...wa,out:.2});
  it('wade','A leg pushed through water',9,1.0,(o,sr,r)=>{rush(o,sr,r,{at:0,len:r.in(.55,.75),from:r.in(300,420),to:r.in(1100,1700),g:.8,many:18,f:[260,1300],rise:.35});drops(o,sr,r,.4,.92,r.int(4,10),.13)},{...wa,out:.1});
  it('stroke-water','An arm stroke, swimming',8,1.35,(o,sr,r)=>{rush(o,sr,r,{at:0,len:.26,from:700,to:2600,g:.55,many:8,f:[600,2200],rise:.12});rush(o,sr,r,{at:.14,len:r.in(.7,.95),from:260,to:r.in(820,1150),g:.8,many:28,f:[190,880],rise:.4});drops(o,sr,r,.75,1.28,r.int(6,12),.15)},{...wa,out:.12});
  // ---- jars ----
  const ja={kind:'Jars'};
  it('jar-rock','A jar rocks on its foot',6,1.0,(o,sr,r)=>{const f=r.in(360,560);let t=.004,g=.7,gap=r.in(.2,.27);for(let i=0;i<r.int(4,7)&&t<.92;i++){strike(o,sr,r,'clay',{f:f*(1+r.g()*.008),at:t,g:g*r.in(.7,1),touch:.0005,most:.13,spread:.004,tap:.35});hollow(o,sr,r,f*.31,t,g*.6);t+=gap;gap*=r.in(.76,.86);g*=r.in(.7,.85)}},ja);
  it('jar-fall','A jar goes over and stays whole',5,1.3,(o,sr,r)=>{const f=r.in(300,430);strike(o,sr,r,'clay',{f,g:1,touch:.0004,most:.22,tap:.6});hollow(o,sr,r,f*.33,.003,1);thud(o,sr,r,.003,.7,82,.09);let t=.13,g=.5,gap=.15;for(let i=0;i<4;i++){strike(o,sr,r,'clay',{f:f*(1+r.g()*.02),at:t,g,touch:.0006,most:.14,tap:.4});hollow(o,sr,r,f*.33,t,g*.7);t+=gap;gap*=.8;g*=.6}add(o,rub(sr,r,.6,{lo:900,hi:2600,thread:.01,rough:.8}),.3*sr,.16)},ja);
  it('jar-roll','A jar rolls on stone',5,2.2,(o,sr,r)=>{const f=r.in(280,400),n=o.length;let t=.0,v=r.in(9,12);while(t<1.95){const u=t/2.0,g=(1-u)**.8*r.in(.12,.5);strike(o,sr,r,'clay',{f:f*(1+r.g()*.02),at:t,g,touch:.0008,most:.09,tap:.3});if(r()<.5)hollow(o,sr,r,f*.33,t,g);t+=1/(v*(1-u*.7))*r.in(.35,1.4)}const x=add(bp(white(r,n),sr,f*1.6,1.2),bp(white(r,n),sr,1900,.7),0,.35);for(let i=0;i<n;i++){const t=i/sr;x[i]*=(1-Math.min(1,t/2.05))**1.1*Math.min(1,t*14)*(.6+.4*Math.sin(TAU*(3.1*t-.55*t*t)))}add(o,x,0,.35)},{...ja,out:.1});
  const smash=(o,sr,r,big)=>{const [a,b]=big?jarNote.large:jarNote.small,f=r.in(a,b);
    strike(o,sr,r,'cracked',{f,g:1,touch:.0002,tap:1});strike(o,sr,r,'clay',{f:f*1.9,at:.003,g:.6,touch:.0001,most:.09,tap:.5});hollow(o,sr,r,f*(big?.4:.3),.003,big?1.3:.6);if(big)thud(o,sr,r,.003,1.2,64,.13);
    add(o,hit(bp(white(r,sr*.2|0),sr,big?1500:2600,.5),sr,.0006,big?.07:.045),.002*sr,1.1);shards(o,sr,r,{at:.02,len:big?1.25:.75,many:big?48:26,f:big?[650,3600]:[1500,6200],g:big?.55:.6});return o};
  it('jar-break-small','A cup or small jug breaks',6,1.15,(o,sr,r)=>smash(o,sr,r,false),{...ja,out:.15});
  it('jar-break-large','A great jar breaks',5,1.9,(o,sr,r)=>smash(o,sr,r,true),{...ja,out:.2});
  // ---- the gate, the watch ----
  const ga={kind:'Gates and the watch'};
  it('gate-groan','The gate leaves come round',2,6.4,(o,sr,r)=>{for(let i=0;i<4;i++){const l=r.in(1.1,1.7);add(o,groan(sr,r,l,{f:r.in(150,215),from:r.in(17,24),to:r.in(34,52),body:[[1,.6],[1.7,.7],[3.1,.55],[5.6,.4],[9.3,.22]],die:.045}),(.1+i*1.35+r.in(0,.3))*sr,r.in(.6,1))}const n=o.length,x=lp(pink(r,n),sr,150);for(let i=0;i<n;i++)o[i]+=x[i]*.28*Math.sin(Math.PI*i/n)**.7;grains(o,sr,r,{from:.2,to:5.8,count:260,f:[700,3600],t:[.001,.006],g:.2,skew:3.5})},{...ga,out:.5,low:75});
  it('gate-shut','The leaves meet and the bar drops',3,2.4,(o,sr,r)=>{thud(o,sr,r,.004,1.4,46,.26);strike(o,sr,r,'wood',{f:r.in(74,84),g:1.1,touch:.0025,most:.35,tap:.3});strike(o,sr,r,'wood',{f:r.in(74,84),at:.11,g:.4,touch:.0025,most:.3,tap:.3});strike(o,sr,r,'wood',{f:r.in(128,150),at:1.05,g:.9,touch:.0012,most:.2,tap:.4});thud(o,sr,r,1.05,.7,66,.12);strike(o,sr,r,'bronze',{f:r.in(520,640),at:1.09,g:.2,touch:.0003,most:.25,tap:.2});strike(o,sr,r,'wood',{f:150,at:1.2,g:.35,touch:.0012,tap:.3})},{...ga,low:30,out:.2});
  return {};
}
export {puff,cloth as woolRub};
