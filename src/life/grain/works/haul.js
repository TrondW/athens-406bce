// Bringing a warship down to the water: sixty men on a rope, and a pipe that
// says when. Pull while the pipe sounds, breathe when it does not.
import {Bench} from '../../home/works/bench.js';
import {C,SILVER,Keep,frieze,level,rule,pen,mix} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {trireme,sea,rope,pipes,pipesDown,dot} from '../../works-art/things.js';
const BEAT=2.7,PULL=1.05,ALL=11;
export default class Haul extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'On the long rope',how:'Hold Space while the pipe sounds. Let go when it stops. All together, or not at all.',touch:'Hold “Pull” while the pipe sounds. Let go when it stops.',buttons:[['act','Pull',true]]});
    this.way=0;this.v=0;this.n=-1;this.good=0;this.bad=0;this.sum=0;this.breath=1;this.beat=this.calm?BEAT*1.3:BEAT;this.keep=new Keep();
  }
  get phase(){const t=this.t-1.6;return t<0?-1:t%this.beat}
  get piping(){const p=this.phase;return p>=0&&p<PULL}
  step(dt){
    const t=this.t-1.6,k=t<0?-1:Math.floor(t/this.beat),on=this.piping,held=this.down.has('act');
    if(k!==this.n){if(this.n>=0)this.count();this.n=k;this.good=this.bad=0;if(k>=0)this.life.host.sound?.('note')}
    if(on&&held&&this.breath>.1){this.good+=dt;this.v+=dt*.085}else if(held){this.bad+=dt;this.breath=Math.max(0,this.breath-dt*.5)}else this.breath=Math.min(1,this.breath+dt*.8);
    // Fifty-nine others pull as well, only not so well.
    if(on)this.v+=dt*.016;this.v*=Math.exp(-2.1*dt);this.way=Math.min(1,this.way+this.v*dt*1.75);
    if(this.n>=ALL||this.way>=1){const s=this.sum/Math.max(1,this.scored??0);this.finish(this.way>=.98?Math.max(.45,s):s,s>.75?'She goes the last bit all by herself. Sixty men fall over backwards, and lie there laughing.':s>=.3?'She’s in the water. It wasn’t pretty, but she’s in.':'She’s stopped halfway.')}
  }
  count(){const q=Math.max(0,Math.min(1,this.good/(PULL*.72))-this.bad*.8);this.sum+=q;this.scored=(this.scored??0)+1;this.say(this.bad>.35?'That was too long! You’re only pulling the man in front of you!':q>.8?'Together.':q>.35?'Late!':'With the pipe! Not after it!')}
  // She comes stern first from the right; the men have their backs to the water.
  draw(c,w,h){
    const keep=this.keep.next(),floor=level(h),small=w<620,L=Math.max(w*.80,h*1.15),x=w*(.66-this.way*.42),shore=w*.20,k=SILVER;
    keep.lay(c,'still','',0,0,w,h,c=>{frieze(c,w,h,{line:false});pen(c,[[shore-20,floor-h*.02],[shore+w*.05,floor-1],[w*.6,floor],[w+20,floor]],3,C.silver,.6,1)},true);sea(c,0,floor-h*.055,shore,h*.06,{t:this.still?0:this.t});
    const r=Math.max(5,h*.017),roll=this.way*w*.42/r;for(let i=0;i<9;i++){const a=w*(.30+i*.095);dot(c,a,floor-r,r,C.wood);c.strokeStyle=k.line;c.lineWidth=1.2;c.stroke();pen(c,[[a-Math.cos(-roll+i)*r*.8,floor-r-Math.sin(-roll+i)*r*.8],[a+Math.cos(-roll+i)*r*.8,floor-r+Math.sin(-roll+i)*r*.8]],1.6,k.line)}
    const keel=floor-r*2+1;c.save();c.translate(Math.round(x+L*.44),Math.round(keel));keep.lay(c,'ship','',-Math.ceil(L*.48),-Math.ceil(L*.33),Math.ceil(L*1.01),Math.ceil(L*.35),c=>trireme(c,0,0,L,{row:false,steer:false}));c.restore();
    // The rope and the men on it, leaning when they pull.
    const lean=(this.piping&&this.down.has('act')?1:this.piping?.6:0);this.l=(this.l??0)+(lean-(this.l??0))*.16;const l=this.l,H=Math.min(h*.50,w*(small?.34:.27)),hy=floor-H*.57,sag=(1-l)*H*.10,x1=x+L*.02,y1=keel-L*.12;
    const good=lean===1,at=X=>{const t=Math.max(0,Math.min(1,(x1-X)/(x1+40)));return mix(y1,hy+H*.02,Math.min(1,t*3.2)*(2-Math.min(1,t*3.2)))+sag*Math.sin(Math.min(1,t*1.2)*Math.PI)},line=[];for(let i=0;i<=8;i++){const X=mix(x1,-40,i/8);line.push([X,at(X)])}
    const n=small?4:7,gap=(x1-H*.30)/n,me=n>>1,men=[];for(let i=n-1;i>=0;i--){const X=x1-H*.28-gap*(i+.42)-l*H*.06;men.push([X,i])}
    rope(c,line,Math.max(4,H*.026)*(good?1.3:1));
    for(const [X,i] of men){if(X<-H*.5)continue;const p=blend('haul2','haul',l),a=X+H*mix(.33,.115,l),b=a+H*.075;figure(c,X,floor,H*(i===me?1.03:.98),p,{dir:1,reach:{near:[a,at(a)],far:[b,at(b)]},dress:i%2||i===me?'exomis':'tunic',head:['man','youth','man','man','old','youth','man'][i],wears:i===4||i===1?'cap':null,by:[keep,i,i===me?2:3],...(i===me?{cloth:C.white,thin:C.fold}:{})})}
    // The piper on her deck: he plays, or he takes the pipes from his mouth.
    const on=this.piping;figure(c,x+L*(small?.12:.17),keel-L*.098,Math.min(H*.60,h*.27),blend('stand','pipe',on?1:.55),{dir:-1,dress:'long',head:'youth',wears:'band',by:[keep,'piper'],look:on?0:-.1,over:on?pipes(k):pipesDown});
    const p=this.phase,W=Math.min(360,w*.72),part=PULL/this.beat;rule(c,w/2-W/2,20,W,30,[{to:part,word:'pull',on:true},{to:1,word:'breathe'}],p>=0?p/this.beat:null);
  }
}
