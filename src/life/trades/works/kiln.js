// Firing a kiln in three phases: with air, without air, and with air again.
// Nothing tells him the heat but the colour in the spy hole, and what has
// been done cannot be undone. Temperatures and colours follow the usual
// account of Attic black gloss (Noble; Kingery; oxidising to about 900, reducing
// about 900 to 945, reoxidising while it cools; above about 975 the gloss is
// lost). Hours are pressed into a minute and a half.
import {outdoors} from '../../../living/outdoors.js';
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,blend,noise,line,disc,ring,word,ease,under} from './art.js';
import {SILVER,shape,strokes,lay,boxed} from '../../works-art/brush.js';
import {figure,blend as pose} from '../../works-art/figure.js';
import {jarLine,pole,fire} from '../../works-art/things.js';
const DOME='#a9684a'; // the clay the kiln is built of
const glow=[[560,'#2a0d08','black'],[650,'#4d120a','a dull red'],[740,'#8c1f0c','blood red'],[820,'#c43a10','cherry'],[880,'#e8641a','orange'],[930,'#f68c28','bright orange'],[985,'#ffc04c','yellow'],[1050,'#fff0b0','nearly white']];
export const colour=T=>{for(let i=1;i<glow.length;i++)if(T<glow[i][0]){const a=glow[i-1],b=glow[i];return blend(a[1],b[1],(T-a[0])/(b[0]-a[0]))}return glow.at(-1)[1]};
export const called=T=>{let n=glow[0][2];for(const [t,,w] of glow)if(T>=t-18)n=w;return n};
export default class Kiln extends Craft{
  static title='The firing';static trade='At the kiln, by night';static skill='clay';
  static how='First with air, until the glow is bright orange: everything is red. Then shut the vent and throw green wood: everything goes black. When the painted parts have closed, open again: the clay turns red, and the paint stays black. He has three trial sherds to hook out and look at.';
  static keys=[['act','Dry wood'],['alt','Green wood'],['up','Vent'],['left','Hook out a trial']];
  static open='Slowly, to begin with. They’re still damp inside.';
  setup(){this.gale=clamp((outdoors.wind-1.3)/.6);if(this.gale>.2&&!this.opts.open)this.opts={...this.opts,open:'The wind’s blowing right into the vent. It’ll get through a lot of wood tonight, and it won’t burn evenly.'};this.T=600;this.f=.25;this.open=true;this.smoke=0;this.ox=1;this.body=0;this.black=0;this.seal=0;this.over_=0;this.cracks=0;this.crack=0;this.trials=3;this.trial=null;this.time=0;this.embers=[];this.roar=this.loop({low:420,q:.8});this.phase=1}
  press(n){
    if(n==='act'){if(this.t-(this.fed??-9)<.35)return;this.fed=this.t;this.f=Math.min(1.25,this.f+.26);this.logs=(this.logs??0)+1;this.sound('wood');for(let i=0;i<10;i++)this.embers.push({x:0,y:0,a:noise(this.t*9+i)*TAU,v:20+noise(i+this.t)*60,l:1})}
    if(n==='alt'){if(this.t-(this.fed??-9)<.35)return;this.fed=this.t;this.f=Math.min(1.25,this.f+.09);this.smoke=1;this.sound('green');if(this.open)this.mutter('It’s all going up the vent.',1)}
    if(n==='up'||n==='down'){this.open=!this.open;this.sound('vent');this.say(this.open?'The vent’s open. The fire roars up.':'The vent’s shut. It goes quiet in there.');if(!this.open&&this.phase===1)this.phase=2;else if(this.open&&this.phase===2)this.phase=3;this.moved=this.t}
    if(n==='left'||n==='right'){if(!this.trials)return this.say('That was the last trial. He’ll have to guess from here.');if(this.trial&&this.trial.t<2.2)return;this.trials--;this.trial={t:0,body:this.body,black:this.black,seal:this.seal};this.sound('peel');
      this.say(this.phase===1?(this.T<840?'It’s all red, and it’s dull. That’s not hot enough yet.':'It’s all red, and it rings when he taps it. Now he can shut the vent.'):this.phase===2?(this.seal>.95?'It’s black all over, and the paint’s shiny. That’s what he’s after. Now let the air in.':this.body>.7?'It’s black all over, but the paint’s still dull. It needs longer.':'It’s brown. It needs more smoke, and no air.'):this.body<.2?(this.seal>.9?'The clay’s red and the paint’s black. That’s it!':'The clay’s red, but the paint’s gone brown as well.'):'The clay’s still grey. It needs more air, and it has to stay hot.')}
  }
  tick(dt){
    this.time+=dt;const k=dt/(this.calm?1.25:1),v=this.open?1:.52;this.f=Math.max(0,this.f-k*(.105+.10*this.f)*(1+.35*this.gale));
    const up=31*this.f*(this.open?1+.28*this.gale*Math.max(0,Math.sin(this.time*.9)+.3*Math.sin(this.time*2.3)):.72)-(this.T-560)*.022*v;this.T=Math.max(480,this.T+up*k);this.smoke=Math.max(0,this.smoke-k*(this.open?.30:.10));
    const air=this.open?1-1.2*this.smoke:-.25-.75*this.smoke;this.ox+=(air-this.ox)*Math.min(1,k*1.6);const hot=clamp((this.T-690)/140);
    this.body=clamp(this.body+k*hot*(this.ox<0?.22*-this.ox:-.17*this.ox));
    if(this.seal<1)this.black=clamp(this.black+k*hot*(this.ox<0?.24*-this.ox:-.20*this.ox*(1-.9*this.seal)));
    if(this.ox<-.35&&this.T>865)this.seal=clamp(this.seal+k*.115*(-this.ox)*(this.T>890?1:.6));
    const band=this.calm?1010:985;if(this.T>band){this.over_=clamp(this.over_+k*(this.T-band)/320);this.mutter('It’s gone yellow. That’s much too hot. Let it cool down.',4);if(this.over_>.35)this.seal=Math.max(0,this.seal-k*.05)}
    const rate=up;if(rate>(this.calm?23:19)&&this.T<780){this.crack+=k*(rate-16)*.075;if(this.crack>1){this.crack=0;this.cracks++;this.sound('crack');this.say('Something goes crack in there. That was one of the pots.')}}
    this.roar.set(.05+.11*this.f*(this.open?1:.5),this.open?520:260);
    if(this.phase===1&&this.T>905&&this.T<985)this.mutter('It’s bright orange. If he’s going to shut the vent, it’s got to be now.',7);
    else if(this.phase===2&&this.T<858)this.mutter('It’s cooling down. At cherry red the paint won’t turn.',6);
    else if(this.phase===2&&this.seal>.98&&this.t-(this.moved??0)>3)this.mutter('The vent’s been shut for a good while now.',7);
    else if(this.phase===2&&this.smoke<.15)this.mutter('There’s hardly any smoke left.',6);
    else if(this.phase===3&&this.T<740&&this.body>.2)this.mutter('It’s too cold. Nothing’s happening in there any more.',5);
    else if(this.phase===1&&this.T<640&&this.time>8)this.mutter('It needs wood.',6);
    if(this.phase===3&&(this.body<.05||this.T<690)&&this.t-this.moved>4||this.time>(this.calm?260:130))this.sum();
  }
  sum(){const paint=this.seal>.92?1:this.black*(.35+.5*this.seal),s=(.12+.88*paint)*(.35+.65*(1-this.body))*(1-.75*this.over_)*(1-.09*this.cracks);this.paintBlack=paint;this.finish(this.phase<3?s*.6:s,{survive:clamp(1-.12*this.cracks-(s<.35?.35:0)),phase:this.phase})}
  verdict(s){return s>.85?'In the morning they unpack it, and every single one’s come out right. The black’s so shiny that Pistias can see his own nose in it.':s>.62?'Most of them have come out well. Two have got brown patches, where they were touching.':s>.35?'They’ll hold water. But the black’s come out brown, and it doesn’t shine.':this.over_>.4?'They’re all over blisters, and the black’s gone red again.':'They’re grey and sooty, the whole lot. Pistias says it happens to everybody. He says it several times.'}
  paint(g){
    const F=this.bands(g),wide=this.wide,kx=wide?-235:-120,ky=F-60,T=this.T,c=colour(T),show=this.stage==='show',ink=C.ink;
    lay(g,'stars'+wide,this.L,this.top,this.W,190,g=>{for(let i=0;i<34;i++)disc(g,mix(this.L,this.R,noise(i*3.3)),this.top+24+noise(i*5.7)*150,.9+noise(i)*1.3,C.pale)});
    this._smoke(g,kx,ky-262);
    // the kiln: a dome of clay with its mouth and its vent
    lay(g,'kiln',kx-160,ky-270,320,334,g=>{
      shape(g,[[kx-22,ky-222,1],[kx-24,ky-262,1],[kx+24,ky-262,1],[kx+22,ky-222,1]],DOME,ink,2);shape(g,[[kx-132,ky+60,1],[kx-140,ky-30],[kx-122,ky-120],[kx-76,ky-194],[kx-22,ky-226],[kx+22,ky-226],[kx+76,ky-194],[kx+122,ky-120],[kx+140,ky-30],[kx+132,ky+60,1]],DOME,ink,2.4);
      const L=[],S=[];for(let i=0;i<7;i++){const y=ky+26-i*36,b=[136,140,136,126,110,88,58][i];L.push([[[kx-b+3,y],[kx-b*.4,y+9],[kx+b*.4,y+9],[kx+b-3,y]],2.4,.6,.6])}
      for(let i=0;i<34;i++){const r=Math.floor(noise(i+.2)*6),y=ky+16-r*36,b=[128,132,126,114,96,72][r],x=kx-14+(noise(i+.5)*2-1)*(b-24);S.push([[[x,y],[x+12+14*noise(i+.8),y-2+4*noise(i+.9)]],2])}strokes(g,S,'#75503d');strokes(g,L,ink)});
    if(!this.open)shape(g,[[kx-34,ky-262,1],[kx+34,ky-262,1],[kx+26,ky-278],[kx-26,ky-278]],C.lit,ink,2.2);
    else{disc(g,kx,ky-262,20,blend('#130c08',c,.8*clamp((T-600)/300)),5);ring(g,kx,ky-262,20,2,ink,5);shape(g,[[kx+34,ky-214,1],[kx+84,ky-186,1],[kx+76,ky-172],[kx+30,ky-198]],C.lit,ink,2)}
    // the stoking mouth
    const mouth=()=>{g.beginPath();g.moveTo(kx-46,ky+60);g.lineTo(kx-46,ky+8);g.arc(kx,ky+8,46,Math.PI,0);g.lineTo(kx+46,ky+60);g.closePath()};mouth();g.fillStyle='#1a0c07';g.fill();g.save();g.clip();fire(g,kx,ky+62,22+74*this.f,this.still?1:this.t*1.4,{wide:.95,n:3});g.restore();mouth();g.strokeStyle=ink;g.lineWidth=3;g.stroke();
    // The boy with the wood: he goes down when he pushes it in.
    if(wide){const u=clamp((this.t-(this.fed??-9))*1.7),H=236,x=kx+214,q=1-ease(u),h=[x-66-28*q,F-88+34*q];if(!show&&u<1)pole(g,[h[0]+34,h[1]-10],[h[0]-52+46*u,h[1]+16],11,8,SILVER,this.smoke>.6?C.leaf:C.wood,1.6);figure(g,x,F,H,pose('stand','reach',.35+.65*q),{dir:-1,dress:'exomis',head:'youth',reach:{near:h,far:[h[0]+13,h[1]-2]}});for(let i=0;i<5;i++)pole(g,[x+56+i%2*8,F-7-i*11],[x+142-i*5,F-9-i*11],11,9,SILVER,C.wood,1.6)}
    // The spy hole: what he sees when he puts his eye to it. Its colour is the only thing that tells him the heat.
    const X=wide?265:120,Y=205,R=wide?148:128;disc(g,X,Y,R+20,boxed(g,X-R,Y-R,2*R,2*R,DOME));ring(g,X,Y,R+20,2,ink);strokes(g,Array.from({length:11},(_,i)=>{const a=i/11*TAU,b=a+.34;return [[[X+Math.cos(a)*(R+11),Y+Math.sin(a)*(R+11)],[X+Math.cos((a+b)/2)*(R+11.6),Y+Math.sin((a+b)/2)*(R+11.6)],[X+Math.cos(b)*(R+11),Y+Math.sin(b)*(R+11)]],2.4]}),ink);
    disc(g,X,Y,R,blend(c,'#1a0805',.34));disc(g,X,Y+8,R*.84,c);disc(g,X,Y+26,R*.52,blend(c,'#fff2c0',.22*clamp((T-820)/200)));ring(g,X,Y,R,3,ink);
    g.save();g.beginPath();g.arc(X,Y,R,0,TAU);g.clip();const clay=blend('#c56a38','#2b2422',this.body),gloss=blend('#94441f','#0d0a0a',this.seal>=1?1:this.black),lit=clamp((T-600)/420);
    for(const [i,[px,py,s]] of [[-28,-14,.74],[42,-18,.76],[-62,52,1],[70,48,.95],[6,64,1.15]].entries())this._cup(g,X+px,Y+py,s*46,blend(clay,c,.42*lit),blend(gloss,c,(this.seal>=1?.22:.34)*lit),i<this.cracks);
    const m=clamp(this.smoke*(this.open?.35:.85)+(this.open?0:.15));if(m>.04){const L=[];for(let i=0;i<9;i++){const u=this.still?i*.7:this.t*.5+i*1.9,x=X-R*1.1,y=Y-R*.8+i*R*.2,p=[];for(let j=0;j<7;j++)p.push([x+j*R*.38,y+Math.sin(u+j*1.25)*13]);L.push([p,4+26*m,.5,.3])}g.globalAlpha=.25+.5*m;strokes(g,L,'#1a1110');g.globalAlpha=1}g.restore();
    word(g,show?'':'The glow: '+called(T),X,wide?Y+R+48:Y-R-76,{size:22});word(g,show?'':(this.open?'vent open':'vent shut')+(this.smoke>.3?', thick smoke':this.smoke>.08?', thin smoke':''),X,wide?Y+R+48+under(28):Y-R-76+under(32),{size:18,c:C.dim});
    if(!show)for(let i=0;i<3;i++)this._sherd(g,X-46+i*46,Y+R+(wide?88+under(28):60),.55,i<this.trials?null:{gone:true});
    if(this.trial&&!show){this.trial.t+=this.dt;const k=ease(this.trial.t/.5),f=clamp(4.2-this.trial.t);if(f>0){g.globalAlpha=f;const y=wide?410:480,x=wide?70:mix(120,-10,k),a=mix(X,x,k),b=mix(Y,y,k);pole(g,[a+150,b-120],[a,b-22],6,4,SILVER,C.pale,1.4);this._sherd(g,a,b,1.9,this.trial);g.globalAlpha=1}}
    if(show){const k=ease(this.shown/1.6);g.globalAlpha=k;this._sherd(g,X,Y+R+92,1.5,{body:this.body,black:this.paintBlack,seal:this.seal});g.globalAlpha=1}
    for(const b of this.embers){b.l-=this.dt*.86;b.x+=Math.cos(b.a)*36*this.dt;b.y-=b.v*this.dt;if(b.l>0)disc(g,kx+b.x*b.v*.4,ky+20+b.y,2.2*b.l,'#ffc46a')}this.embers=this.embers.filter(b=>b.l>0);
  }
  // Smoke in strokes of the brush: few and thin, or many and wide.
  _smoke(g,x,y){const n=this.open?Math.round(2+7*this.smoke):1,w=this.open?3+13*this.smoke:2.4,L=[];for(let i=0;i<n;i++){const u=((this.still?.3:this.t*.11)+i/n)%1,s=i%2?1:-1,p=[];for(let j=0;j<6;j++){const v=u*150+j*26;p.push([x+Math.sin(v*.032+i*2)*(5+v*.12)*s+v*v*.0014,y-6-v])}L.push([p,w*(.5+u*.7),.2,.1])}g.globalAlpha=this.open?.45+.35*this.smoke:.35;strokes(g,L,this.smoke>.2?'#8b9088':C.pale);g.globalAlpha=1}
  _cup(g,x,y,r,clay,gloss,split){const h=r*1.18,p=jarLine('cup',h).map(([a,b,c])=>[x+a,y+r*.62+b,c]);shape(g,p,gloss,C.ink,2,true);g.save();g.beginPath();g.rect(x-r,y-r*.30,2*r,r*.34);g.clip();shape(g,p,clay,null,1,true);g.restore();shape(g,p,null,C.ink,2.4);if(split)strokes(g,[[[[x-r*.2,y-r*.55],[x+r*.08,y-r*.2],[x-r*.12,y+r*.05],[x+r*.1,y+r*.3]],5,.8,.3]],'#1a0805')}
  _sherd(g,x,y,s,o){const p=[[-20,-16,1],[4,-22,1],[24,-8,1],[18,16,1],[-6,22,1],[-24,8,1]].map(([a,b,k])=>[x+a*s,y+b*s,k]);if(o?.gone){line(g,p,1.8,C.iron,true);return}const clay=o?blend('#c56a38','#393230',o.body):'#b9623a',gl=o?blend('#7a3519','#0e0b0b',o.seal>=1?1:o.black):'#7a3519';shape(g,p,clay,null,1,true);g.save();g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip();g.fillStyle=gl;g.fillRect(x-26*s,y-3*s,52*s,40*s);if(o?.seal>.9)strokes(g,[[[[x-14*s,y+5*s],[x,y+2*s],[x+11*s,y+4*s]],2.6*s]],'#fbfdfc');g.restore();line(g,p,2,C.silver,true);disc(g,x-2*s,y-12*s,2.8*s,C.glaze)}
}
