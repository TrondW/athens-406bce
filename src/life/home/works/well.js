// Digging the well: somebody is below with a mattock, and the earth has to come
// up. Hand over hand; a rope pulled in jerks swings, and a bucket that swings
// empties itself on the man underneath.
import {Bench,grain} from './bench.js';
import {C,SILVER,ground,lay,say,shape,strokes,dot,mix} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {jar,pole,rope,sea} from '../../works-art/things.js';
const LOADS=4,PULLS=9;
export default class Well extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Hand over hand',how:'Left, right, left, right. Pull as the bucket hangs still: a steady hand, not a fast one.',touch:'Left hand, right hand, in turn. Steady, not fast.',buttons:[['left','Left hand',true],['right','Right hand',true]]});
    this.load=0;this.kept=[];this.fresh();
  }
  fresh(){this.up_=0;this.show=0;this.hand='';this.last=-9;this.swing=0;this.phase=0;this.full=1;this.rest=.7}
  press(n,down){
    if(!down||this.rest>0||(n!=='left'&&n!=='right'))return;
    if(n===this.hand){this.swing+=.16;this.say('The other hand.');return}
    const gap=this.t-this.last,least=this.calm?.16:.38;this.hand=n;this.last=this.t;this.up_++;this.life.host.sound?.('next');
    if(gap<least){this.swing+=(least-gap)*1.5;this.say('That’s too fast. It’s swinging.')}else if(gap<2)this.swing*=.72;
    if(this.up_>=PULLS){this.kept.push(this.full);this.load++;this.life.host.sound?.('act');this.say(this.full>.9?'That’s a full one.':this.full>.6?'Half of it’s fallen back in.':'The man at the bottom shouts something up. It’s about Lykos’s mother.');
      if(this.load===LOADS){const s=this.kept.reduce((a,b)=>a+b,0)/LOADS;return this.finish(s,s>.85?'The fifth one comes up dripping. They’ve got water, and everybody’s shouting at once.':'The earth’s coming up darker now. Then it starts to drip.')}this.fresh()}
  }
  step(dt){
    if(this.rest>0)this.rest-=dt;this.show+=(this.up_-this.show)*Math.min(1,dt*9);this.phase+=dt*4.4;this.swing=Math.max(0,Math.min(1,this.swing-dt*.11));
    if(this.swing>.3)this.full=Math.max(.15,this.full-(this.swing-.3)*dt*.55);
  }
  // The ground cut open: three kinds of earth, the shaft with its lining, one
  // man below with a mattock, one above on a plank with the rope in his hands.
  draw(c,w,h){
    const k=SILVER,small=w<620,top=h*(small?.47:.44),r=Math.min(w*.2,h*.21),x=w/2,deep=h*.95;ground(c,0,0,w,h);
    lay(c,'earth',0,top-6,w,h-top+6,c=>{
      const wave=(q,j)=>{const p=[];for(let i=0;i<=8;i++)p.push([w*i/8,top+(h-top)*q+(grain(i,60+j)-.5)*(j?14:3)]);return p};for(const [q,f,j] of [[0,'#5f5439',0],[.32,'#484029',1],[.70,'#332e1d',2]]){const p=wave(q,j);c.beginPath();c.moveTo(0,h);for(const a of p)c.lineTo(...a);c.lineTo(w,h);c.fillStyle=f;c.fill();strokes(c,[[p,j?2:3.4,1,1]],j?C.ink:C.silver)}
      const T=[];for(let i=0;i<60;i++){const a=grain(i,9)*w,b=top+18+grain(i,8)*(h-top-26),z=4+grain(i,3)*11;if(Math.abs(a-x)<r+34)continue;if(i%3)shape(c,[[a-z,b],[a-z*.4,b-z*.62],[a+z*.6,b-z*.5],[a+z,b+z*.1],[a+z*.2,b+z*.5]],['#7d8278','#8f948a','#6a6f64'][i%3],C.ink,1.3);else T.push([[[a-z,b],[a,b-3],[a+z*1.4,b+1]],1.6])}strokes(c,T,C.ink);
      c.fillStyle=C.ink;c.fillRect(x-r,top,r*2,deep-top);for(let i=0;i<9;i++)for(const s of [-1,1]){const H=(deep-top)/9,a=x+s*(r+12),b=top+(i+1)*H,q=m=>(grain(i*2+(s>0),m)-.5)*7;shape(c,[[a-13+q(1),b-1],[a-14,b-H*.5],[a-11+q(2),b-H+2],[a+11+q(3),b-H+2],[a+14,b-H*.5],[a+12+q(4),b-1]],['#bcc6c0','#abb6b0','#ced6d1'][(i+(s>0))%3],C.ink,1.8)}});
    const wet=6+this.load*5;c.save();c.beginPath();c.rect(x-r+1,deep-wet-8,r*2-2,wet+8);c.clip();c.fillStyle='#2c4b52';c.fillRect(x-r,deep-wet,r*2,wet);c.restore();if(this.load)sea(c,x-r+2,deep-wet-3,r*2-4,9,{t:this.still?0:this.t,rows:1,c:'#8fb6bb'});
    const S=this.still?0:Math.sin(this.t*2.4)*.5+.5,mh=Math.min((deep-top)*.40,r*1.15);
    figure(c,x+r*.46,deep-2,mh,blend('heave','lunge',S*.5),{dir:-1,dress:'exomis',head:'youth',cloth:C.cloth,handN:'fist',handF:'fist',reach:{near:[x+r*.46-mh*.24,deep-mh*(.38+.24*S)],far:[x+r*.46-mh*.13,deep-mh*(.48+.22*S)]},over:mattock});
    // The frame, the plank, and the man in white.
    const q=this.show/PULLS,beam=top-h*(small?.36:.40),y=deep-26-(deep-top-4)*q,sw=this.still&&this.swing<.3?0:Math.sin(this.phase)*this.swing*r*.62,bx=x+sw,b=Math.min(46,r*.44);
    for(const s of [-1,1])pole(c,[x+s*r*1.55,top+8],[x+s*r*1.5,beam],12,10,k,C.wood,1.6);pole(c,[x-r*1.75,beam],[x+r*1.75,beam-2],15,14,k,C.wood,1.8);
    rope(c,[[x,beam+4],[x,top*.9],[mix(x,bx,.5),mix(top,y-b*1.4,.6)],[bx,y-b*1.40]],small?3.4:4.4,{c:C.white});rope(c,[[x-7,beam-7],[x,beam-9],[x+7,beam-6],[x+6,beam+7],[x-6,beam+7],[x-7,beam-7]],small?3.4:4.4,{c:C.white});
    c.save();c.translate(bx,y);c.rotate(-sw/r*.35);const e=b*(.10+.42*this.full);shape(c,[[-b*.42,-b*.93],[-b*.26,-b*.93-e*.8],[0,-b*.95-e],[b*.26,-b*.93-e*.8],[b*.42,-b*.93]],'#75663f',C.ink,1.6);jar(c,0,0,b,'bucket',{k,body:C.wood});c.restore();
    if(this.swing>.3)for(let i=0;i<6;i++){const f=(this.phase*.21+i/6)%1;dot(c,bx+(grain(i,70)-.5)*b*1.1,y+f*f*(deep-y),2.6,'#a08e62')}
    pole(c,[x-r*1.45,top-3],[x-r*.12,top-3],12,12,k,C.wood,1.6);
    const H=Math.min(h*.36,r*2.0),hand=this.hand,hy=[top-H*(hand==='left'?.54:.70),top-H*(hand==='right'?.54:.70)],man=x-H*.22;
    figure(c,man,top-9,H,blend('bear','push',.16+.12*Math.min(1,Math.abs(this.up_-this.show))),{dress:'exomis',head:'man',cloth:C.white,thin:C.fold,reach:{near:[x+1,hy[1]],far:[x+1,hy[0]]}});
    // Which hand is next: that plate is filled, and has a mark on it.
    for(const [s,n,t] of [[-1,'left','Left'],[1,'right','Right']]){const on=this.hand!==n&&this.rest<=0,W=small?66:96,X=Math.max(W/2+5,Math.min(w-W/2-5,x+s*(r*1.5+W*.9))),Y=top-H*.62;c.fillStyle=on?C.pale:C.ink;c.fillRect(X-W/2,Y-19,W,38);c.strokeStyle=on?C.pale:C.fold;c.lineWidth=1.8;c.strokeRect(X-W/2,Y-19,W,38);say(c,t,X,Y+1,{size:21,base:'middle',c:on?C.ink:C.silver,how:on?'600':'500'});if(on)shape(c,[[X-9,Y+25,1],[X+9,Y+25,1],[X,Y+38,1]],C.pale)}
    say(c,'Basket '+Math.min(LOADS,this.load+1)+' of '+LOADS,24,small?30:w<900?top+38:38,{size:20,align:'left'});
  }
}
const mattock=Object.assign((g,J)=>{const a=J.hn,b=J.hf,d=[a[0]-b[0],a[1]-b[1]],l=Math.hypot(...d)||1,u=[d[0]/l,d[1]/l],p=[a[0]+u[0]*17,a[1]+u[1]*17],o=[b[0]-u[0]*6,b[1]-u[1]*6];pole(g,o,p,2.4,2.4,SILVER,C.pale,.8);shape(g,[[p[0]-u[1]*11,p[1]+u[0]*11],[p[0]-u[0]*2,p[1]-u[1]*2],[p[0]+u[1]*6,p[1]-u[0]*6],[p[0]+u[0]*3,p[1]+u[1]*3]],C.pale,C.ink,.9)},{still:true});
