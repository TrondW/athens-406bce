// Carrying on the grain quay. The plank gives, the sack leans, and somebody
// is counting out loud. One pebble in the jar for every line on a sack: at
// the end the clerk has a number, and so has he.
import {Craft} from './craft.js';
import {C,clamp,mix,noise,disc,smooth,word,ease} from './art.js';
import {SILVER,shape,strokes,rule,lay,trough,framed} from '../../works-art/brush.js';
import {figure,stride,blend} from '../../works-art/figure.js';
import {strap,jar,masonry,sea,roundShip,stool,dust} from '../../works-art/things.js';
const say=['none','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen'];
export default class Quay extends Craft{
  static title='From ship to heap';static trade='On the grain quay';static skill='body';
  static how='Lean against the sack, a little and early. At the heap, drop a pebble in the jar for every line painted on the sack: one line or two. Remember how many. The clerk will ask.';
  static keys=[[['left','right'],'Lean left, Lean right'],['act','Drop a pebble']];
  static open='Mind the plank, it’s wet. It’s worst in the middle.';
  setup(){const n=this.level>1?7:6,seed=(this.opts.seed??this.life.s.slot)*7.3;this.sacks=Array.from({length:n},(_,i)=>1+(noise(seed+i*3.1)>.52?1:0));if(!this.sacks.includes(2))this.sacks[1]=2;this.i=0;this.at='walk';this.p=0;this.a=0;this.v=0;this.good=0;this.nn=0;this.fell=0;this.peb=0;this.missed=0;this.jar=0;this.heap=0;this.seed=seed;this.phase=0;
    this.total=this.sacks.reduce((a,b)=>a+b,0);this.creak=0}
  go(){this.say('The first one. '+(this.sacks[0]>1?'It’s got two lines on it, so it’s a double measure.':'It’s got one line on it, so it’s a single measure.'))}
  tick(dt){
    this.in=(this.in??0)+dt;const E=this.ease;
    if(this.at==='walk'){
      const sec=(this.calm?6.6:5.4)-.2*Math.min(this.i,3),heavy=this.sacks[this.i]>1?1.18:1;this.p+=dt/sec;this.phase+=dt*(this.p<1?7.4:0);
      const plank=Math.sin(clamp((this.p-.16)/.52)*Math.PI),drive=(Math.sin(this.t*2.1+this.seed)*.55+Math.sin(this.t*3.7+this.i)*.35)*(.55+1.0*plank)*heavy;
      const push=this.ptr.down?clamp(this.ptr.x/90,-1,1):this.ax||(+this.on('right')-+this.on('left'));
      this.v+=(this.a*3.0*heavy/E+drive*1.9/E+push*4.9-this.v*1.5)*dt;this.a+=this.v*dt;this.nn+=dt;this.good+=dt*clamp(1.25-Math.abs(this.a)/.34);
      const f=Math.floor(this.phase/Math.PI);if(f!==this.pace){this.pace=f;this.sound('step');if(plank>.5&&f%3===0)this.sound('creak')}
      if(Math.abs(this.a)>.35)this.mutter(this.a>0?'It’s tipping over to the right!':'It’s tipping over to the left!',2.4);
      if(Math.abs(this.a)>.74){this.fell++;this.sound('spill');this.sound('sack');this.say(['He’s dropped the sack. Somebody laughs, and somebody else goes for a broom.','He’s dropped that one as well. The sparrows are pleased.','And another one’s gone. The man behind him steps over it.'][Math.min(2,this.fell-1)]);this.a=0;this.v=0;this.good-=.9;this.p=Math.max(.02,this.p-.12);this.spilt={t:this.t,x:this.X()}}
      if(this.p>=1){this.at='drop';this.in=0;this.sound('sack');this.heap++;this.jar=0;this.dropped=0}
    }else if(this.at==='drop'){
      const wait=this.calm?3.4:2.3;if(this.in>wait){const want=this.sacks[this.i];if(this.dropped!==want)this.missed+=Math.abs(this.dropped-want);this.i++;this.at='back';this.in=0;
        // the clerk counts, for himself, aloud, and not very well
        this.call={t:this.t,text:say[(this.peb+[1,2,0,3,1][this.i%5])%12]};if(this.i<this.sacks.length)this.say(['“That makes '+this.call.text+'. Or was that yours?” says the clerk to somebody else.','“'+cap(this.call.text)+' for an obol!” shouts a man with onions.','“'+cap(this.call.text)+' for the Thasian,” says the clerk. That’s another ship altogether.'][this.i%3])}
    }else if(this.at==='back'){
      if(this.in>1.5){if(this.i>=this.sacks.length)return this.ask();this.at='walk';this.p=0;this.a=(noise(this.seed+this.i)-.5)*.12;this.v=0;this.say(this.sacks[this.i]>1?'Two lines on this one.':'One line on this one.')}
    }
  }
  ask(){this.at='ask';this.pick=1;this.clerk=this.total-1;this.nums=[this.total-1,this.total,this.total+1];if(noise(this.seed+99)>.5)this.nums=[this.total-2,this.total-1,this.total];this.pick=0;
    this.say('“'+cap(say[this.clerk])+' measures,” says the clerk. “Is that what you have?”');this.hint([[['left','right'],'Fewer, More'],['act','Say it']])}
  press(n){
    if(this.at==='drop'&&n==='act'){this.dropped++;this.peb++;this.sound('pebble');this.fall={t:this.t}}
    if(this.at==='ask'){if(n==='left')this.pick=Math.max(0,this.pick-1);if(n==='right')this.pick=Math.min(2,this.pick+1);if(n==='left'||n==='right')this.sound('tick',.3);
      if(n==='act'){const right=this.nums[this.pick]===this.total,bal=clamp(this.good/this.nn-.13*this.fell);this.finish(.58*bal+(right?.30:0)+.12*clamp(1-this.missed/2),{right,said:this.nums[this.pick],total:this.total,fell:this.fell})}}
  }
  touch(w){if(w!=='down')return;if(this.at==='drop')this.press('act');if(this.at==='ask'){const i=Math.round(this.ptr.x/110)+1;if(i>=0&&i<3){if(i===this.pick)this.press('act');else this.pick=i}}}
  verdict(s,d){const a=d.right?'The clerk empties the jar and counts the pebbles, and then he counts them again. “'+cap(say[this.total])+',” he says. “That’s what I said.”':'He empties the jar. It is '+say[this.total]+'. Lykos got it wrong, and so did the clerk.';return a+(s>.8?' “You can come again,” he says. “You’ve got a good back.”':this.fell?' “And one on the ground,” he says. “I saw that.”':'')}
  X(){return mix(this.wide?-300:-215,this.wide?196:160,this.at==='walk'?clamp(this.p):this.at==='back'?1-ease(this.in/1.5):1)}
  paint(g){
    const F=this.bands(g),k=SILVER,L=this.L,R=this.R,wide=this.wide,y0=430,qy=y0+38,e=-52,show=this.stage==='show';
    // the round ship at the quay, her sail gathered up; the plank; the quay of squared stone
    lay(g,'grainship'+wide,L,130,e-L+6,qy-130+50,g=>roundShip(g,-338,qy+34,344,{furled:true}));
    sea(g,L,qy+22,e-L,F-qy-24,{t:this.still?0:this.t,rows:Math.max(3,Math.round((F-qy)/32))});
    masonry(g,e,F,R-e,F-qy,Math.max(30,(F-qy)/Math.round((F-qy)/33)),{long:2.4,key:'quay'});
    const bend=this.at==='walk'?Math.sin(clamp((this.p-.12)/.5)*Math.PI)*15:0,ph=[[-196,y0-44],[-110,y0-10+bend],[e+30,qy]],deck=y0-8,ground=x=>x<=-250?deck:x<=-196?mix(deck,y0-47,(x+250)/54):x<e+26?at(ph,x):qy;strap(g,ph,9,C.wood,C.ink,2);
    // the heap, with every sack he has brought
    const hx=wide?405:262;for(let i=0;i<14+this.heap;i++){const row=i<6?0:i<11?1:i<15?2:3,j=i<6?i:i<11?i-6:i<15?i-11:i-15;this._sack(g,hx-84+j*33+row*16,qy-16-row*25,.80,0,i%3?1:2,i<14)}
    // the clerk on his stool, and the jar
    if(wide){const cx=276,loud=this.call&&this.t-this.call.t<1.9;stool(g,cx+2,qy,56,48);figure(g,cx,qy,196,blend('sit','slump',loud?0:.22),{dir:-1,dress:'cloak',head:'old',sings:loud,handN:'open',reach:{near:[cx-46,qy-(loud?104:76)],far:[cx-30,qy-60]}})}
    const jx=wide?112:78;jar(g,jx,qy,74,'pithos',{k,e:1.8});
    if(this.fall&&this.t-this.fall.t<.3)disc(g,jx,qy-120+110*(this.t-this.fall.t)/.3*.6,5.5,C.white);
    // the man
    const x=this.X(),yy=this.at==='walk'||this.at==='back'?ground(x):qy,H=206,a=this.a,q=(this.phase||this.t*8)/(Math.PI*2);
    if(this.at==='walk'){const s=stride(q,'walk','walk2'),m={...s,lean:.10+a*.34,head:-a*.2},tx=x+H*(.10*.34+Math.sin(m.lean)*.30)-10+Math.sin(a)*22,ty=yy-H*1.0+Math.abs(a)*10,r=a*1.15-.06;this._sack(g,tx,ty,1.16,r,this.sacks[this.i]);
      figure(g,x,yy,H,{...m,high:1,en:-1,ef:1},{dress:'exomis',head:'youth',cloth:C.white,thin:C.fold,handN:'flat',handF:'flat',reach:{near:[tx+30*Math.cos(r),ty+16+30*Math.sin(r)],far:[tx-22*Math.cos(r),ty+17-22*Math.sin(r)]}});
      // How the sack leans: the hatched part is safe.
      rule(g,x-84,ty-74,168,20,[{to:.27,word:''},{to:.73,word:'',on:true},{to:1,word:''}],.5+clamp(a/.74,-1,1)*.5)}
    else if(this.at==='back')figure(g,x,yy,H,stride(q,'walk','walk2'),{dir:-1,dress:'exomis',head:'youth',cloth:C.white,thin:C.fold});
    else{const drop=this.at==='drop',u=drop&&this.fall?clamp(1-(this.t-this.fall.t)*3):0;figure(g,x,qy,H,blend('stand','give',drop?1:.2),{dir:-1,dress:'exomis',head:'youth',cloth:C.white,thin:C.fold,...(drop?{handN:u?'open':'fist',reach:{near:[jx+16,qy-112+6*u]}}:{})})}
    if(this.at==='drop')word(g,'a pebble for every line',wide?jx-40:0,qy-250,{size:19});
    if(this.spilt&&this.t-this.spilt.t<6){const sy=ground(this.spilt.x);dust(g,this.spilt.x,sy,46,1-(this.t-this.spilt.t)*1.6);for(let i=0;i<40;i++)disc(g,this.spilt.x+(noise(i)-.5)*96,sy-3-noise(i+3)*5,2.4,i%3?C.gold:C.pale,1.4)}
    if(this.call&&this.t-this.call.t<1.9&&this.at!=='ask')word(g,cap(this.call.text)+'!',wide?276:60,wide?qy-226:this.top+110,{size:34,italic:true});
    if(this.at==='ask'&&!show){trough(g,-200,140,400,126);framed(g,-200,140,400,126);word(g,'He says:',0,168,{size:18,c:C.dim});this.nums.forEach((n,i)=>{const X=(i-1)*122,on=i===this.pick;if(on){g.fillStyle=C.silver;g.fillRect(X-56,196,112,46)}word(g,cap(say[n]),X,220,{size:on?26:21,c:on?C.ink:C.pale});if(on)shape(g,[[X-8,254,1],[X+8,254,1],[X,245,1]],C.pale)})}
    const d=this.at==='ask'||show?0:this.sacks.length-this.i;if(d)word(g,d===1?'the last one':say[d]+' to carry',R-(wide?92:110),this.top+34,{size:18});
  }
  _sack(g,x,y,s,a,lines,old){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);shape(g,[[-36,-5],[-31,-16],[-12,-20],[14,-18],[29,-13],[35,-8],[44,-15,1],[46,-4],[44,7,1],[35,1],[30,11],[8,17],[-20,17],[-34,9]],old?C.cloth:C.white,C.ink,2/s);strokes(g,[[[[34,-9],[37,-3],[34,2]],3],[[[-31,6],[-22,12],[-10,13]],1.6],[[[24,-8],[14,-10]],1.5],[[[25,2],[16,6]],1.5]],old?C.ink:C.fold);strokes(g,Array.from({length:lines},(_,i)=>[[[-14+i*16,-18],[-11+i*16,0],[-13+i*16,16]],7,.8,.8]),old?C.deep:C.wine);g.restore()}
}
const cap=s=>s[0].toUpperCase()+s.slice(1);
const at=(p,x)=>{const q=smooth(p,10);for(let i=1;i<q.length;i++)if(q[i][0]>=x)return mix(q[i-1][1],q[i][1],(x-q[i-1][0])/(q[i][0]-q[i-1][0]||1))-3;return q.at(-1)[1]};
