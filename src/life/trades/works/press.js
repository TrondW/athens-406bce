// The beam press. He hangs on the end of a tree trunk; at the other end the
// crushed olives, in flat woven bags, give up first dark water, then oil,
// then both at once. What runs out has to be caught in the right jar.
import {Craft} from './craft.js';
import {C,clamp,mix,blend,noise,line,disc,smooth,word} from './art.js';
import {SILVER,shape,strokes,rule} from '../../works-art/brush.js';
import {figure,blend as pose} from '../../works-art/figure.js';
import {masonry,pole,strap,openJar} from '../../works-art/things.js';
const kinds={lees:{c:'#8f574b',name:'bitter water',jar:0},oil:{c:C.oil,name:'oil',jar:1},both:{c:'#a3874e',name:'cloudy',jar:2}};
export default class Press extends Craft{
  static title='The first oil';static trade='At the press';static skill='land';
  static how='Hold to hang on the beam, let go to ease it. Too gentle and nothing runs; too hard and the bags burst. Swing the spout to the right jar as the stream changes: bitter water left, clear oil in the middle, the cloudy rest on the right.';
  static keys=[['act','Hang on the beam'],[['left','right'],'Spout left, Spout right']];
  static open='Listen to the beam. It creaks when it’s had enough.';
  setup(){
    // the run of one pressing: [what, how much of it]
    const lay=[['lees',1.1],['oil',1.5],['both',.7],['oil',2.0],['lees',.7],['oil',1.8],['both',1.1],['oil',1.0],['lees',.9]];this.run=lay.map(([k,n])=>({k,n}));this.total=lay.reduce((a,b)=>a+b[1],0);
    this.p=.15;this.v=0;this.out=0;this.spout=0;this.at=0;this.jars=[{},{},{}];this.vol=[0,0,0];this.bad=[0,0,0];this.burst=0;this.time=0;this.water=false;this.stream=this.loop({low:1300,q:2.3,pink:false});this.lost=0;
  }
  now(o=this.out){let s=0;for(const r of this.run){s+=r.n;if(o<s)return {...r,left:s-o}}return {...this.run.at(-1),left:0}}
  next(){let s=0;for(let i=0;i<this.run.length;i++){s+=this.run[i].n;if(this.out<s)return {k:this.run[i+1]?.k,left:s-this.out}}return {left:0}}
  press(n){if(n==='left'||n==='right'){const j=clamp(this.spout+(n==='right'?1:-1),0,2);if(j!==this.spout){this.spout=j;this.sound('tick',.1)}}}
  touch(w){if(w==='down'&&this.ptr.y>430)this.spout=clamp(Math.round(this.ptr.x/this.gap())+1,0,2)}
  gap(){return this.wide?128:112}
  tick(dt){
    this.time+=dt;const pull=this.on('act')||this.ptr.down&&this.ptr.y<=430;this.v=this.near(this.v,pull?.62:-.50,3.2,dt);this.p=clamp(this.p+this.v*dt,.04,1);
    if(this.p>.8&&!this.warn){this.warn=true;this.sound('creak');this.mutter('The beam’s creaking, and the bags are bulging out at the sides.',1)}if(this.p<.7)this.warn=false;
    if(this.p>.93){this.strain=(this.strain??0)+dt/this.ease;if(this.strain>.45){this.strain=0;this.burst++;this.p=.35;this.v=-.2;this.sound('spill');this.say('One of the bags has burst. There are skins and stones all down the side.');this.lost+=.35;this.muddy=1.4}}else this.strain=0;
    const q=clamp((this.p-.30)/.35)*(this.calm?.20:.27)*(1+.35*clamp((this.p-.65)/.25));this.muddy=Math.max(0,(this.muddy??0)-dt);this.q=q;
    this.at=this.near(this.at,this.spout,13,dt);const k=this.muddy>0?'both':this.now().k;this.k=k;
    if(q>.01){this.out+=q*dt;const j=clamp(Math.round(this.at),0,2);this.vol[j]+=q*dt;if(kinds[k].jar!==j){this.slack=(this.slack??0)+dt;if(this.slack>.26*this.ease)this.bad[j]+=q*dt}else this.slack=0;
      const n=this.next();if(n.k&&n.left<.20&&this.told!==n.k+Math.round(this.out)){this.told=n.k+Math.round(this.out);this.mutter({lees:'It’s gone thin and dark. That’s the bitter water.',oil:'It’s coming slower now, and it’s thicker. That’s oil.',both:'It’s gone cloudy. That’s the rest.'}[n.k],0)}}
    else if(this.time>4)this.mutter('Nothing’s coming. Hang on it harder.',5);
    this.stream.set(q*.22,k==='lees'?2300:k==='oil'?850:1500);if(Math.random()<dt*q*14)this.sound('drip');
    if(!this.water&&this.out>this.total*.62){this.water=true;this.say('She pours warm water over the bags. “Now we’ll get the last of it out,” she says.')}
    if(this.out>=this.total||this.time>(this.calm?200:88))this.sum();
  }
  sum(){const oil=this.vol[1]-this.bad[1],want=this.run.filter(r=>r.k==='oil').reduce((a,b)=>a+b.n,0),got=clamp(oil/want/.92),pure=clamp(1-this.bad[1]/Math.max(.2,this.vol[1])*3.4),done=clamp(this.out/this.total*1.04);
    this.finish((.12+.58*got+.30*pure)*done-.07*this.burst,{oil:Math.max(0,Math.round(got*3)),pure})}
  verdict(s){return s>.85?'She dips a finger in it and tastes it. “Oh, that’s lovely,” she says. “Quick, get some bread!”':s>.62?'She dips a finger in it and tastes it. “That’s good,” she says. “I’ll keep some of that for us.”':s>.36?'“It’ll do for lamps,” she says.':'She tastes it, and pulls a face. “We can grease the cart with it,” she says.'}
  paint(g){
    const F=this.bands(g),show=this.stage==='show',p=this.p,L=this.L,R=this.R,wide=this.wide,fl=wide?F:Math.min(F,590),piv=[wide?-404:-284,258],len=wide?800:552,a=-.07+.12*p,end=[piv[0]+Math.cos(a)*len,piv[1]+Math.sin(a)*len],cx=wide?-190:-150,cy=piv[1]+Math.tan(a)*(cx-piv[0]),ink=C.ink;
    // the wall that the beam is let into, and the floor of the press room
    if(F>fl+6)masonry(g,L,F,this.W,F-fl,(F-fl)/Math.round((F-fl)/38),{long:2.3,key:'floor'});
    const wx=wide?-500:-300,ww=piv[0]-wx+18;masonry(g,wx,fl,ww,fl-piv[1]-22,(fl-piv[1]-22)/6,{long:1.8,key:'room'});masonry(g,wx,piv[1]-22,ww,(fl-piv[1]-22)/3,(fl-piv[1]-22)/6,{long:1.8,key:'above'});
    // press bed, with a channel round it, and the bags
    const by=400;shape(g,[[cx-66,by+26,1],[cx+66,by+26,1],[cx+54,fl,1],[cx-54,fl,1]],C.stone,ink,2.2);strokes(g,[[[[cx-44,by+44],[cx-38,fl-12]],2.4],[[[cx-10,by+60],[cx+12,by+62],[cx+30,by+58]],1.8],[[[cx-26,by+104],[cx-4,by+107]],1.8]],C.thin);
    shape(g,[[cx-108,by-2,1],[cx+108,by-2,1],[cx+128,by+8,1],[cx+98,by+28,1],[cx-98,by+28,1]],C.white,ink,2.2);strokes(g,[[[[cx-94,by+7],[cx+94,by+7]],3,.8,.8]],C.fold);
    const top=cy+30,H=by-2-top,n=6,h=H/n;for(let i=0;i<n;i++){const y=by-2-(i+1)*h,b=72+10*p+(this.strain??0)*18+Math.sin(i*2.1)*4+(p>.8&&!this.still?Math.sin(this.t*30+i)*1.4:0),W=[];shape(g,[[cx-b+7,y],[cx+b-7,y],[cx+b,y+h*.5],[cx+b-7,y+h],[cx-b+7,y+h],[cx-b,y+h*.5]],i%2?C.rope:'#9da277',ink,2);for(let j=-6;j<7;j++)W.push([[[cx+j*b/7.2-3,y+h*.80],[cx+j*b/7.2+4,y+h*.20]],1.9,.6,.4]);strokes(g,W,C.thin)}
    if(this.q>.02)for(let i=0;i<9;i++){const u=((this.still?0:this.t*.9)+noise(i))%1,s=noise(i+5)>.5?1:-1;disc(g,cx+s*(80+10*p),mix(top+10,by,u),3,kinds[this.k??'lees'].c,4)}
    shape(g,[[cx-84,cy+15,1],[cx+84,cy+15,1],[cx+84,cy+30,1],[cx-84,cy+30,1]],C.wood,ink,2);
    // the beam: a whole tree, with the stones on it
    for(const d of [.70,.80]){const x=piv[0]+Math.cos(a)*len*d,y=piv[1]+Math.sin(a)*len*d,r=wide?28:22;line(g,[[x-3,y-14],[x-3,y+46]],6,ink);line(g,[[x-3,y-14],[x-3,y+46]],3,C.white);shape(g,[[x-r*.5,y+44],[x+r*.5,y+44],[x+r,y+44+r*1.1],[x+r*.8,y+44+r*2],[x-r*.8,y+44+r*2],[x-r,y+44+r*1.1]],C.stone,ink,2.2);strokes(g,[[[[x-r*.5,y+44+r*1.2],[x,y+44+r*1.3],[x+r*.4,y+44+r*1.2]],1.8]],C.thin)}
    g.save();g.translate(...piv);g.rotate(a);const bend=p>.8&&!this.still?Math.sin(this.t*26)*1.4:0;shape(g,[[-22,-19,1],[len*.3,-23+bend],[len*.62,-16+bend],[len+18,-12,1],[len+18,12,1],[len*.62,16+bend],[len*.3,21+bend],[-22,19,1]],C.wood,ink,2.6);const G=[];for(let i=0;i<4;i++)G.push([[[-12,-10+i*7],[len*.3,-13+i*7.5+bend],[len*.68,-7+i*4.4+bend],[len+4,-6+i*4]],2.2,.3,.3]);strokes(g,G,C.thin);for(const q of [.45,.62])strokes(g,[[[[len*q-10,1],[len*q-3,-5],[len*q+6,-3],[len*q+10,1]],2.2],[[[len*q-8,3],[len*q,6],[len*q+8,3]],2.2],[[[len*q-3,1],[len*q+3,1]],3]],C.thin);g.restore();
    // Lykos: he hangs on it, or stands under it with his hands up.
    const pull=!show&&(this.on('act')||this.ptr.down&&this.ptr.y<=430);this.hang=(this.hang??0)+((pull?1:0)-(this.hang??0))*(pull?.5:.22);const q=this.hang,M=wide?246:236,up0=wide?0:42,st=fl-up0,hx=end[0]-22,hy=end[1]+13,feet=mix(st,Math.min(st-2,hy+M*1.055),q),up=mix(Math.max(hy,st-M*1.09),hy,q);
    if(up0){shape(g,[[hx-30,st,1],[R+8,st+1,1],[R+8,fl,1],[hx-34,fl,1]],C.stone,ink,2.2);strokes(g,[[[[hx-18,st+16],[hx+6,st+18]],1.8],[[[hx+10,st+30],[hx+34,st+29]],1.8]],C.thin)}
    figure(g,hx+M*.10,feet,M,pose('prop',hanging,q),{dir:-1,dress:'exomis',head:'youth',cloth:C.white,thin:C.fold,handN:q>.5?'fist':'open',handF:q>.5?'fist':'open',reach:{near:[hx,up-4],far:[hx-13,up-3]}});
    // the spout and the three jars, cut open to show what is in them
    const gp=this.gap(),ox=wide?130:62,jx=i=>ox+(i-1)*gp,sx=ox+(this.at-1)*gp,sy=422,jy=530,c=kinds[this.k??'lees'].c;
    pole(g,[jx(0)-(wide?88:68),jy+5],[jx(2)+68,jy+5],10,10,SILVER,C.wood,1.8);for(const s of [jx(0)-(wide?80:60),jx(2)+60])pole(g,[s,jy+10],[s,fl],10,10,SILVER,C.wood,1.6);
    const way=[[cx+112,by+12],[cx+150,by+13],[(cx+150+sx)/2,by+16],[sx-8,sy-13],[sx,sy-2]];strap(g,way,15,C.stone,ink,2);line(g,smooth(way,8),6,this.q>.01?c:C.deep);
    if(this.q>.01&&!show){const thick=this.k==='oil'?8.5:this.k==='both'?6:4,w=this.k==='lees'&&!this.still?3:0,pts=Array.from({length:7},(_,i)=>[sx+Math.sin(this.t*20+i*1.7)*w*(i/6),sy+i*5.4]),W=thick*clamp(this.q*4.5,.5,1.15);line(g,pts,W+3,C.pale);line(g,pts,W,c);if(this.k==='lees')for(let i=0;i<5;i++)disc(g,sx+(noise(i+Math.floor((this.still?0:this.t)*12))-.5)*30,sy+22+noise(i*2+Math.floor((this.still?0:this.t)*12))*14,2.2,C.pale)}
    for(let i=0;i<3;i++){const x=jx(i),on=i===Math.round(this.at),k=['lees','oil','both'][i];openJar(g,x,jy,78,'pithos',clamp(this.vol[i]/[2.7,6.3,1.8][i]),{wet:true,wall:8,c:blend(kinds[k].c,'#6b3f36',clamp(this.bad[i]*1.2))});
      word(g,wide?kinds[k].name:kinds[k].name.replace('bitter ',''),x,jy+22,{size:17,c:on?C.white:C.dim});if(on)strokes(g,[[[[x-26,jy+33],[x+26,jy+33]],3,.7,.7]],C.pale)}
    if(!show){ // how hard he hangs: the hatched part is where it runs
      const mx=wide?-296:70,w=wide?290:320;word(g,p<.32?'too light':p>.8?'too hard':'it runs',mx,this.top+62,{size:20});rule(g,mx-w/2,this.top+82,w,24,[{to:.42},{to:.80,on:true},{to:1}],p,{mark:.93})}
  }
}
const hanging={hip:[0,52],lean:.03,bow:0,head:-.16,near:[13,104],far:[15,105],fn:[7,9,.75],ff:[-13,14,1.1],en:-1,ef:-1,high:1};
