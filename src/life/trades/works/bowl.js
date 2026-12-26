// Raising a bronze bowl. It turns on the stake; every blow has to fall where
// the last one did not. Bronze grows hard under the hammer, and sings higher.
// Then it has to go back into the fire until it is cherry red, and no longer.
// The first two rings are taught: a mark for the note, a word for the heat. On
// the rim nobody says anything any more. Worked bronze goes from gold to grey,
// rings higher, and trembles longer after every blow; one of the three will do.
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,blend,noise,disc,ring,word,ease} from './art.js';
import {SILVER,shape,strokes} from '../../works-art/brush.js';
import {reachIn} from '../../works-art/figure.js';
import {pole,fire} from '../../works-art/things.js';
import {colour} from './kiln.js';
export default class Bowl extends Craft{
  static title='A bowl from a disc';static trade='At the smith’s';static skill='stone';
  static how='The disc turns by itself. Strike when an unbeaten place comes under the hammer, ring after ring, from the middle outwards. When the note climbs, the bronze has gone hard: put it in the fire and take it out at cherry red. At the rim nobody helps you: hard bronze is grey, rings high and trembles for a long time.';
  static keys=[['act','Strike'],['alt','Into the fire, and out']];
  static open='Listen to it. You’ll hear it before you see it.';
  setup(){this.rings=(this.level>1?[8,12,16]:[8,12,14]).map((n,i)=>({n,r:62+i*56,hit:new Float32Array(n)}));this.k=0;this.a=0;this.hard=.05;this.blows=0;this.clean=0;this.crack=0;this.mode='beat';this.T=300;this.sparks=[];this.raise=0;this.swing=0;this.quality=0;this.anneal=[];this.early=0;this.shake=0;this.reduced=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches}
  /** The last ring, where he has only his eyes and his ears. Slow hands keep the marks. */
  get alone(){return this.k===this.rings.length-1&&!this.calm}
  tick(dt){
    this.swing=Math.max(0,this.swing-dt*4.6);this.shake=Math.max(0,this.shake-dt/(.16+1.1*Math.max(0,this.hard-.3)));
    if(this.mode==='fire'){this.T+=(this.T<700?210:150)*dt*(this.calm?.72:1)*(this.alone?this.draught:1);if(this.alone){if(this.T>1010)this.out();return}if(this.T>930)this.mutter('That’s too bright! It’ll melt!',2);if(this.T>1010){this.out()}else if(this.T>780&&this.T<860)this.mutter('Cherry red. Now!',3);return}
    if(this.mode==='quench'){this.wait-=dt;if(this.wait<=0){this.mode='beat';this.say('It’s soft again.')}return}
    const g=this.rings[this.k],step=(this.calm?.80:.62)-.02*this.level;this.a+=dt*TAU/(g.n*step);
    if(this.hard>.78&&!this.alone)this.mutter('Hear that? It’s gone hard. It’ll split if you go on.',4);
  }
  slot(){const g=this.rings[this.k],u=((this.a/TAU*g.n)%g.n+g.n)%g.n,i=Math.round(u)%g.n;return {i,off:Math.abs(u-Math.round(u))}}
  press(n){
    if(n==='act'&&this.mode==='beat'){
      if(this.swing>.45)return;this.swing=1;const g=this.rings[this.k],{i,off}=this.slot(),fresh=g.hit[i]<.3;this.blows++;this.shake=1;this.sound('bronze',this.hard);for(let k=0;k<5;k++)this.sparks.push({a:noise(this.t+k)*TAU,l:1});
      if(fresh){const q=clamp(1-Math.max(0,off-.17)*2.7/this.ease);g.hit[i]=Math.max(.3,q);this.quality+=q;this.clean++}else{g.hit[i]+=1;this.double=(this.double??0)+1;this.mutter('That’s twice in the same place. It’s getting thin there.',2)}
      if(this.hard>.92){this.crack++;if(this.alone)this.rim=(this.rim??0)+1;this.sound('crack');this.say(this.crack>1?'That’s another crack in the rim.':'There’s a nasty little crack. It’s split at the rim.')}
      // Along the rim it is thinner in some places, and hardens faster there.
      this.hard=Math.min(1.1,this.hard+(this.alone?.072+.052*noise(this.blows*3+7):.049)/this.ease);
      if(g.hit.every(h=>h>=.3)){this.k++;this.raise=this.k;if(this.k>=this.rings.length){this.k=this.rings.length-1;return this.sum()}this.a=0;this.say(this.k===1?'It’s starting to look like a bowl. Go further out.':this.calm?'That’s the last ring now, along the rim.':'It’s the rim now, and Dexios has turned his back. “You tell me when it’s done,” he says.')}
    }
    if(n==='alt'){if(this.mode==='beat'){if(this.alone&&this.hard<.5){this.early++;this.wasted=true}this.mode='fire';this.T=430;this.draught=.85+.4*noise(this.blows+11);this.sound('wood');this.say('Into the coals.')}else if(this.mode==='fire')this.out()}
  }
  touch(w){if(w==='down')this.press(this.mode==='fire'?'alt':'act')}
  out(){const T=this.T,q=this.alone?(T<700?.3:T<780?.65:T<890?1:T<950?.5:.1):T<700?.35:T<770?.8:T<900?1:T<960?.6:.1;if(this.alone&&T>=890&&T<=960)this.grain=(this.grain??0)+1;this.anneal.push(q);this.hard=mix(this.hard,0,q);if(T>960){this.crack++;this.say('That was too long. The rim’s gone soft and sagged, and he has to beat it back up.')}else if(this.wasted)this.say('It didn’t need that yet. It was still soft.');else this.say(T<700?'That’s too soon. It’s hardly warm.':T<900?'Cherry red, and into the water with it.':'That was a bit late. It’s gone grainy.');this.wasted=false;this.sound('hiss');this.mode='quench';this.wait=this.calm?.6:1.1;this.steam=this.t}
  sum(){const n=this.rings.reduce((a,b)=>a+b.n,0),even=this.quality/n;this.finish(clamp(even*1.06-.045*(this.double??0)-.11*this.crack-.07*(this.rim??0)-.05*this.early-.08*(this.grain??0)-(this.anneal.length?0:.2)),{cracks:this.crack,fires:this.anneal.length,gives:'bowl'})}
  verdict(s){return s>.85?'He flicks the rim with his fingernail, and holds it to his good ear. “Listen to that!” he says. “That’s a beauty.”':s>.62?'“That’s nice and even,” he says. “I can sell that.”':s>.36?'“It’s a bit lumpy,” he says. “It’ll do for soup.”':'“Well, we can always melt it down,” he says. “I’ve melted down worse. I’ve melted down my own.”'}
  paint(g){
    const F=this.bands(g),wide=this.wide,ink=C.ink,cx=wide?-90:0,cy=300,f=this.mode==='fire',show=this.stage==='show',hot=clamp((this.T-430)/500);
    // the coals, and a few flames over them
    const fx=wide?350:0,fy=F-22,w=wide?270:480;for(const [i,x] of [-.34,-.05,.27].entries())fire(g,fx+x*w,fy-10,(f?74:46)+14*noise(i),this.still?i:this.t+i*2,{wide:.8,n:3});
    for(let i=0;i<36;i++){const x=fx+(noise(i)-.5)*w,y=fy+6-noise(i+3)*22*(1-Math.abs(x-fx)/w*1.4),r=11+noise(i+7)*8,c=blend('#3a160c','#f0692a',.15+.75*noise(i+Math.floor((this.still?0:this.t)*3)*.13));shape(g,[[x-r,y+3],[x-r*.6,y-r*.6],[x+r*.3,y-r*.7],[x+r,y-1],[x+r*.5,y+r*.6],[x-r*.5,y+r*.6]],c,ink,1.8)}
    const x=f?fx:cx,y=f?fy-(wide?150:170):cy,s=f?.62:1,grey=!f&&this.mode==='beat'?.78*clamp((this.hard-.2)/.75):0,base=f?colour(this.T):this.mode==='quench'?'#8c7a62':blend(C.gold,'#939f9b',grey);
    // the stake it lies on
    if(!f){shape(g,[[cx-36,cy+150,1],[cx+36,cy+150,1],[cx+46,F,1],[cx-46,F,1]],C.wood,ink,2.4);strokes(g,[[[[cx-18,cy+200],[cx-22,F-8]],2.4],[[[cx+12,cy+206],[cx+16,F-20]],2.4]],C.thin)}
    g.save();g.translate(x,y);g.scale(s,s);const R=206,pale=blend(base,'#fff6dc',f?.22+.2*hot:.42),dark=blend(base,'#2a130a',.42);
    disc(g,0,0,R,base);if(g.createLinearGradient){const L=g.createLinearGradient(-R*.62,-R*.78,R*.62,R*.78);for(const [q,c] of [[0,'#ffffff6b'],[.34,'#ffffff1c'],[.52,'#ffffff00'],[.53,'#160f0600'],[1,'#160f0680']])L.addColorStop(q,c);disc(g,0,0,R,L)}ring(g,0,0,R-9,3,dark);{const A=[];for(const [r,a,l] of [[R-20,3.5,.9],[R-26,3.8,.4]]){const p=[];for(let j=0;j<7;j++)p.push([Math.cos(a+l*j/6)*r,Math.sin(a+l*j/6)*r]);A.push([p,6,.3,.2])}strokes(g,A,pale)}ring(g,0,0,R,3.6,ink);
    // The deeper it is beaten the more rings stand in it: strokes on the side away from the light.
    if(this.raise){const A=[];for(let i=0;i<this.raise*3;i++){const r=R-16-i*13,p=[];for(let j=0;j<7;j++){const a=.05+1.35*j/6;p.push([Math.cos(a)*r,Math.sin(a)*r])}A.push([p,3.4,.2,.2])}strokes(g,A,dark)}
    g.rotate(-this.a);const light=[],shade=[];
    for(const [k,b] of this.rings.entries())for(let i=0;i<b.n;i++){const a=i/b.n*TAU-Math.PI/2,r=b.r,X=Math.cos(a)*r,Y=Math.sin(a)*r,h=b.hit[i];
      if(h>=.3){ // a facet: pale on the side of the light, a dark line on the other
        const w=TAU*r/b.n*.45,H=Math.min(w,24),t=a+Math.PI/2,c=Math.cos(t),d=Math.sin(t),n=t-this.a,at=u=>{const e=Math.cos(u)*w,v=Math.sin(u)*H;return [X+e*c-v*d,Y+e*d+v*c]},from=q=>Array.from({length:5},(_,j)=>at(q-n-1.1+j*.55));g.beginPath();g.ellipse(X,Y,w,H,t,0,TAU);g.globalAlpha=f?.12:.24;g.fillStyle='#fff3cf';g.fill();g.globalAlpha=1;light.push([from(-2.36),4.4,.2,.2]);shade.push([from(.78),3.6,.2,.2]);if(h>1)shade.push([[at(2.6),at(1.2),at(.2)].map(([p,q])=>[mix(X,p,.5),mix(Y,q,.5)]),4])}
      else if(k===this.k&&!show){const w=Math.min(TAU*r/b.n*.40,20);ring(g,X,Y,w,2,ink);disc(g,X,Y,3.6,ink)}}
    strokes(g,light,pale);strokes(g,shade,dark);
    if(this.crack)strokes(g,Array.from({length:this.crack},(_,i)=>{const a=2.1+i*1.7;return [[[Math.cos(a)*R,Math.sin(a)*R],[Math.cos(a+.05)*(R-22),Math.sin(a+.05)*(R-22)],[Math.cos(a-.03)*(R-50),Math.sin(a-.03)*(R-50)]],7,1,.1]}),ink);
    g.restore();
    if(this.mode==='beat'&&!show){ // the hammer stands over the top of the ring
      const r=this.rings[this.k].r,up=this.swing>.75?0:ease(1-this.swing/.75)*46,hx=cx,hy=cy-r-up,{off,i}=this.slot(),ready=off<.24&&this.rings[this.k].hit[i]<.3;
      if(ready){ring(g,cx,cy-r,27,8.5,ink);ring(g,cx,cy-r,27,4.6,C.white)}else{ring(g,cx,cy-r,27,4,ink);ring(g,cx,cy-r,27,1.6,C.pale)}
      const q=(u,v)=>[hx+u*Math.cos(.12)-v*Math.sin(.12),hy-8+u*Math.sin(.12)+v*Math.cos(.12)];pole(g,q(6,-22),q(214,-66),13,13,SILVER,C.wood,2.2);shape(g,[[...q(-19,-37),1],[...q(20,-37),1],[...q(16,4),1],[...q(-16,4),1]],C.iron,ink,2.6);strokes(g,[[[q(-10,-31),q(-8,-2)],3.4,.7,.5]],C.white);const k=wide?1:.76,h=q(176*k,-58*k);reachIn(g,h[0]-2,h[1],5.2,'fist',Math.PI-.20,{flip:-1,cloth:C.sleeve,long:(this.W/2-h[0])/5.2+8});
      if(this.swing>.8)strokes(g,this.sparks.map(p=>[[[hx+Math.cos(p.a)*30,cy-r+Math.sin(p.a)*24],[hx+Math.cos(p.a)*54,cy-r+Math.sin(p.a)*42]],4,.9,.2]),'#ffe7b0');else this.sparks.length=0;
    }
    if(f&&this.alone&&this.T>=780){const q=clamp((this.T-780)/60);g.globalAlpha=q;strokes(g,Array.from({length:9},(_,i)=>{const u=(noise(i)+this.t*.9)%1,X=x+(noise(i+5)-.5)*210;return [[[X,y-20-u*120],[X+9,y-28-u*120]],4*(1-u)+1]}),'#ffe2aa');g.globalAlpha=1}
    if(f){if(!this.alone)word(g,this.T<700?'dark':this.T<770?'dull red':this.T<900?'cherry red':this.T<960?'orange':'too bright',wide?fx:0,y-150,{size:24});
      const h=[x+(wide?112:150),y-104];pole(g,[x+64,y-44],[h[0]+34,h[1]-28],8,8,SILVER,C.iron,2);pole(g,[x+78,y-22],[h[0]+42,h[1]-14],8,8,SILVER,C.iron,2);reachIn(g,h[0]-2,h[1]+4,5,'fist',Math.PI-.75,{flip:-1,cloth:C.sleeve,long:70})}
    if(!f&&!show&&this.shake>0){const n=1+Math.round(3*clamp((this.hard-.25)/.6)),w=(this.reduced||this.still?0:Math.sin(this.t*70)*2.4)*this.shake,A=[];for(let i=0;i<n;i++)for(const e of [0,Math.PI]){const p=[];for(let j=0;j<7;j++){const a=e-.62+1.24*j/6,r=R+13+i*11+w;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}A.push([p,3.8-i*.5,.2,.2])}strokes(g,A,C.pale)}
    if(this.steam&&this.t-this.steam<1.6){const u=(this.t-this.steam)/1.6,A=[];for(let i=0;i<9;i++){const X=cx+(noise(i)-.5)*260,Y=cy-20-u*150-noise(i+2)*60,p=[];for(let j=0;j<5;j++)p.push([X+Math.sin(j*1.5+i+u*4)*12,Y-j*20]);A.push([p,11*(1-u)+2,.2,.1])}g.globalAlpha=.8*(1-u);strokes(g,A,C.pale);g.globalAlpha=1}
    if(!show&&!this.alone){const mx=wide?-410:-262,my=300,h=200,v=Math.min(1,this.hard),yy=my+h/2-h*v;g.fillStyle=C.silver;g.fillRect(mx-1.5,my-h/2,3,h);g.fillRect(mx-8,my-h/2,16,3);g.fillRect(mx-8,my+h/2-3,16,3);g.fillStyle=C.pale;g.fillRect(mx-15,my+h/2-h*.78-2,30,4);disc(g,mx,yy,10,ink);disc(g,mx,yy,8,C.white);word(g,this.hard>.78?'hard':this.hard>.45?'firm':'soft',mx+(wide?0:10),my+h/2+28,{size:20});word(g,'the note',mx+(wide?0:16),my-h/2-24,{size:17,c:C.dim})}
  }
}
