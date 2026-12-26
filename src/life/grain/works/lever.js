// Taking the wall down. It is sun-dried brick on a foot of field stones, and
// it comes off in lumps. The bar is under the lump, and the lump rocks. Push
// while it is going away from him, let go when it comes back, and it goes over.
// The pipes play in the same time as the lump.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,frieze,rule,at,mix,clamp} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {mudwall,lump,mud,pole,pipes,dust} from '../../works-art/things.js';
const STONES=6,PERIOD=1.9;
export default class Lever extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Row by row, from the top',how:'Hold Space while the bricks tip away from you. Let go when they come back. They go over with the third push, or the fourth.',touch:'Hold “Push” while the bricks tip away from you. Let go when they come back.',buttons:[['act','Push',true]]});
    this.n=0;this.a=.06;this.v=0;this.fall=0;this.took=0;this.k=(2*Math.PI/(this.calm?PERIOD*1.35:PERIOD))**2;this.against=0;this.beat=0;
  }
  get away(){return this.v>0}
  step(dt){
    if(this.fall>0){this.fall-=dt;if(this.fall<=0){this.n++;this.a=.06;this.v=0;this.took=0;if(this.n>=STONES){const s=Math.max(.3,1-this.t0/110-this.against*.05);this.finish(s,s>.75?'The whole row’s in the grass. The girl with the pipes looks at it, and starts on the next tune.':'It’s down. Somebody’s grandfather put that up.')}}return}
    this.took+=dt;this.t0=(this.t0??0)+dt;const push=this.down.has('act')?1:0,was=this.v;
    this.v+=(-this.k*this.a+push*(this.v>=0?2.2:1.5)*(this.v>=0?1:.7)-.16*this.v)*dt;this.a+=this.v*dt;if(this.a<-.4){this.a=-.4;this.v=0}
    if(push&&this.v<-.15)this.against+=dt;
    if(was<=0&&this.v>0){this.life.host.sound?.('note')}
    // Alone it never quite comes to rest: twenty others are at the same row.
    if(Math.abs(this.a)<.05&&Math.abs(this.v)<.1)this.v+=.16;
    // Whoever cannot find the time gets help: after a while two more take hold of the bar.
    if(this.took>12){if(!this.help){this.help=true;this.say('Two men take hold of the bar next to him. “We’ll do it together,” one of them says.')}if(this.v>0)this.v+=dt*(.5+(this.took-12)*.12)}else this.help=false;
    if(this.a>.62){this.fall=1.15;this.life.host.sound?.('act');this.say(['That’s his own plaster. It’s good. It won’t come off.','There’s a bit of a pot in the wall, with writing on it. You can’t read it any more.','There’s straw in the bricks, and a whole ear of barley.','Somebody’s started singing along with the pipes. Then he stops.','“Mind your feet,” says Ampelis. She used to live behind this bit.','Now you can see through. There are the fields, and there are the Spartans’ tents.'][this.n])}
    else if(this.against>1.2&&!(this.told>this.t)){this.told=this.t+7;this.say('It’s coming back at you. Wait till it tips away.')}
  }
  draw(c,w,h){
    const floor=frieze(c,w,h),s=Math.min(w*.125,h*.150),x0=w*.5-s*2.45,small=w<760,sh=s*.72,sw=s*.94,b=sh/3,rows=small?Math.max(2,Math.min(4.6,(floor-74-s*3.0)/s)):2.15,n=Math.round((s*rows-b*3.4)/b),tall=n*b+b*3.4,top=floor-tall,H=Math.min(s*2.3,top-sh-64),fall=this.fall>0;
    // What is still standing: field stones, courses of brick, and a last row that is coming off.
    mudwall(c,Math.round(x0-s*1.25-n*b*.5),floor,Math.round(s*(small?7.1:7.4)+n*b*1.1),tall,b);
    if(!small)figure(c,Math.max(H*.30,x0-s*1.9-n*b*.5-H*.22),floor,Math.min(H*1.12,h*.42),'pipe',{dress:'peplos',head:'woman',hem:true,over:pipes(SILVER)});
    // One that has landed is no lump any more: three bricks, and crumbs.
    const lies=i=>small?[w-s*(.75-.5*(i%2)),floor-(i>>1)*b*1.5]:[Math.min(w-s*.8,x0+s*7.2+grain(i)*s*.9),floor-(i>>1)*b*1.6],heap=i=>{const [a,y]=lies(i);for(let j=0;j<3;j++){c.save();c.translate(a+(j-1)*sw*.34+(grain(i*3+j,4)-.5)*s*.3,y-(j===1?b*.95:0));c.rotate((grain(i*3+j,5)-.5)*(j===1?.7:.24));mud(c,-sw*.30,0,sw*(.42+.2*grain(i*3+j,6)),b-2,i*5+j,{});c.restore()}for(let j=0;j<5;j++)mud(c,a+(grain(i*5+j,7)-.5)*sw*1.7,y,b*.5,b*.34,i*7+j,{e:1.1})};
    for(let i=0;i<Math.min(this.n,STONES);i++)heap(i);
    for(let i=this.n;i<STONES;i++){const x=x0+(STONES-1-i)*sw;
      if(i===this.n){const f=fall?1-this.fall/1.15:0,a=fall?.62+f*1.7:this.a;c.save();c.translate(x+sw+f*s*1.3,top+f*f*h*.42);c.rotate(a);lump(c,-sw,0,sw,sh,i,{tone:C.lit,split:Math.max(0,f-.45)*1.8});c.restore()}
      else lump(c,x,top,sw,sh,i)}
    if(this.n&&!fall&&this.took<.6){const [a,y]=lies(this.n-1);dust(c,a,y,s,1-this.took/.6)}
    // He stands on what is left of the row, and the bar goes down behind the lump.
    const x=x0+(STONES-1-this.n)*sw,last=this.n>=STONES-1,foot=last?top:top-sh,push=this.down.has('act')&&!fall?1:0;this.p=(this.p??0)+(push-(this.p??0))*.3;const p=this.p,well=push&&this.away;
    if(this.n<STONES){const lo=[x+s*.05,top-s*.06-Math.max(0,this.a)*s*.3],hi=fall?[x-s*.62,foot-s*1.5]:at([x-s*.40,foot-s*1.62],[x+s*.02,foot-s*1.22],p),mx=x-H*(last?.36:.40),grip=t=>at(lo,hi,t);
      const man=(X,o,z)=>figure(c,X,foot,H,blend('lean','push',.25+.6*p),{dir:1,reach:{near:grip(.80-z),far:grip(.93-z)},...o});
      if(this.help&&!last)man(mx-H*.34,{dress:'tunic',head:'man'},.02);
      pole(c,lo,hi,Math.max(5,s*.10)*(well?1.35:1),Math.max(4,s*.075)*(well?1.35:1),SILVER,well?C.white:C.wood,1.4);man(mx,{dress:'exomis',head:'man',cloth:C.white,thin:C.fold},0)}
    else figure(c,x0+s*.6,top,H,'stand',{dress:'exomis',head:'man',cloth:C.white,thin:C.fold});
    // Which way it leans: a needle that swings, and a word.
    const W=Math.min(320,w*.7),go=this.away&&!fall;rule(c,w/2-W/2,20,W,30,[{to:1,word:fall?'over it goes':go?'push':'let it come back',on:go}],(this.a+.4)/1.02);
  }
}
