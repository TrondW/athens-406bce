// The ridge beam goes up with neighbours at both ends. He calls: a word for the
// left, a word for the right. A beam that is level is light.
import {Bench,grain} from './bench.js';
import {C,SILVER,frieze,say,rule,shape,strokes,clamp} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {masonry,pole} from '../../works-art/things.js';
const HIGH=10;
export default class Ridge extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Eight men and one who shouts',how:'Left and right call the men at that end. Keep the beam level; when it sways, wait.',touch:'Call the left end, call the right end. Keep the beam level.',buttons:[['left','Left, up',true],['right','Right, up',true]]});
    this.l=0;this.r=0;this.sl=0;this.sr=0;this.off=0;this.n=0;this.slip=3.5;this.k=0;
  }
  press(n,down){
    if(!down||(n!=='left'&&n!=='right'))return;const side=n==='left'?'l':'r',other=side==='l'?'r':'l',lead=this[side]-this[other];
    if(lead>=2){this.off+=1;this.say(n==='left'?'The left’s too high! Now the right!':'The right’s too high! Now the left!');return}
    if(this[side]>=HIGH)return this.say('That end’s up! It’s on the wall!');
    this[side]=Math.min(HIGH,this[side]+1);this.n++;this.off+=Math.max(0,Math.abs(this.l-this.r)-1)*.6;this.life.host.sound?.('next');
    if(this.l>=HIGH&&this.r>=HIGH){const s=1-this.off/(this.calm?22:14);return this.finish(s,s>.8?'It drops into place, first go. Everybody gets a drink, and the man who did the shouting has lost his voice.':'It’s up. Somebody’s got his thumb squashed.')}
  }
  // Now and then one end tires and sinks a hand. The caller has to see it.
  step(dt){
    this.sl+=(this.l-this.sl)*Math.min(1,dt*7);this.sr+=(this.r-this.sr)*Math.min(1,dt*7);const d=Math.abs(this.l-this.r);if(d>=2)this.off+=dt*.5;
    if(!this.calm&&(this.slip-=dt)<=0){this.k++;this.slip=3.4+grain(this.k)*1.6;const side=grain(this.k,4)>.5?'l':'r';if(this[side]>0&&this[side]<HIGH){this[side]-=1;this.say(side==='l'?'The left’s slipping!':'The right’s slipping!')}}
  }
  draw(c,w,h){
    const k=SILVER,small=w<620,base=frieze(c,w,h),W=Math.min(w*(small?.86:.80),1000),x=(w-W)/2,top=h*.30,low=base-h*.09,at=v=>low-(low-top)*v/HIGH,H=Math.min(h*.31,w*(small?.27:.2)),t=small?34:48;
    // Two walls of brick, up to the bed of the beam.
    for(const s of [0,1])masonry(c,Math.round(x+s*W-t/2),base,t,Math.round(base-top-h*.032),(base-top-h*.032)/HIGH,{k,long:2.4,key:'pier'});
    const a=[x-t*.7,at(this.sl)],b=[x+W+t*.7,at(this.sr)],B=h*.026,on=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q],men=[];
    // Four at each end; where the beam is higher than they are, they stand on trestles.
    const n=small?3:4,q0=small?.125:.105,dq=small?.105:.082;for(const s of [0,1])for(let i=0;i<n;i++){const q=s?1-q0-i*dq:q0+i*dq,[px,py]=on(q),m=H*(.97+.05*grain(i+s*4)),need=(base-py-B)/m,foot=Math.min(base,py+B+m*1.0);
      if(foot<base-6){for(const d of [-1,1])pole(c,[px+d*m*.13,foot],[px+d*m*.18,base],5,5,k,'#7f8762',1.2);if(base-foot>m*.24)pole(c,[px-m*.155,(foot+base)/2],[px+m*.155,(foot+base)/2],4,4,k,'#7f8762',1);pole(c,[px-m*.21,foot+2],[px+m*.21,foot+2],6,6,k,'#7f8762',1.2)}
      const h2=clamp((need-.36)/.62),dir=s?-1:1;men.push([px,foot,m,blend('heave','prop',h2),{dir,dress:i%2?'exomis':'tunic',head:['man','youth','old','man'][(i+s)%4],wears:(i+s)%3===1?'cap':undefined,cloth:i%2?undefined:C.deep,handN:'flat',handF:'flat',reach:{near:[px+dir*m*.10,py+B*.9],far:[px+dir*m*.17,py+B*.9]}}])}
    for(const m of men)figure(c,...m);
    // The beam, hewn with the axe.
    const v=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...v),N=[-v[1]/l*B,v[0]/l*B],e=[];shape(c,[[a[0]-N[0],a[1]-N[1],1],[b[0]-N[0],b[1]-N[1],1],[b[0]+N[0],b[1]+N[1],1],[a[0]+N[0],a[1]+N[1],1]],C.rope,k.line,2.6);for(let i=0;i<16;i++){const q=(i+.4*grain(i))/16,o=(grain(i,2)-.5)*1.3,p=on(q),r=on(q+.05);e.push([[[p[0]+N[0]*o,p[1]+N[1]*o],[r[0]+N[0]*o,r[1]+N[1]*o]],1.8])}strokes(c,e,C.thin);for(const p of [a,b])strokes(c,[[[[p[0]+(p===a?7:-7)-N[0]*.9,p[1]-N[1]*.9],[p[0]+(p===a?7:-7)+N[0]*.9,p[1]+N[1]*.9]],2.2,.9,.9]],k.line);
    // The one who shouts stands in the middle, in white.
    const d=this.l-this.r,call=clamp(1-Math.min(Math.abs(this.l-this.sl)+Math.abs(this.r-this.sr),1)),side=Math.abs(this.l-this.sl)>.15?-1:Math.abs(this.r-this.sr)>.15?1:this.face_??1;this.face_=side;
    figure(c,w/2,base,H*1.02,blend('talk','aloft',.0+.55*(1-call)),{dir:side,dress:'exomis',head:'man',cloth:C.white,thin:C.fold,handN:'open',sings:call<.8});
    const R=Math.min(300,w*.62);rule(c,w/2-R/2,58,R,22,[{to:.40,word:'',on:false},{to:.60,word:'',on:true},{to:1,word:'',on:false}],.5-(this.sl-this.sr)*.11,{k});say(c,Math.abs(d)<1?'Level':d>0?'Left is higher':'Right is higher',w/2,42,{size:23,how:'600'});
  }
}
