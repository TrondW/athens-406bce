// Throwing a pot. One hand on the wall: up and down it climbs, left and right
// it draws the clay in or lets it out. The clay is only so much: what goes
// into the belly is missing from the wall. The shapes are Attic ones, simplified.
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,line,smooth,word,ease,under} from './art.js';
import {SILVER,shape,strokes,boxed} from '../../works-art/brush.js';
import {figure,blend,reachIn} from '../../works-art/figure.js';
import {openJar,stool,pole} from '../../works-art/things.js';
const CLAY='#cb8a68'; // wet, on the wheel
const N=64,FOOT=492,TALL=390; // rows of the wall, where it stands, how many units 1 is
// Half widths at heights from the foot (0) to the lip (1), as a share of TALL.
export const pots={
  skyphos:{name:'A skyphos',plain:'a deep cup',h:.40,clay:.115,at:[[0,.17],[.15,.215],[.45,.27],[.8,.29],[1,.285]],gives:'cup'},
  lekythos:{name:'A lekythos',plain:'an oil flask',h:.80,clay:.150,at:[[0,.14],[.1,.17],[.35,.185],[.62,.185],[.74,.12],[.80,.06],[.9,.058],[1,.105]],gives:'flask'},
  hydria:{name:'A hydria',plain:'a water jar',h:.93,clay:.235,at:[[0,.12],[.16,.19],[.4,.27],[.6,.285],[.72,.20],[.79,.105],[.9,.095],[1,.17]],gives:'jar'},
};
const wide=(p,v)=>{const a=p.at;for(let i=1;i<a.length;i++)if(v<=a[i][0]){const t=(v-a[i-1][0])/(a[i][0]-a[i-1][0]),s=t*t*(3-2*t);return mix(a[i-1][1],a[i][1],s)}return a.at(-1)[1]};
export default class Wheel extends Craft{
  static title='Throwing a pot';static trade='At the wheel';static skill='clay';
  static how='The boy turns the wheel. He has only the wall between his fingers. At the lip, going up lifts the clay with it. The white line is the pot that was asked for.';
  static keys=[[['up','down'],'Hand up, Hand down'],[['left','right'],'In, Out'],['act','Wet the hands'],['alt','Cut it off']];
  static open='Pull it up first. You can shape it after that.';
  setup(){
    this.kind=pots[this.opts.kind]?this.opts.kind:'skyphos';this.pot=pots[this.kind];this.h=.15;this.y=.13;this.r=new Float32Array(N+1).fill(.17);for(let i=0;i<=N;i++)this.r[i]=.205-.05*(i/N)**3;
    this.wet=1;this.wobble=0;this.turn=0;this.time=0;this.press0=0;this.hum=this.loop({low:190,q:.9});this.slip=this.loop({low:1500,q:2.4,pink:false});
  }
  go(){this.hum.set(.10)}
  /** The half width of the wall at a height, in shares of TALL. */
  at(y){const u=clamp(y/this.h)*N,i=Math.min(N-1,Math.floor(u));return mix(this.r[i],this.r[i+1],u-i)}
  want(y){return wide(this.pot,clamp(y/this.pot.h))}
  get thick(){let s=0;for(const v of this.r)s+=v;return this.pot.clay/(this.h*(s/(N+1))*TAU)}
  /** How much wall there is for the clay, against the pot that was asked for: 1 is as it should be. */
  get full(){let s=0;for(let i=0;i<=20;i++)s+=wide(this.pot,i/20);return this.thick/(this.pot.clay/(this.pot.h*(s/21)*TAU))}
  tick(dt){
    this.time+=dt;const f=this.pot,slow=this.calm?.8:1,tx=this.ptr.down?clamp((this.ptr.x-this.fingerX())/60,-1,1):this.ax||(+this.on('right')-+this.on('left')),ty=this.ptr.down?clamp((FOOT-this.ptr.y-this.y*TALL)/40,-1,1):-(this.ay||0)||(+this.on('up')-+this.on('down'));
    this.vx=this.near(this.vx??0,tx,22,dt);this.vy=this.near(this.vy??0,ty,22,dt);const dx=Math.abs(this.vx)<.02?0:this.vx,dy=Math.abs(this.vy)<.02?0:this.vy;
    const lip=this.y>this.h-.022,dry=clamp((.32-this.wet)/.32);
    if(dy>0&&lip&&this.h<1.02){const by=.068*slow*dy*dt*clamp((this.full-.45)/.3,0,1);this._lift(by);this.y=this.h-.004}
    else this.y=clamp(this.y+.30*slow*dy*dt,.012,this.h-.004);
    if(dx){const reach=.055+.02*(1-this.y),by=.165*slow*dx*dt*(1-.6*dry);for(let i=0;i<=N;i++){const d=(i/N*this.h-this.y)/reach;if(Math.abs(d)<3)this.r[i]=clamp(this.r[i]+by*Math.exp(-d*d),.035,.36)}this.dent=1}
    this.wet=Math.max(0,this.wet-dt*(dx||dy?.030:.012)*(this.calm?.5:1));
    const strain=(dx||dy?dry*.16:0)+clamp((.80-this.full)/.25)*.22;this.wobble=clamp(this.wobble+(strain-.035)*dt*(this.calm?.6:1),0,1);
    this.dent=Math.max(0,(this.dent??0)-dt*2);this.turn+=dt*9;this.slip.set(dx||dy?.03+.04*dry:0,1300+900*this.y);
    if(this.calm===false&&this.time>95)return this.cutOff();
    if(dry>.2)this.mutter('It’s sticking to his fingers. His hands are too dry.',5);
    else if(this.full<.82)this.mutter('It’s getting very thin there.',5);
    else if(this.h<f.h-.05&&this.time>7)this.mutter('Higher! Take the lip up with you.',7);
    else if(this.time>4){const w=this.worst();if(this.h>f.h+.06)this.mutter('That’s too tall. Press the lip down a bit.',6);else if(w.by>.028)this.mutter((w.y>this.h*.66?'Up at the top: ':w.y<this.h*.3?'Down by the foot: ':'In the middle: ')+(w.sign>0?'let it out.':'draw it in.'),6);else this.mutter('That’s it. Don’t touch it any more, just cut it off.',6)}
    if(dy<0&&lip&&dx===0&&this.h>f.h+.02&&this.on('down')){this._lift(-.07*dt);this.y=this.h-.004}
  }
  _lift(by){const old=this.h,now=old+by,was=Float32Array.from(this.r);this.h=now;for(let i=0;i<=N;i++){const y=i/N*now;const u=clamp(y/old)*N,k=Math.min(N-1,Math.floor(u));this.r[i]=mix(was[k],was[k+1],u-k)}}
  worst(){let by=0,y=0,sign=1;for(let i=0;i<=N;i++){const v=i/N*this.h,d=this.want(v*this.pot.h/this.h)-this.r[i];if(Math.abs(d)>by){by=Math.abs(d);y=v;sign=Math.sign(d)}}return {by,y,sign}}
  off_(){let e=0;for(let i=0;i<=N;i++){const y=i/N*this.pot.h;e+=y<=this.h+.001?Math.abs(this.at(y)-this.want(y)):.1}return e/(N+1)}
  press(n){if(n==='act'){this.wet=1;this.sound('dip');this.dipped=this.t}else if(n==='alt'){if(this.h<.24)return this.say('That’s still just a lump.');this.cutOff()}}
  cutOff(){
    this.sound('cut');const e=this.off_()/.05,tall=Math.abs(this.h-this.pot.h)/.14;
    this.finish(clamp(1.12-.52*e*this.tight-.30*tall-.45*this.wobble),{kind:this.kind,gives:this.pot.gives});
  }
  get tight(){return this.calm?.7:1+.06*this.level}
  verdict(s){return s>.86?'He walks all the way round it. “I’d put my own name on that,” he says.':s>.66?'“That’s a good pot,” he says. “I can sell that.”':s>.4?'“It’s a bit crooked,” he says. “It’ll pour, but watch your feet.”':'“Well, it’s a pot,” he says. “I think. The dog can have it.”'}
  fingerX(){return this.at(this.y)*TALL}

