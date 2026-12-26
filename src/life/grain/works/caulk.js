// Pitching a seam. The tow is in already. The brush carries hot pitch, and the
// pitch goes cold: hot it runs into the seam, cold it sits on top. Too little
// leaves a hole, too much hangs in drops.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,frieze,lay,say,pen,stroke,strokes,shape,dot,needle,clamp,mix,boxed,trough,framed,hatch} from '../../works-art/brush.js';
import {reachIn} from '../../works-art/figure.js';
import {pole,jar} from '../../works-art/things.js';
const N=26;
export default class Caulk extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'The open seam',how:'Left and right move the brush, hold Space to let the pitch run. When it has gone dull, press up: back into the pot.',touch:'Hold “Let it run” and move along the seam. When it has gone dull: “Into the pot”.',
      buttons:[['left','Left'],['right','Right'],['up','Into the pot'],['act','Let it run',true]]});
    this.x=.04;this.heat=1;this.fill=new Float32Array(N);this.dips=1;this.drop=0;this.told=0;
  }
  press(n,down){if(n==='up'&&down&&!(this.dip>0)){this.dip=.7;this.dips++;this.life.host.sound?.('act')}if(n==='act')this.life.host.sound?.('next')}
  step(dt){
    const d=this.down;if(this.dip>0){this.dip-=dt;if(this.dip<=0){this.heat=1;this.say('It’s smoking. Now!')}return}
    this.heat=Math.max(0,this.heat-dt*(this.calm?.055:.085));
    const go=(d.has('right')?1:0)-(d.has('left')?1:0);this.v=(this.v??0)+(go*.20-(this.v??0))*(1-Math.exp(-9*dt));this.x=Math.max(0,Math.min(1,this.x+this.v*dt));
    if(d.has('act')){
      const i=Math.min(N-1,Math.floor(this.x*N)),run=.35+.65*Math.min(1,this.heat*1.6);
      if(this.heat>.22){this.fill[i]=Math.min(2,this.fill[i]+dt*2.9*run);if(i+1<N)this.fill[i+1]=Math.min(2,this.fill[i+1]+dt*.5*run)}
      else if(this.told!==1){this.told=1;this.say('It’s gone dull. It won’t go in like that. Put it back in the pot.')}
      if(this.fill[i]>1.5&&this.told!==2){this.told=2;this.say('That’s enough there! It’s running down her side.')}
    }
    if(this.heat>.5)this.told=0;
    if(!this.fill.some(f=>f<.55)){const good=this.fill.reduce((a,f)=>a+(f<1.5?1:.45),0)/N,s=Math.max(.35,good-Math.max(0,this.dips-4)*.05);this.finish(s,s>.85?'He runs his thumb along the seam, right to the end. There isn’t a gap in it.':'It isn’t pretty. But neither’s the boat, and it’ll keep the water out.')}
  }
  // The planks from quite near: pale wood with dark lines, the seam across it.
  draw(c,w,h){
    const k=SILVER,y0=h*.52,bend=u=>y0+Math.sin(u*2.6+.3)*h*.05,gap=Math.max(17,h*.040);frieze(c,w,h,{k,border:'tongues',line:false});
    lay(c,'planks',0,0,w,h,c=>{const run=(dy,W)=>{const p=[];for(let u=-.02;u<=1.1;u+=.1)p.push([u*w,bend(u)+dy]);return [p,W,1,1]},L=[],T=[];
      for(const q of [-3,-2,-1,1,2,3]){const dy=q*h*.165;if(y0+dy<h*.12||y0+dy>h*1.06)continue;L.push(run(dy,3.2));for(let i=0;i<9;i++){const u=(i+.5+.5*(q&1))/9;if(u<1)for(const z of [-1,1])L.push([[[u*w-1,bend(u)+dy+z*h*.022],[u*w+1,bend(u)+dy+z*h*.022]],7,1,1])}}
      for(let i=0;i<120;i++){const x=grain(i)*w,y=h*(.1+.9*grain(i,2)),l=40+grain(i,3)*130;if(Math.abs(y-bend(x/w))<gap*1.2)continue;T.push([[[x,y],[x+l*.5,y+2*(grain(i,4)-.5)*3],[x+l,y+1]],1.3])}
      for(const [a,b] of [[.18,.30],[.71,.80],[.44,.16]]){const x=a*w,y=b*h;for(let r=1;r<4;r++)T.push([[[x-r*13,y],[x,y-r*5],[x+r*13,y],[x,y+r*5],[x-r*13,y]],1.4,.8,.8])}
      const top=clamp(h*.042,14,24)+10;c.save();c.beginPath();c.rect(0,top,w,h);c.clip();c.fillStyle=boxed(c,0,-h*.2,w,h*1.9,'#8b9271');c.fillRect(0,top,w,h);
      // every plank is a little round: light along its upper edge, shade along the lower
      const up=[],low=[];for(const q of [-3,-2,-1,0,1,2,3]){const o=q?0:gap/2;up.push(run(q*h*.165+o+4,6));low.push(run(q*h*.165-o-7,12))}c.globalAlpha=.4;strokes(c,up,C.white);c.globalAlpha=.32;strokes(c,low,C.dark);c.globalAlpha=1;
      strokes(c,T,'#626a4c');strokes(c,L,k.line);c.restore();
      // the open seam: dark, with a row of nails on either side
      c.beginPath();for(let u=-.02;u<=1.03;u+=.05)c.lineTo(u*w,bend(u)-gap/2);for(let u=1.03;u>=-.03;u-=.05)c.lineTo(u*w,bend(u)+gap/2);c.closePath();c.fillStyle='#2a2f1c';c.fill();strokes(c,[run(-gap/2,3),run(gap/2,3)],k.line);
      for(let i=0;i<9;i++)for(const q of [-1,1]){const u=(i+.5)/9;dot(c,u*w,bend(u)+q*(gap*.5+h*.035),5,k.line);dot(c,u*w-.6,bend(u)+q*(gap*.5+h*.035)-.6,3.2,C.iron);dot(c,u*w-1.4,bend(u)+q*(gap*.5+h*.035)-1.4,1.2,C.white)}});
    const W=w/N,tow=[],shine=[];for(let i=0;i<N;i++){const f=this.fill[i],x=(i+.5)*W,y=bend((i+.5)/N);if(f<.55)for(let q=0;q<3;q++)tow.push([[[x-W*.6,y-gap*.28+q*gap*.26],[x-W*.1,y-gap*.34+q*gap*.3+grain(i,q)*gap*.22],[x+W*.6,y-gap*.26+q*gap*.26]],3,.6,.6])}
    strokes(c,tow,C.white);
    // What has run in: black and thick, with a light on it; too much hangs down.
    c.beginPath();for(let i=0;i<N;i++){const f=this.fill[i];if(f<=.02)continue;const x=(i+.5)*W,y=bend((i+.5)/N),a=clamp(f*1.7),r=gap*(.16+.40*a)+Math.max(0,f-1)*gap*.22;c.moveTo(x+W*.64,y);c.ellipse(x,y,W*.64,r,0,0,Math.PI*2);if(f>1.4){const l=h*.05*(f-1);c.moveTo(x+5,y+r);c.ellipse(x,y+r+l,5,l+4,0,0,Math.PI*2)}if(f>.5)shine.push([[[x-W*.36,y-r*.46],[x+W*.1,y-r*.52]],2.4])}c.fillStyle=C.ink;c.fill();strokes(c,shine,C.silver);
    // The brush, and how hot it is: bright and smoking, or dull.
    const dip=this.dip>0?Math.sin(this.dip/.7*Math.PI):0,bx=this.x*w,by=bend(this.x)-dip*h*.30,hot=this.heat,on=hot>.22,s=Math.min(h,w*1.2),press=this.down.has('act')&&!dip?3:0;
    const tip=[bx,by-gap*.1+press],grip=[bx+s*.10,by-s*.21],end=[bx+s*.21,by-s*.43];pole(c,[bx+s*.045,by-s*.095],end,s*.030,s*.026,k,'#5f6846',1.8);
    shape(c,[tip,[bx-s*.012,by-s*.045],[bx+s*.012,by-s*.10],[bx+s*.052,by-s*.112],[bx+s*.066,by-s*.075],[bx+s*.036,by-s*.02]],on?`rgb(${mix(70,226,hot)|0},${mix(30,112,hot)|0},${mix(18,38,hot)|0})`:'#33301f',k.line,2.4);strokes(c,[[[[bx+s*.004,by-s*.02],[bx+s*.014,by-s*.06],[bx+s*.034,by-s*.10]],2.2],[[[bx+s*.014,by-s*.018],[bx+s*.032,by-s*.055],[bx+s*.048,by-s*.10]],2.2]],k.line);strokes(c,[[[[bx+s*.014,by-s*.108],[bx+s*.060,by-s*.082]],5,.9,.9]],k.line);
    reachIn(c,grip[0],grip[1],Math.max(6,s*.018),'fist',-2.62,{k,flip:-1,cloth:C.sleeve,long:150});
    if(hot>.3&&!this.still){const L=[];for(let q=0;q<3;q++){const z=this.t*1.3+q*2,x=bx+q*9-8;L.push([[[x,by-s*.10],[x+14*Math.sin(z),by-s*.17],[x+8*Math.sin(z+1),by-s*.25]],4*(hot-.1),.3,.1])}strokes(c,L,C.white)}
    const X=22,Y=h-40,R=180;trough(c,X,Y,R,20);c.fillStyle=on?C.right:C.fold;c.fillRect(X,Y,R*hot,20);if(on)hatch(c,X,Y,R*hot,20);framed(c,X,Y,R,20,k.line);c.fillStyle=k.line;c.fillRect(X+R*.22-2.5,Y-6,5,32);c.fillStyle=C.white;c.fillRect(X+R*.22-1,Y-5,2,30);say(c,on?'hot':'cold',X+R+14,Y+16,{size:19,c:C.ink,align:'left',how:'600'});
  }
}
