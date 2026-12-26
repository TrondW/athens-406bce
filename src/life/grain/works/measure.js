// Filling a measure and striking it level; and, with opts.compare, pouring one
// measure into another to find out which one lies. Grain settles when it is
// struck, so whoever stops exactly at the rim has given too little.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,frieze,say,strokes,shape,dot,tally,ease,mix} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {seeds,openJar,stool,strap} from '../../works-art/things.js';
const names=['her bowl','the dealer’s measure','the bronze one'],holds=[1,.83,1];
export default class Measure extends Bench{
  constructor(life,opts,end){
    const cmp=!!opts?.compare;
    super(life,opts,end,cmp?{title:'Three measures',how:'Left and right choose a measure, Space fills it and pours it into the city’s jug. Then point out the short one with the up key.',touch:'Choose a measure and pour it. Then point out the short one.',buttons:[['left','Before'],['right','Next'],['act','Pour it',true],['up','This one is short']]}
      :{title:'Level, not heaped',how:'Hold Space to pour. Let go a little above the rim, because it settles. Right draws the stick over the top.',touch:'Hold “Pour”. Let go a little above the rim, because it settles. Then the stick.',buttons:[['act','Pour',true],['right','Draw the stick']]});
    this.cmp=cmp;this.n=0;this.all=opts?.rounds??6;this.marks=[];this.level=0;this.flow=0;this.i=0;this.tried=new Map();this.wrong=0;this.settle=.05+.05*grain(1,9);
  }
  press(n,down){
    const s=this.life.host.sound?.bind(this.life.host);
    if(this.cmp){
      if(!down||this.anim>0)return;
      if(n==='left'||n==='right'){this.i=(this.i+(n==='left'?2:1))%3;s?.('next');this.say('This is '+names[this.i]+'.')}
      else if(n==='act'){this.anim=1.5;this.into=0;s?.('act')}
      else if(n==='up'){if(this.tried.size<2)return this.say('You can’t tell from just the one. Pour another.');if(this.i===1)return this.finish(1-.2*this.wrong,'There’s wax in the bottom of it, two fingers deep, with chaff stuck on top. That’s one measure in every twelve that he’s been keeping, and a bit over.');this.wrong++;this.say('There’s nothing wrong with that one. Pour them again, and watch the jug.')}
      return;
    }
    if(n==='act'){if(down&&!this.striking)s?.('act')}
    else if(n==='right'&&down&&!this.striking&&this.level>.3){this.striking=.01;s?.('next')}
  }
  step(dt){
    if(this.cmp){if(this.anim>0){this.anim-=dt;this.into=Math.min(1,(1.5-this.anim)/1.2)*holds[this.i];if(this.anim<=0){this.tried.set(this.i,holds[this.i]);this.say(holds[this.i]<.95?'It stops two fingers short of the line.':'It comes right up to the line.')}}return}
    if(this.striking){this.striking+=dt*1.5;if(this.striking>=1.35){this.striking=0;const gap=Math.max(0,1-(this.level-this.settle)),waste=Math.max(0,this.level-this.settle-1.16),q=Math.max(0,1-gap*6-waste*2.2);this.marks.push(q);
        this.say(gap>.03?'It’s hollow in the middle. That’s somebody’s supper short.':waste>.06?'Half of it’s on the ground.':'Level.');
        this.n++;this.level=0;this.settle=.04+.08*grain(this.n+1,9);if(this.n>=this.all){const s=this.marks.reduce((a,b)=>a+b,0)/this.all;this.finish(s,s>.85?'Kteson writes it down. He doesn’t even check it.':'“That’ll do,” says Kteson. He sweeps up what’s been spilt, and puts it back in the sack.')}}return}
    const want=this.down.has('act')?1:0;this.flow+=(want-this.flow)*(1-Math.exp(-(want?2.2:7)*dt));this.level=Math.min(1.6,this.level+this.flow*dt*(this.calm?.42:.62)*(1+.2*Math.sin(this.t*2.3)));
  }
  // The measure, cut open so that one sees how full it is: staves, two hoops.
  vat(c,x,y,W,H,level,{heap=1,base=0,tone=C.wood,turn=0}={}){
    c.save();c.translate(x,y);if(turn){c.translate(W/2,-H);c.rotate(turn);c.translate(-W/2,H)}const d=Math.max(5,W*.05),L=Math.min(1,level)*(H-d),r=W/2;
    c.fillStyle=C.ink;c.fillRect(-r,-H,W,H);if(level>0){c.save();c.beginPath();c.moveTo(-r,-d-L);if(level>1){const k=(level-1)*H*1.1*heap;c.quadraticCurveTo(0,-H-k*2,r,-H)}else c.quadraticCurveTo(0,-d-L-3,r,-d-L);c.lineTo(r,0);c.lineTo(-r,0);c.closePath();c.clip();seeds(c,-r,-H*1.7,W,H*1.7);c.restore();
      const t=level>1?0:-3;if(level<=1)strokes(c,[[[[-r,-d-L],[0,-d-L+t],[r,-d-L]],2.4,.9,.9]],C.ink)}
    shape(c,[[-r-d,-H,1],[-r,-H,1],[-r,-d-base,1],[r,-d-base,1],[r,-H,1],[r+d,-H,1],[r+d,0,1],[-r-d,0,1]],tone,C.ink,1.4);
    const S=[];for(const q of [-1,1])for(let i=0;i<Math.round(H/16);i++)S.push([[[q*(r+1.5),-14-i*16],[q*(r+d-1.5),-20-i*16]],1.4]);for(let i=0;i<Math.round(W/16);i++)S.push([[[-r+8+i*16,-2],[-r+14+i*16,-d+2]],1.4]);strokes(c,S,C.ink);c.restore();
  }
  draw(c,w,h){
    const k=SILVER,floor=frieze(c,w,h),u=Math.min(w,h*1.4),small=w<620||this.cmp&&w<h*1.25;
    if(this.cmp){
      // On a tall screen the bench stands on a ground of its own, above the jug.
      const T=this.anim>0?(1.5-this.anim)/1.5:0,go=ease(Math.min(1,T/.24))*(1-ease((T-.84)/.16)),jh=h*(small?.38:.47),jx=small?w*.68:Math.min(w/2+u*.42,w-jh*.66),W=small?w*.20:u*.14,H=h*(small?.15:.22),ty=small?h*.30:floor-h*.10,tf=small?ty+h*.075:floor,x0=i=>small?w/2+(i-1)*w*.30:w/2+(i-1)*u*.24-u*.16;
      const a=x0(0)-W*(small?.6:.9),b=x0(2)+W*(small?.6:.9);if(small)strokes(c,[[[[0,tf],[w/2,tf+1],[w,tf]],2.4,1,1]],C.silver);for(const x of [a+W*.3,b-W*.3])shape(c,[[x-9,ty,1],[x+9,ty,1],[x+6,tf,1],[x-6,tf,1]],C.wood,C.ink,1.4);shape(c,[[a,ty,1],[b,ty,1],[b,ty+11,1],[a,ty+11,1]],C.wood,C.ink,1.4);
      const vx=jx-W*.75,px=small?mix(w*.23,Math.max(w*.23,vx-W*.30-h*.15),go):mix(x0(2)+W*.5,jx-jh*.5,.12),vy=floor-jh-H*.62;figure(c,px,floor,h*(small?.52:.62),go>.02?blend('stand','reach',go):'stand',{dress:'exomis',head:'man',cloth:C.white,thin:C.fold,reach:go>.6?{near:[vx-W*.30,vy+H*.30],far:[vx-W*.44,vy-H*.06]}:null});
      const lv=(this.anim>0?this.into:this.tried.get(this.i)??0)*.86;openJar(c,jx,floor,jh,'pot',lv,{k});const ly=floor-jh*(.06+.86*.86);c.setLineDash([9,6]);c.lineWidth=5;c.strokeStyle=C.ink;c.beginPath();c.moveTo(jx-jh*.62,ly);c.lineTo(jx+jh*.62,ly);c.stroke();c.lineWidth=2.6;c.strokeStyle=C.white;c.stroke();c.setLineDash([]);
      if(w>1120){figure(c,w*.085,floor,h*.70,'talk',{dress:'cloak',head:'old',handN:'point',hem:true})}
      [0,2,1].sort((p,q)=>(p===this.i)-(q===this.i)).forEach(i=>{const on=i===this.i,m=on?go:0,x=mix(x0(i),jx-W*.75,m),y=mix(ty-(on?6:0),floor-jh-H*.12,m),left=on&&this.anim>0?1-this.into/holds[i]:1;
        if(on&&m>.98&&left>.02){const X=x+W*.43+1;c.save();c.beginPath();c.moveTo(X-1,y-H);c.lineTo(X+11,y-H-3);c.lineTo(X+14,floor-jh*(.06+.8*lv));c.lineTo(X,floor-jh*(.06+.8*lv));c.clip();c.translate(0,this.still?0:(this.t*260)%60);seeds(c,X-2,y-H-70,18,jh+H*2+70);c.restore()}
        this.vat(c,x,y,W*.86,H,left,{tone:[C.clay,C.wood,C.bronze][i],base:i===1?7:0,turn:m>.98?1.1*Math.min(1,(T-.24)*8)*(1-ease((T-.76)/.08)):0});
        // her bowl has a border, the dealer's is plain, the bronze one has rings
        if(!m){const r=W*.43+Math.max(5,W*.05);if(i===0)strokes(c,[-2,-1,0,1,2].map(q=>[[[x+q*r*.34-4,y-H-3],[x+q*r*.34,y-H-9],[x+q*r*.34+4,y-H-3]],2]),C.lit);if(i===2)for(const q of [-1,1]){c.beginPath();c.arc(x+q*(r+6),y-H*.7,7,0,7);c.strokeStyle=C.bronze;c.lineWidth=3;c.stroke()}}
        if(on&&!m)shape(c,[[x-11,y-H-34,1],[x+11,y-H-34,1],[x,y-H-17,1]],C.pale);
        if(this.tried.has(i))say(c,this.tried.get(i)<.95?'short':'full',x0(i),ty+31,{size:18})});return;
    }
    const W=u*(small?.40:.36),H=h*.36,x=w/2,D=Math.max(5,W*.05),m=h*(small?.67:1),mh=m*.60,lip=floor-H-h*(small?.17:.24),P=this.flow;
    // One pours out of the sack, one writes it down.
    const s=this.striking||0,bx=x-W*.5-D-m*.17;if(!small){figure(c,x+W*1.35,floor,h*.60,'sit',{dir:-1,dress:'cloak',head:'old',under:tablet,handN:'point',hem:true});stool(c,x+W*1.35+h*.05,floor,h*.17,h*.125)}
    const f=P*W*.10;if(P>.04){const y1=floor-D-Math.min(1,this.level)*(H-D);c.save();c.beginPath();c.moveTo(x-f*.4,lip+4);c.lineTo(x+f*.4,lip+4);c.lineTo(x+f*.6,y1);c.lineTo(x-f*.6,y1);c.closePath();c.clip();c.translate(0,this.still?0:(this.t*260)%60);seeds(c,x-W*.1,lip-70,W*.2,h);c.restore()}
    const cut=s>0?Math.max(0,1-s):1,lv=s>0?1+(this.level-1)*cut:this.level;this.vat(c,x,floor,W,H,s>1?Math.min(1,this.level-this.settle):lv);
    // The sack, tipped more or less, in his two arms; for the stick he puts it down.
    const man={dir:1,dress:'exomis',head:'man',cloth:C.white,thin:C.fold},base=floor-h*(small?.12:.10),sack=(X,Y,turn)=>{c.save();c.translate(X,Y);c.rotate(turn);shape(c,[[4,-7],[-m*.05,-m*.030],[-m*.10,-m*.075],[-m*.20,-m*.095],[-m*.27,-m*.055],[-m*.26,m*.015],[-m*.17,m*.045],[-m*.08,m*.03],[2,8]],C.rope,C.ink,1.6);strokes(c,[[[[0,0],[-m*.08,-m*.02],[-m*.17,-m*.03]],2.2],[[[-m*.05,m*.012],[-m*.12,m*.022],[-m*.19,m*.012]],1.8],[[[-m*.05,-m*.022],[-m*.045,m*.016]],3]],C.ink);c.restore()};
    {shape(c,[[bx-m*.18,floor,1],[bx-m*.18,base,1],[bx+m*.15,base,1],[bx+m*.15,floor,1]],C.stone,C.ink,1.4)}
    if(!s){const tip=-.12+.5*P,sx=x-W*.06,on=(u,v)=>[sx+Math.cos(tip)*u-Math.sin(tip)*v,lip+Math.sin(tip)*u+Math.cos(tip)*v];figure(c,bx,base,mh,'reach',{...man,handN:'open',handF:'open',reach:{near:on(-m*.11,m*.035),far:on(-m*.18,m*.05)}});sack(sx,lip,tip)}
    else{const X=x-W*.62+W*1.24*Math.min(1,s),y=floor-H-3,hx=bx+m*.15,hy=base-m*.36;sack(bx-m*.25,floor-m*.265,-1.5);
      {const far=[X,y-m*.05],d=[far[0]-hx,far[1]-hy],l=Math.hypot(...d);strap(c,[[hx-d[0]/l*m*.16,hy-d[1]/l*m*.16],far],9,C.wood,C.ink);figure(c,bx,base,mh,blend('push','lunge',Math.min(1,s)),{...man,reach:{near:[hx,hy],far:[hx+d[0]/l*m*.07,hy+d[1]/l*m*.07]}})}
      c.save();c.translate(X,y);c.rotate(-.08);shape(c,[[-8,4,1],[8,4,1],[9,-m*.09,1],[-9,-m*.09,1]],C.pale,C.ink,1.6);c.restore()}
    tally(c,small?w/2:w*.13,small?34:38,this.n,this.all,14);
  }
}
const tablet=Object.assign((g,J)=>{g.save();g.translate(J.hf[0]+2,J.hf[1]-1);g.rotate(-.5);g.fillStyle=C.wood;g.strokeStyle=C.ink;g.lineWidth=.8;g.fillRect(-7,-2.4,16,2.6);g.strokeRect(-7,-2.4,16,2.6);g.restore()},{still:true});
