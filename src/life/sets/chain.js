// Hand to hand. The one on the left holds something out, the one on the
// right opens his hands; between them stands Lykos. kinds: brick, by day;
// water, up the ramp at night, and the empty ones come back; fire, at the
// front, where sparks come down at one's feet.
import {Bench,grain} from '../home/works/bench.js';
import {C,SILVER,Keep,frieze,level,say,shape,strokes,ring,tally,clamp,mix,noise} from '../works-art/brush.js';
import {figure,blend,poses} from '../works-art/figure.js';
import {jar,brick,stone,fire,glow,rise,dust} from '../works-art/things.js';
import {play} from '../../game/story-sounds.js';
const kinds={
  brick:{title:'Hand to hand',n:15,pace:[1.15,.82]},
  water:{title:'Up from the spring',n:22,pace:[1.0,.66]},
  fire:{title:'The front of the line',n:18,pace:[1.0,.70]},
};
const READY=.74,LATE=1.9,ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
export default class Chain extends Bench{
  constructor(life,opts,end){
    const d=kinds[opts.kind]??kinds.brick,fire=opts.kind==='fire',what=opts.kind==='brick'?'brick':'bucket';
    super(life,opts,end,{title:d.title,how:'Left: take the '+what+' when it is held out. Right: pass it on when the hands are open.'+(fire?' Down or space: stamp.':''),touch:'Take the '+what+' when it is held out. Pass it on when the hands are open.'+(fire?' Stamp on the sparks.':''),buttons:[['left','Take',true],...(fire?[['act','Stamp']]:[]),['right','Give',true]]});
    Object.assign(this,{d,kind:opts.kind??'brick',i:0,clean:0,phase:'come',u:-.6,dir:1,arm:[0,0],spark:null,stamp:0,fall:null,hot:0,keep:new Keep()});
  }
  get pace(){const [a,b]=this.d.pace,t=Math.min(1,this.i/(this.d.n*.8));return (a+(b-a)*t)*(this.calm?1.35:1)}
  _next(ok){
    if(ok)this.clean++;this.i++;this.phase='come';this.u=-.25;
    // Every fifth bucket on the ramp is an empty one on its way down.
    this.dir=this.kind==='water'&&this.i%5===4?-1:1;
    if(this.i>=this.d.n)return this.finish(this.clean/this.d.n,this.kind==='brick'?'That’s the last one! He’s still holding out his hands for the next, and somebody laughs.':this.kind==='water'?'Somebody’s shouting down from the top. “That’ll do! Come on up!”':'It hisses for a long time, and after that there’s only smoke.');
    if(this.dir<0)this.say('An empty one, on its way down. Take it from the right, and give it to the left.');
    else if(this.i===1||this.i%5===0)this.say(this.i%2?'Take, turn, give.':'Don’t look at the hands. Look at the '+(this.kind==='brick'?'brick':'bucket')+'.');
  }
  _drop(text){this.fall={t:0,x:this.phase==='have'?.5:this.dir>0?.36:.64};this.bad=true;this.say(text);play(this.life.host.audio,this.kind==='brick'?'snap':'slop')}
  press(n,down){
    if(!down)return;if(n==='act'||n==='down'){this.stamp=.34;if(this.spark){this.spark=null;play(this.life.host.audio,'squelch');this.hot=Math.max(0,this.hot-.2)}return}
    const take=this.dir>0?'left':'right',give=this.dir>0?'right':'left';
    if(n===take&&this.phase==='come'){
      if(this.u<READY){if(this.u>.2){this.u=-.2;this._drop('Too soon! He was still turning.')}return}
      this.phase='have';this.v=-.12;this.bad=this.u>LATE;play(this.life.host.audio,this.kind==='brick'?'hand':'dip');
    }else if(n===give&&this.phase==='have'){
      if(this.v<READY){if(this.v>.15){this._drop('Too soon! His hands weren’t ready.');this.v=-.35}return}
      const ok=!this.bad&&this.v<=LATE;this.bad=false;play(this.life.host.audio,this.kind==='brick'?'hand':'pourin');this._next(ok);
    }
  }
  step(dt){
    const q=dt/this.pace;if(this.phase==='come'){const was=this.u;this.u+=q;if(was<LATE&&this.u>=LATE){this.bad=true;this.say('“Come on!” shouts somebody behind him.')}}else{const was=this.v;this.v+=q;if(was<LATE&&this.v>=LATE){this.bad=true;this.say('He’s holding out his hands. He’s been holding them out for ages.')}}
    if(this.fall&&(this.fall.t+=dt)>1)this.fall=null;this.stamp=Math.max(0,this.stamp-dt);this.hot=Math.max(0,this.hot-dt*.02);
    if(this.kind==='fire'){this.next=(this.next??2.4)-dt;if(!this.spark&&this.next<0){this.spark={t:0,x:.40+.2*grain(this.i*3+this.t|0,5)};this.next=(this.calm?6:3.6)+2*grain(this.i,2);this.say('Sparks! Stamp on them!')}
      if(this.spark&&(this.spark.t+=dt)>(this.calm?6:3.2)){this.spark=null;this.hot=Math.min(1,this.hot+.34);this.bad=true;this.say('Somebody behind him’s thrown a wet sack over it.')}}
  }
  draw(c,w,h){
    const k=SILVER,keep=this.keep.next(),g=level(h),H=Math.min(h*.70,w*.62),u=H/7.6,cx=w*.5,gap=Math.min(w*.31,H*.56),y=g-H*.60,lx=cx-gap,rx=cx+gap,come=this.phase==='come',dir=this.dir,t=this.still?0:this.t,bricks=this.kind==='brick';
    // what lies behind them: the wall that grows, or the rock and the fire. It stands still until the next one is through.
    const s=Math.min(H*.52,w*.20)*(1-.55*this.i/this.d.n);
    keep.lay(c,'still',this.kind+this.i,0,0,w,h,c=>{frieze(c,w,h);if(bricks){for(let r=0;r<6;r++)for(let i=0;i<4;i++)if((r*4+i)/24<this.i/this.d.n)stone(c,w-u*1.7*(i+1)+(r%2)*u*.8,g-r*u*.72,u*1.7,u*.72,r*4+i,{k,tone:C.deep})}
      else if(this.kind==='fire')glow(c,w-s*.3,g-s*.6,s*2.4,.5);
      else{c.save();c.beginPath();c.rect(0,0,w,g);c.clip();rise(c,[[0,g-H*.10],[w*.2,g-H*.28],[w*.45,g-H*.20],[w*.8,g-H*.66],[w,g-H*.58]],{k,fill:'#0f150a'});c.restore();glow(c,w*.93,g-H*.66,H*.4,.5)}
      const n=this.d.n,p=Math.min(20,w*.86/n);tally(c,w/2,Math.max(26,h*.055),this.i,n,p*.5,k)},true);
    if(this.kind==='fire')fire(c,w-s*.55,g,s*1.5,t,{k,wide:.9,n:5});else if(!bricks)fire(c,w*.93,g-H*.60,H*.20,t,{k,wide:.8});
    // where the hands are: one gives, the other takes, he stands between
    const U=ease(come?this.u:0),V=ease(come?0:this.v),from=dir>0?lx:rx,to=dir>0?rx:lx,mid1=cx-dir*gap*.44,mid2=cx+dir*gap*.44,far=from-dir*gap*.34,q=clamp((this.v+.12)*1.6);
    const gx=come?far+(mid1-far)*U:from-dir*gap*.1,own=come?cx-dir*u*(.6+.55*Math.max(0,U)):cx+dir*gap*mix(-.30,.42,q),taker=to-dir*(come?-gap*.05:gap*(.04+.40*V)),lift=Math.sin(t*2.2)*u*.05;
    const folk={brick:[{head:'man',wears:'cap',dress:'exomis'},{head:'old',dress:'tunic'}],water:[{head:'woman',dress:'peplos'},{head:'youth',dress:'exomis'}],fire:[{head:'youth',dress:'exomis'},{head:'man',dress:'tunic',wears:'band'}]}[this.kind];
    // Whoever has it in his hands is painted in every frame, the two others in every second.
    const he=(x,d,hx,open,o,by,foot=0)=>{const reach=hx-x,f=Math.abs(reach)<H*.03?d:Math.sign(reach),a=clamp(Math.abs(reach)/(H*.26)),low=open?.02:bricks?.34:.02,pose=blend('hug','give',a);
      figure(c,x+reach*.12,g,H,foot?{...pose,fn:[13,16*Math.sin(foot*Math.PI),.1]}:pose,{dir:f,handN:open?'flat':'fist',handF:open?'flat':'fist',...o,by,reach:{near:[hx-f*u*(open?.05:.42),y+u*(low+(open?.22:0))+lift],far:[hx+f*u*(open?.18:.30),y+u*(low+(open?-.10:.02))+lift]}})};
    const thing=(x,o={})=>{if(bricks)return brick(c,x,y+lift+u*.02,u*1.7,u*.58,{k,tone:C.lit,...o});const b=u*1.35,base=y+lift+b*1.40,full=dir>0,turn=(o.tilt??0)+(full?0:.24*dir);jar(c,x,base,b,'bucket',{k,body:C.rope,turn});if(full)strokes(c,[-1,0,1].map(i=>[[[x+i*b*.26-b*.13,base-b*1.03],[x+i*b*.26-b*.01,base-b*1.16],[x+i*b*.26+b*.09,base-b*1.05]],4]),'#9cc3c4')};
    he(from,come&&U>0?dir:-dir,gx,false,folk[from<cx?0:1],[keep,from<cx?'left':'right',come?1:2]);he(to,come?dir:-dir,taker,!come,folk[to<cx?0:1],[keep,to<cx?'left':'right']);
    he(cx,come?-dir:dir,own,come,{head:'man',dress:'exomis',cloth:C.white,thin:C.fold},[keep,'he',come?2:1],this.stamp>0?this.stamp/.34:0);
    thing(come?gx:own,{tilt:come?0:Math.sin(clamp(this.v)*3)*.1*dir});
    // the sign that it is time: a ring that closes, and a word
    const ready=come?this.u>=READY:this.v>=READY,sx=come?mid1:mid2,sy=y-u*1.75;ring(c,sx,sy,u*.5*(ready?1:1.6-.6*clamp((come?this.u:this.v)/READY)),ready?5:2.4,ready?C.white:C.fold);if(ready)say(c,come?'Take':'Give',sx,g-H*1.03,{size:Math.max(22,u*.66),how:'600'});
    if(this.fall){const f=this.fall,yy=Math.min(g-u*.25,y+f.t*f.t*H*2.2);if(bricks)brick(c,w*f.x,yy,u*1.7,u*.58,{k,tilt:f.t*3,broken:yy>=g-u*.26});else{const r=u*(.4+f.t);strokes(c,[-1,-.5,.5,1].map(a=>[[[w*f.x+a*r*.6,g-4],[w*f.x+a*r,g-u*.5*(1-f.t)-6],[w*f.x+a*r*1.4,g-6]],3.4]),'#9cc3c4')}}
    if(this.spark){const s=u*(.8+.4*this.spark.t);glow(c,w*this.spark.x,g-s*.4,s*1.5,.6);fire(c,w*this.spark.x,g,s,t*1.4,{k,wide:.7})}if(this.stamp>0)dust(c,cx+u*.8,g,u*2,this.stamp/.34,k);
    if(this.hot>0){const y=Math.round(h*.4);c.globalAlpha=this.hot;keep.lay(c,'hot','',0,y,w,h-y,c=>{const s=c.createLinearGradient(0,y,0,h);s.addColorStop(0,'#c2471f00');s.addColorStop(1,'rgba(214,82,30,.4)');c.fillStyle=s;c.fillRect(0,y,w,h-y)});c.globalAlpha=1}
  }
}