  // ---- the picture ----
  paint(g){
    const F=this.bands(g),done=this.stage==='show'?ease(this.shown/2.4):0,busy=this.stage!=='show';
    this._shelf(g);
    // the wheel from the side: a heavy disc on its pivot, and the boy who turns it
    if(this.wide&&F-FOOT<130){const r=Math.sin(this.turn*.45);figure(g,-296,F,262,blend('squat','reach',.16+.05*r),{head:'boy',handN:'flat',handF:'flat',reach:{near:[-176+7*r,FOOT+14],far:[-170-5*r,FOOT+6]}})}
    shape(g,[[-16,FOOT+16,1],[16,FOOT+16,1],[19,F-22],[54,F,1],[-54,F,1],[-19,F-22]],C.stone,C.ink,2);strokes(g,[[[[-8,FOOT+22],[-9,F-26]],2],[[[7,FOOT+22],[8,F-26]],2]],C.thin);
    shape(g,[[-170,FOOT+1,1],[170,FOOT+1,1],[178,FOOT+10],[170,FOOT+20,1],[-170,FOOT+20,1],[-178,FOOT+10]],C.wood,C.ink,2.2);
    const T=[];for(let i=0;i<13;i++){const a=this.turn*.45+i*TAU/13,q=Math.sin(a);if(q>.05)T.push([[[Math.cos(a)*174,FOOT+5],[Math.cos(a)*175,FOOT+17]],3.4*q,.9,.9])}strokes(g,T,C.ink);
    this._pot(g,done);
    if(!done){this._line(g);this._hand(g)}
    if(busy){ // the water bowl tells how wet the hands are
      const x=this.wide?-424:-232,y=this.wide?F-74:FOOT-2;if(this.wide)stool(g,x,F,110,74);else pole(g,[x-66,y+5],[x+66,y+5],9,9,SILVER,C.wood,1.6);
      openJar(g,x,y,44,'bowl',.10+.72*this.wet,{wet:true,c:C.sea,wall:6});word(g,this.wet>.32?'wet hands':'dry hands',x,y-66,{size:17,c:this.wet>.32?C.dim:C.pale})}
  }
  _shelf(g){
    // The kind of pot, finished, as it stands on the shelf.
    if(!this.wide)return;const x=404,y=250,k=.42;pole(g,[320,y+7],[490,y+7],9,9,SILVER,C.wood,1.6);g.save();g.translate(x,y);g.scale(k,k);
    this._outline(g,this.pot.h,v=>wide(this.pot,v),0);g.fillStyle=C.glaze;g.fill();g.strokeStyle=C.clay;g.lineWidth=5;g.stroke();this._parts(g,this.pot.h,v=>wide(this.pot,v),0,1,C.glaze,C.clay);
    const W=v=>wide(this.pot,v)*TALL,Y=v=>-v*this.pot.h*TALL,B=[];for(const v of [.30,.34,.62,.66])B.push([[[-W(v)+4,Y(v)],[0,Y(v)+5],[W(v)-4,Y(v)]],5,.9,.9]);strokes(g,B,C.clay);
    g.restore();word(g,this.pot.name.replace(/^An? /,''),x,y+34,{size:19});word(g,this.pot.plain.replace(/^an? /,''),x,y+34+under(22),{size:16,c:C.dim});
  }
  _outline(g,h,w,y0=FOOT){g.beginPath();for(let i=0;i<=40;i++)g[i?'lineTo':'moveTo'](-w(i/40)*TALL,y0-i/40*h*TALL);for(let i=40;i>=0;i--)g.lineTo(w(i/40)*TALL,y0-i/40*h*TALL);g.closePath()}
  _parts(g,h,w,y0,k,c,edge){ // foot and handles, put on when it is leather-hard
    const X=v=>w(v)*TALL,Y=v=>y0-v*h*TALL,handle=(pts)=>{line(g,smooth(pts,8),13*k,edge);line(g,smooth(pts,8),9*k,c)};
    if(this.kind==='skyphos')for(const s of [-1,1])handle([[s*X(.9),Y(.93)],[s*(X(.9)+46*k),Y(1.0)],[s*(X(.8)+44*k),Y(.72)],[s*X(.7),Y(.7)]]);
    if(this.kind==='lekythos')handle([[X(.93)-4,Y(.95)],[X(.93)+42*k,Y(.93)],[X(.72)-6,Y(.74)]]);
    if(this.kind==='hydria'){for(const s of [-1,1])handle([[s*X(.55),Y(.60)],[s*(X(.55)+42*k),Y(.66)],[s*(X(.5)+40*k),Y(.52)],[s*X(.47),Y(.48)]]);handle([[X(.95),Y(.96)],[X(.95)+58*k,Y(.93)],[X(.72)+30*k,Y(.76)],[X(.70)-8,Y(.70)]])}
    g.beginPath();const f=X(0);g.moveTo(-f*1.12,Y(0)+10*k);g.lineTo(-f*.92,Y(0)-4);g.lineTo(f*.92,Y(0)-4);g.lineTo(f*1.12,Y(0)+10*k);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=edge;g.lineWidth=2;g.stroke();
  }
  // The pot that was asked for: a broken white line, edged, so that it is seen on the clay as well.
  _line(g){
    const p=this.pot,b=p.at.at(-1)[1]*TALL,y=FOOT-p.h*TALL,L=[];for(const s of [-1,1]){const pts=[];for(let i=0;i<=40;i++)pts.push([s*wide(p,i/40)*TALL,FOOT-i/40*p.h*TALL]);L.push(pts,[[s*(b+8),y],[s*(b+30),y]])}
    for(const [w,c] of [[5.6,C.ink],[3,'#ffffff']]){g.setLineDash([9,8]);for(const l of L)line(g,l,w,c);g.setLineDash([])}
  }
  _pot(g,done){
    const H=this.h*TALL,sway=this.wobble*9*(1-done),w=v=>{const u=clamp(v)*N,i=Math.min(N-1,Math.floor(u));return mix(this.r[i],this.r[i+1],u-i)},tilt=y=>Math.sin(this.turn+y*.02)*sway*(y/200),half=v=>w(v)*TALL,P=[],Q=[];
    for(let i=0;i<=48;i++){const y=i/48*H,b=half(i/48),t=tilt(y);P.push([t-b,FOOT-y]);Q.push([t+b,FOOT-y])}
    g.beginPath();P.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));for(let i=Q.length-1;i>=0;i--)g.lineTo(...Q[i]);g.closePath();g.fillStyle=boxed(g,-half(.5),FOOT-H,2*half(.5),H,CLAY);g.fill();g.save();g.clip();
    // what the fingers leave: rings that climb while it turns; diluted glaze on the side away from the light
    const n=Math.max(4,Math.round(H/22)),o=done||this.still?0:this.turn*.045%1,R=[];for(let i=0;i<=n;i++){const v=(i+o)/n,b=half(v),y=FOOT-v*H,t=tilt(v*H);if(v<1)R.push([[[t-b,y],[t-b*.4,y+b*.085],[t+b*.4,y+b*.085],[t+b,y]],i%2?1.7:2.6,.6,.6])}strokes(g,R,'#94573a');
    strokes(g,[[Q.filter((_,i)=>i%6===0).map(([x,y],i)=>[x-half(i/8)*.20,y]),Math.max(5,half(.5)*.16),.4,.4]],'#a5664a');
    if(!done&&this.wet>.3){g.globalAlpha=clamp((this.wet-.3)*1.6);strokes(g,[.62,.50].map((q,j)=>[P.filter((_,i)=>i>8+j*9&&i<30+j*9&&i%5===0).map(([x,y])=>[x+(tilt(FOOT-y)-x)*(1-q),y]),4.4-j,.2,.2]),'#fbeee6');g.globalAlpha=1}g.restore();
    for(const l of [P,Q])line(g,l,2.6,C.ink);
    // the mouth, and how thick the wall is
    const b=half(1),x=tilt(H),t=clamp(this.thick*TALL*.36,3,13);g.beginPath();g.ellipse(x,FOOT-H,b,b*.13,0,0,TAU);g.fillStyle='#ecbb9c';g.fill();g.strokeStyle=C.ink;g.lineWidth=2.2;g.stroke();g.beginPath();g.ellipse(x,FOOT-H+.6,Math.max(2,b-t),Math.max(1,b*.13-t*.3),0,0,TAU);g.fillStyle=C.ink;g.fill();
    if(done>.25){ // what will become of it
      const k=ease((done-.25)/.75);g.globalAlpha=k;this._parts(g,this.h,w,FOOT,1,CLAY,C.ink);g.globalAlpha=1}
  }
  _hand(g){
    const y=FOOT-this.y*TALL,x=this.fingerX(),d=(this.dipped&&this.t-this.dipped<.35)?14:0,on=this.dent>0||this.on('up')||this.on('down')||this.on('left')||this.on('right');
    if(on)strokes(g,[[[[-x,y],[-x*.4,y+x*.10],[x*.4,y+x*.10],[x,y]],4.4,.5,.5]],C.ink);
    reachIn(g,x+1,y+d,5,'flat',Math.PI+(this.wide?Math.max(.16,Math.atan2(372-y,320-x)):.16),{flip:-1,cloth:C.sleeve,long:(this.W/2-x)/5*1.3+9});reachIn(g,-x-1,y+d+3,5,'flat',.60,{cloth:C.sleeve,long:(this.W/2-x)/5*1.25+12});
  }
}
