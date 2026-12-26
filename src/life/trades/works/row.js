// Rowing in time. Seen from the side, as on a sherd: five men on their
// cushions with their backs to where they are going, and he is the one in
// the middle. Hold while the blade is in the water, let go when it comes out.
import {Craft} from './craft.js';
import {C,clamp,mix,noise,ease,legible} from './art.js';
import {SILVER,shape,strokes,dot,rule,lay} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {pole,strap,sea,dolphin,pipes} from '../../works-art/things.js';
const PULL=.44;
export default class Row extends Craft{
  static title='An oar’s length of water';static trade='In the ship';static skill='sea';
  static how='Hold while the others pull, let go when they swing forward. The piper gives the beat, and the man with the staff changes it. He says so one stroke before.';
  static keys=[['act','Hold to pull, let go to swing']];
  static open='Don’t look at your oar. Look at the back in front of you.';
  setup(){
    // what the keleustes calls: strokes, seconds for one, words
    const s=this.calm?1.18:1,p=[[5,2.5,'Long and slow. In! And out!'],[6,2.15,'Together! Bit quicker now!'],[2,2.15,'Oars up! Let her run.','rest'],[6,1.9,'In again. Now.'],[8,1.55,'And now everything. Go!'],[3,2.3,'Easy! Easy now!']];
    if(this.level>1)p.splice(4,0,[2,1.9,'Hold! Oars up.','rest'],[4,1.7,'In.']);
    this.plan=p.flatMap(([n,sec,text,rest])=>Array.from({length:n},(_,i)=>({sec:sec*s,text:i?null:text,rest:!!rest})));
    this.i=0;this.u=-.9;this.pose=1;this.mine=1;this.marks=[];this.way=0;this.speed=.3;this.spray=[];this.first=true;this.stroke=this._fresh();
  }
  _fresh(){return {good:0,n:0,in:null,out:null}}
  go(){this.say(this.plan[0].text)}
  tick(dt){
    const s=this.plan[this.i],pull=this.on('act')||this.ptr.down;this.u+=dt/s.sec;
    if(this.u>=0&&!this.piped){this.piped=true;if(!s.rest){this.sound('pipe',this.i%2);this.beat=1}else this.sound('step')}
    const due=this.u>=0&&this.u<PULL&&!s.rest;
    if(this.u>=0){const slack=Math.max(.075,.11/s.sec)*this.ease;const edge=Math.min(Math.abs(this.u),Math.abs(this.u-PULL),Math.abs(this.u-1))<slack;if(!edge||pull===due){this.stroke.n+=dt;if(pull===due)this.stroke.good+=dt}
      if(pull&&!this.held){this.stroke.in=this.u;if(due)this.sound('oar');else if(this.u>PULL+slack&&this.u<1-slack){this.sound('off');this.clash=1}this._splash(due?1:.4)}if(!pull&&this.held)this.stroke.out=this.u}
    this.held=pull;this.beat=Math.max(0,(this.beat??0)-dt*3);this.clash=Math.max(0,(this.clash??0)-dt*2);
    // where the backs are: 0 stretched forward to the stern, 1 laid back
    const want=this.u<0?0:this.u<PULL?ease(this.u/PULL):s.rest?.5:1-ease((this.u-PULL)/(1-PULL));this.pose=this.u<0?mix(1,0,ease(this.u/.9+1)):want;
    const go=s.rest&&!pull?(.5-this.mine)*4:pull?1/(s.sec*PULL):-1/(s.sec*(1-PULL));this.swing=this.near(this.swing??0,go,26,dt);this.mine+=this.swing*dt;if(this.mine>1||this.mine<0){this.mine=clamp(this.mine);this.swing=0}
    const together=1-clamp(Math.abs(this.mine-this.pose)*2.2);this.speed+=((due?1.1:.62)*(.45+.55*together)*(2/s.sec)-this.speed)*dt*1.4;this.way+=this.speed*dt;
    if(this.u>=1){
      const q=clamp((this.stroke.good/Math.max(.01,this.stroke.n)-.45)/.5),never=!s.rest&&this.stroke.in===null&&!pull;this.marks.push(never?0:q);const last=this.marks.slice(-3).reduce((a,b)=>a+b,0)/Math.min(3,this.marks.length);
      this.u-=1;this.i++;this.piped=false;this.stroke=this._fresh();
      if(this.i>=this.plan.length){this.sound('off');return this.finish(this.marks.reduce((a,b)=>a+b,0)/this.marks.length,{strokes:this.marks.length})}
      const now=this.plan[this.i],next=this.plan[this.i+1];if(now.text)this.say(now.text);
      else if(next?.text&&next.rest)this.say('Listen now.');
      else if(q<.35&&!never)this.mutter(this.i%2?'His oar’s hit the one behind him.':'Somebody swears at him in Karian.',3);
      else if(never)this.mutter('Pull when they pull. Hold it right through the water.',3);
      else if(last>.86)this.mutter(['They’re all together now.','You can hear it’s right.','He isn’t even thinking about it.','She’s flying!'][this.i%4],7);
    }
  }
  _splash(k){for(let i=0;i<9*k;i++)this.spray.push({x:0,y:0,vx:(noise(this.t*7+i)-.5)*90,vy:-40-noise(this.t+i)*90,l:1})}
  verdict(s){return s>.88?'The man behind him hasn’t said a word all morning. “That was good, that,” he says.':s>.68?'“You’ll do,” says Phormis. “Lower bench. It’s hot down there, but you’ll do.”':s>.42?'“You were rowing all on your own!” says Phormis. “There are a hundred and seventy of you! Listen to the pipe!”':'“Did you hit the water at all?” says Phormis. “Because you hit everybody else.”'}
  paint(g){
    const F=this.bands(g),k=SILVER,L=this.L,R=this.R,wide=this.wide,gap=wide?150:132,H=wide?246:222,D=318,w0=D+152,roll=this.still?0:Math.sin(this.t*.9)*3,plan=this.plan[Math.min(this.i,this.plan.length-1)],rest=plan.rest,held=this.on('act')||this.ptr.down;
    // shore, far off, going by
    {const w=260,P=[];for(let i=0;i<9;i++){const x=((i*w+this.way*16)%(w*9)+w*9)%(w*9)-w*1.5-300;P.push([[[x-150,132],[x-70,112-noise(i)*24],[x,102-noise(i+4)*28],[x+90,118],[x+160,132]],3,.2,.2])}strokes(g,P,C.thin);g.fillStyle=C.thin;g.fillRect(L,131,this.W,1.6)}
    g.save();g.translate(0,roll);
    const n=wide?3:2,men=[];for(let i=-n;i<=(wide?n-1:n);i++)men.push(i);
    // The blade bites, goes through the water and comes back through the air.
    const oars=men.map(i=>{const me=i===0,q=me?this.mine:clamp(this.pose+(noise(i+9)-.5)*.05),wet=me?held:this.u<PULL&&this.u>=0&&!rest,x=i*gap-(wide?30:0),th=[x+gap*.60,D-6],a=Math.PI/2+mix(.40,-.40,q),r=gap*1.36,up=wet?0:30-(me?this.clash*14:0),b=[th[0]+Math.cos(a)*r,th[1]+Math.sin(a)*r-up],h=[x+H*mix(.385,.135,q),D-H*mix(.25,.30,q)+up*.22];return {i,me,q,wet,x,th,b,h}});
    for(const o of oars)figure(g,o.x,D+H*.17,H,blend('oarIn','oarOut',o.q),{dress:'exomis',head:['man','youth','man','old','man','youth'][(o.i+6)%6],wears:o.i%3===1?'cap':undefined,...(o.me?{cloth:C.white,thin:C.fold,head:'man'}:{}),reach:{near:[o.h[0]-6,o.h[1]],far:[o.h[0]-1,o.h[1]+6]}});
    // the hull: only its side, with the wales and the nails in it
    lay(g,'hull'+wide,L-4,D-2,this.W+8,144,g=>{shape(g,[[L-20,D,1],[R+20,D,1],[R+20,D+128,1],[0,D+140],[L-20,D+128,1]],C.hull,C.ink,2.4);g.fillStyle=C.ink;for(const [y,h] of [[14,4],[24,2],[74,4],[84,2]])g.fillRect(L-4,D+y,this.W+8,h);const S=[];for(let i=0;i<40;i++){const x=L+noise(i)*this.W,y=D+34+noise(i+.4)*30;S.push([[[x,y],[x+26+40*noise(i+.7),y+1]],2])}for(let i=0;i<20;i++){const x=L+noise(i+.1)*this.W;S.push([[[x,D+100+noise(i+.2)*18],[x+50,D+101+noise(i+.2)*18]],2])}strokes(g,S,C.thin);for(let x=L+16;x<R;x+=34)dot(g,x,D+19,2,C.ink)});
    for(const o of oars){const t=o.me?C.white:C.wood,e=[mix(o.th[0],o.b[0],.72),mix(o.th[1],o.b[1],.72)];pole(g,[mix(o.th[0],o.h[0],1.05),mix(o.th[1],o.h[1],1.05)],o.b,o.me?9:7,o.me?8:6,k,t,1.8);strap(g,[e,o.b],o.me?20:16,t,C.ink,1.8);strokes(g,[[[[o.th[0]+11,D+4],[o.th[0]+11,D-20]],6,.9,.7]],C.rope);if(o.me)this.tip=o.b;
      if(o.wet&&!this.still){const b=o.b;strokes(g,[[[[b[0]-20,b[1]+2],[b[0]-30,b[1]-12],[b[0]-16,b[1]-20]],3.4],[[[b[0]+16,b[1]+2],[b[0]+27,b[1]-11],[b[0]+14,b[1]-17]],3.4]],C.pale)}}
    // the piper at the stern: his is the beat
    if(wide)figure(g,R-62,D-4,226,blend('stand','pipe',.72+.28*this.beat),{dir:-1,dress:'long',head:'youth',wears:'band',over:pipes(k)});
    g.restore();
    sea(g,L,w0+4,this.W,F-w0-6,{t:this.still?0:this.t,run:this.way*150,rows:Math.max(3,Math.round((F-w0)/28))});
    for(const d of [0,1]){const u=((this.way*.09+d*.5)%1),X=mix(R+120,L-120,u),a=u*Math.PI*6,j=Math.sin(a);if(j>0)dolphin(g,X,w0+44-j*34,92,{dir:-1,turn:-Math.cos(a)*.42})}
    if(this.tip){const S=[];for(const p of this.spray){p.l-=this.dt*1.33;p.x+=p.vx*this.dt;p.y+=p.vy*this.dt;p.vy+=300*this.dt;if(p.l>0){const x=this.tip[0]+p.x,y=w0+6+p.y;S.push([[[x,y],[x-p.vx*.06,y-p.vy*.06]],4*p.l,.8,.3])}}strokes(g,S,C.white)}this.spray=this.spray.filter(p=>p.l>0);
    // The stroke as a rule: the hatched part is the pull.
    const W=wide?340:400,by=this.top+22,h=wide?30:38,size=legible(18);rule(g,-W/2,by,W,h,rest?[{to:1,word:'oars up'}]:[{to:PULL,word:'pull',on:true},{to:1,word:'swing'}],this.u>=0&&this.stage==='play'?this.u:null,{size});
  }
}
