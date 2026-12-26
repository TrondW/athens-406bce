// The bell oven. Six loaves under the hot lid, and none of them ready when
// the others are: the back is hotter than the front. Take each one when it
// is right, put the next one in its place, and people will wait in the street.
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,blend,noise,disc,ring,word,ease,legible} from './art.js';
import {SILVER,shape,strokes,lay,plate} from '../../works-art/brush.js';
import {figure,blend as pose} from '../../works-art/figure.js';
import {pole,strap,fire} from '../../works-art/things.js';
const HOT=[1.25,1.42,1.20,.88,1.0,.84];
export const state=b=>b<.72?'pale':b<.90?'nearly':b<=1.14?'right':b<=1.36?'dark':'black';
export default class Bread extends Craft{
  static title='Hot bread';static trade='At the oven';static skill='land';
  static how='Go along the loaves and take each one out when it is golden and steams from the cross. Then the next goes into the empty place. The three at the back are the first. People buy what is hot.';
  static keys=[[['left','right','up','down'],'Left, Right, Back, Front'],['act','Take out, put in']];
  static open='Don’t just look at it. Smell it.';
  setup(){this.place=[0,1,2,3,4,5].map(i=>({b:i<3?.22-.12*i:.02*i,on:true,r:HOT[i]*(.94+.12*noise(i+this.life.s.slot))}));this.at=1;this.left=this.level>1?12:10;this.out=[];this.time=0;this.wait=[];this.sold=0;this.coin=0;this.fly=[];this.heat=this.loop({low:240,q:.8});this.need=.8;this.hands=0}
  go(){this.heat.set(.07)}
  pos(i){const w=this.wide?1:.92;return [(i%3-1)*136*w,i<3?268:378]}
  press(n){
    const c=this.at%3,r=this.at>=3?1:0;if(n==='left')this.at=r*3+(c+2)%3;if(n==='right')this.at=r*3+(c+1)%3;if(n==='up')this.at=c;if(n==='down')this.at=c+3;if(['left','right','up','down'].includes(n))this.sound('tick',.1);
    if(n==='act')this.take();
  }
  touch(w){if(w!=='down')return;let b=1e9,j=0;for(let i=0;i<6;i++){const [x,y]=this.pos(i),d=Math.hypot(this.ptr.x-x,this.ptr.y-y);if(d<b){b=d;j=i}}if(b<80){this.at=j;this.take()}}
  take(){
    if(this.hands>0)return;const p=this.place[this.at];this.hands=.22;this.sound('peel');
    if(p.on){const s=state(p.b),q=s==='right'?1:s==='nearly'?.72:s==='dark'?.6:s==='pale'?.25:0;this.out.push(q);p.on=false;this.sound('loaf');this.fly.push({t:0,from:this.pos(this.at),b:p.b});this.last=s;
      this.say({pale:'It’s still grey. His thumb’s left a hole in it.',nearly:'It’s a bit early. It’s soft in the middle, but it’ll sell.',right:['He knocks on it, and it sounds hollow. That’s how it should be.','That one’s sold before he’s put it down.','A boy’s come round the corner after the smell.'][this.out.length%3],dark:'It’s a bit dark. Somebody’ll like it like that.',black:'It’s black. That one’s for the sparrows.'}[s]);
      if(q>.5){this.sold++;this.coin+=1}}
    else if(this.left>0){this.left--;p.on=true;p.b=0;this.sound('loaf');this.mutter(this.left?'In with the next.':'That was the last of the dough.',1)}
  }
  tick(dt){
    {const [x,y]=this.pos(this.at);this.px=this.near(this.px??x,x,24,dt);this.py=this.near(this.py??y,y,24,dt)}this.time+=dt;this.hands=Math.max(0,this.hands-dt);const k=(this.calm?.066:.108)*(1+.04*this.level);for(const p of this.place)if(p.on)p.b+=dt*k*p.r;for(const f of this.fly)f.t+=dt*1.5;this.fly=this.fly.filter(f=>f.t<1);
    if(this.place.some(p=>p.on&&p.b>1.2&&p.b<1.4))this.mutter('Something’s burning.',3);
    const all=this.left<=0&&this.place.every(p=>!p.on);if(all||this.time>(this.calm?170:80)){for(const p of this.place)if(p.on)this.out.push(p.b>.8&&p.b<1.2?.8:.2);this.sum()}
  }
  sum(){const n=(this.level>1?12:10)+6,s=this.out.reduce((a,b)=>a+b,0)/n;this.finish(clamp(s*1.05),{loaves:this.out.length,good:this.out.filter(q=>q>.6).length,left:this.left,gives:'bread'})}
  verdict(s){return s>.85?'There’s nothing left on the board but crumbs. “All of it!” she says. “You can come again tomorrow.”':s>.62?'“Two for the donkey,” she says. “The rest were fine.”':s>.36?'“We sold them,” she says. “People were hungry, thank goodness.”':'“Oh dear,” she says. “Well, everybody burns their first ones. I did.”'}
  paint(g){
    const F=this.bands(g),wide=this.wide,show=this.stage==='show',cy=330,ink=C.ink;
    // coals round the baking floor, the lid raised above it
    for(let i=0;i<9;i++){const a=.16+i/8*2.82,x=Math.cos(a)*256,y=cy-Math.sin(a)*160;fire(g,x,y+4,38+16*noise(i),this.still?i:this.t+i*1.7,{wide:.7,n:1})}
    for(let i=0;i<58;i++){const a=i/58*TAU+noise(i)*.05,r=1+noise(i+2)*.09,x=Math.cos(a)*262*r,y=cy+Math.sin(a)*172*r,q=10+noise(i+5)*8;shape(g,[[x-q,y+2],[x-q*.5,y-q*.6],[x+q*.4,y-q*.6],[x+q,y],[x+q*.4,y+q*.6],[x-q*.6,y+q*.6]],blend('#3a160c','#ff7a2e',.12+.8*noise(i+Math.floor((this.still?0:this.t)*2.5)*.17)),ink,1.6)}
    lay(g,'ovenfloor',-246,cy-160,492,320,g=>{disc(g,0,cy+4,240,C.earth,152);ring(g,0,cy+4,240,2.4,ink,152);disc(g,0,cy-4,234,'#a9684a',146);ring(g,0,cy-4,234,2,ink,146);const S=[];for(let i=0;i<46;i++){const a=noise(i)*TAU,r=Math.sqrt(noise(i+.3))*.9,x=Math.cos(a)*r*226,y=cy-4+Math.sin(a)*r*138;S.push([[[x-12,y],[x,y-2],[x+10+18*noise(i+.6),y+1]],2])}strokes(g,S,'#86492f')});
    g.save();g.translate(0,15);lay(g,'ovenlid',-222,-14,444,172,g=>{shape(g,[[-214,132],[-204,86],[-150,42],[-70,20],[0,14],[70,20],[150,42],[204,86],[214,132],[120,150],[0,154],[-120,150]],C.clay,ink,2.4);disc(g,0,134,204,'#2a130b',18);ring(g,0,134,204,2,ink,18);strokes(g,[[[[-196,102],[-100,122],[0,126],[100,122],[196,102]],3.4,.5,.5],[[[-188,92],[-96,112],[0,116],[96,112],[188,92]],1.8,.5,.5],[[[-60,42],[-20,34],[30,34]],2]],ink);strokes(g,[[[[60,60],[110,72],[148,90]],2.4],[[[-120,66],[-70,54]],2.4],[[[-20,70],[40,72]],2.2]],C.earth);strap(g,[[-36,20],[-30,-6],[30,-6],[36,20]],13,C.clay,ink,2.2)});g.restore();
    this.place.forEach((p,i)=>{const [x,y]=this.pos(i),s=i<3?.90:1.04;if(p.on)this._loaf(g,x,y,s,p.b,i);else if(!show){g.setLineDash([8,7]);ring(g,x,y,44*s,2.6,ink,30*s);g.setLineDash([])}});
    if(!show){const x=this.px??0,y=this.py??268,p=this.place[this.at];
      // the peel that goes under it
      pole(g,[x+34,y+27],[x+206,y+(this.at<3?222:176)],11,13,SILVER,C.wood,2);shape(g,[[x-40,y+22,1],[x+34,y+18,1],[x+50,y+34],[x+30,y+40],[x-28,y+38,1]],C.wood,ink,2);
      ring(g,x,y,60,8,ink,43);ring(g,x,y,60,4,C.white,43);const size=legible(20);if(p.on)plate(g,{pale:'dough',nearly:'nearly',right:'golden',dark:'dark',black:'burnt'}[state(p.b)],x,y+66,{size});else if(this.left)plate(g,'put one in',x,y,{size})}
    // board: what has been sold, and what is still dough
    const by=wide?500:548;if(wide){for(const s of [-1,1]){pole(g,[s*372-116,by+6],[s*372+116,by+6],12,12,SILVER,C.wood,1.8);for(const d of [-96,96])pole(g,[s*372+d,by+12],[s*372+d*1.05,F],9,8,SILVER,C.wood,1.6)}
      for(let i=0;i<this.left;i++)this._loaf(g,-462+(i%6)*36,by-13-Math.floor(i/6)*25,.37,0,9);word(g,this.left?'dough':'no more dough',-372,by+34,{size:18,c:C.dim});
      this.out.slice(-12).forEach((q,i)=>this._loaf(g,282+(i%6)*36,by-13-Math.floor(i/6)*25,.37,q>=1?1:q>.7?.8:q>.5?1.3:q>.1?.4:1.7,9));word(g,'on the board',372,by+34,{size:18,c:C.dim});
      // people waiting
      const n=Math.min(3,Math.floor(this.sold/2)+1),fy=by-108;g.fillStyle=C.silver;g.fillRect(284,fy,216,2.4);for(let i=0;i<n;i++)figure(g,330+i*62,fy,[196,176,190][i],pose('stand',i===1?'talk':'give',[.45,.6,.2][i]),{dir:-1,dress:['cloak','peplos','tunic'][i],head:['old','woman','youth'][i],hem:i===1,wears:i===1?'veil':undefined,handN:'open'})}
    else word(g,this.left+' still to bake, '+this.out.length+' out',0,F-22,{size:19});
    for(const v of this.fly){const k=ease(v.t),x=mix(v.from[0],wide?372:0,k),y=mix(v.from[1],wide?by-20:this.B,k)-Math.sin(k*Math.PI)*120;this._loaf(g,x,y,mix(1,.4,k),v.b,9)}
  }
  _loaf(g,x,y,s,b,i){
    const c=b<.9?blend('#f0e6cd','#e0a552',clamp((b-.15)/.75)):b<1.14?blend('#e0a552','#c07a34',(b-.9)/.26):blend('#b9702c','#24140d',clamp((b-1.16)/.4)),r=44*s*(.86+.14*clamp(b*1.6)),h=30*s*(.80+.2*clamp(b*1.6)),u=b>1.3?'#8a5a3a':C.ink;
    disc(g,x,y,r,c,h);if(s>.5){const p=[];for(let j=0;j<6;j++){const a=.25+j*.42;p.push([x+Math.cos(a)*r*.88,y+Math.sin(a)*h*.86])}strokes(g,[[p,4*s,.2,.2]],blend(c,'#5a2a10',.45))}
    const w=(2+2.8*clamp(b))*s,L=[];for(let k=0;k<2;k++){const a=k*Math.PI/2+.62,o=(noise(i*5+k)-.5)*4*s;L.push([[[x+Math.cos(a)*r*.80,y+Math.sin(a)*h*.80],[x+o,y+o],[x-Math.cos(a)*r*.80,y-Math.sin(a)*h*.80]],w,.4,.4])}strokes(g,L,b>.72&&b<=1.3?'#7a4218':u);
    ring(g,x,y,r,2.4*Math.max(.7,s),b>1.3?C.clay:C.ink,h);if(b>1.16&&s>.5)for(let k=0;k<4;k++)disc(g,x+(noise(i*7+k)-.5)*r*1.3,y+(noise(i*5+k)-.5)*h*1.2,4.6*s,'#170c07');
    if(state(b)==='right'&&s>.5)strokes(g,[-1,0,1].map(k=>{const o=this.still?0:Math.sin(this.t*3+k)*4;return [[[x+k*16,y-h*.7],[x+k*16+6+o,y-h*.7-14],[x+k*16-4-o,y-h*.7-28],[x+k*16+3,y-h*.7-44]],5,.3,.1]}),C.white);
  }
}
