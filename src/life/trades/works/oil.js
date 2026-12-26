// Filling the golden lamp of Athena. The jar gives in swallows, as every jar
// with a narrow neck does; the lamp stands cut open, so that one sees the oil
// climb. Whoever holds on for a fourth swallow has it over the rim, and may
// begin again. The more oil the higher the flame, and the more of her gold
// comes out of the dark. The lamp and its palm are those of the city
// (arch/erechtheion-image.js); that Athena stands and holds out her bowl, too.
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,blend,ease,ring,disc} from './art.js';
import {SILVER,shape,strokes} from '../../works-art/brush.js';
import {figure,reachIn} from '../../works-art/figure.js';
import {jar,strap,fire,glow} from '../../works-art/things.js';
/** Where the oil stands before he begins, from where on the lamp is full, and where it runs over. */
export const START=.62,FULL=.925,BRIM=1;
const SWALLOW=1.05,GOLD=C.gold,DULL='#66552a',BRONZE='#ab8b43';
// Half the outline of the lamp, from the foot up: x, and height above its foot.
const BOWL=[[30,0],[34,7],[20,14],[46,28],[92,58],[112,92],[110,118],[104,138]],DEEP=16,RIM=132;
const half=h=>{for(let i=1;i<BOWL.length;i++)if(BOWL[i][1]>=h){const [a,b]=[BOWL[i-1],BOWL[i]];return mix(a[0],b[0],(h-a[1])/(b[1]-a[1]||1))}return BOWL.at(-1)[0]};
export default class Oil extends Craft{
  static title='A year on one filling';static trade='The golden lamp';
  static how='Hold to tilt the jar, and let go to raise it. It pours in swallows. Stop when the oil stands just under the rim.';
  static keys=[['act','Pour the oil in, slowly']];
  setup(){this.oil=START;this.tilt=0;this.gulp=0;this.flow=0;this.rest=0;this.ran=0;this.spilt=0;this.flame=.42;this.tries=1;this.run=this.loop({low:900,q:.7})}
  /** How near the oil is to the brim, 0 to 1: the flame and the gold go by it. */
  get full(){return clamp((this.oil-START)/(FULL-START))}
  tick(dt){
    const slow=this.calm?.68:1;
    if(this.ran>0){
      this.ran-=dt;this.tilt=Math.max(0,this.tilt-dt*2.4);this.flow=0;this.run.set(0);this.flame=this.near(this.flame,.24,4,dt);
      if(this.ran<=0){this.oil=START;this.gulp=0;this.rest=0;this.tries++}
      return;
    }
    const held=this.on('act')||this.ptr.down;
    this.tilt=clamp(this.tilt+(held?.95:-1.9)*dt*(held?slow:1));
    const open=clamp((this.tilt-.52)/.48);
    if(open>0){
      const was=Math.floor(this.gulp);this.gulp+=dt/SWALLOW*slow;
      // Air goes in, oil comes out: it swells and thins with every swallow.
      this.flow=open*(.16+.84*Math.sin(Math.PI*(this.gulp%1))**1.4);this.oil+=this.flow*dt*.182*slow;
      if(Math.floor(this.gulp)>was||was===0&&this.gulp<dt*2)this.sound('dip');
    }else{this.flow=this.near(this.flow,0,18,dt);if(!held)this.gulp=Math.ceil(this.gulp-.35)}
    this.run.set(.05*this.flow,700+900*this.oil);
    this.flame=this.near(this.flame,.42+.58*this.full,2.6,dt);
    if(this.oil>BRIM+(this.calm?.035:0)){this.ran=2.1;this.spilt=this.t;this.sound('spill');this.say('It’s gone over the rim. Wipe it off, and try again.','');return}
    if(held||this.tilt>.05){this.rest=0;return}
    this.rest+=dt;
    if(this.oil>=FULL){if(this.rest>.55)this.finish(clamp(1-3.2*Math.abs(.965-this.oil),.7,1),{tries:this.tries})}
    else if(this.oil>START+.01&&this.rest>.9)this.say('There’s room for a bit more.','');
  }
  after(dt){this.flame=this.near(this.flame,1,2,dt)}
  // ---- the picture ----
  /** The gold that is on her, brighter by the flame. */
  gilt(k=1){return blend(DULL,k>1?'#f3cf74':GOLD,.18+.82*ease((this.flame-.24)/.70))}
  paint(g){
    const wide=this.wide,F=this.B-32,cx=wide?24:-8,foot=F-(wide?112:176),rim=foot-RIM,t=this.still?0:this.t,lit=ease((this.flame-.24)/.70),wick=[cx+62,rim+4];
    g.save();g.beginPath();g.rect(this.L,this.top,this.W,F-this.top);g.clip();
    // What the flame reaches: the warmer the higher it stands.
    glow(g,wick[0],wick[1]-40,mix(200,470,lit),mix(.14,.52,lit));
    this.athena(g,wide?338:236,F+(wide?190:84),wide?640:540);
    this.palm(g,cx+62,rim,F);this.lamp(g,cx,foot,F,wick,t);
    this.pour(g,cx,rim,foot,t);
    g.restore();this.bands(g);
  }
  /** The bronze palm over the flame: a bell for the smoke, the scarred trunk, the leaves at the top of the picture. */
  palm(g,x,rim,F){
    const top=this.top+(this.wide?60:92),bell=rim-152,c=blend('#454226',BRONZE,.35+.65*ease((this.flame-.24)/.70)),ink=C.ink,L=[],M=[];
    for(let i=0;i<9;i++){const a=-Math.PI*(.02+.96*i/8),r=this.wide?150:122,e=[x+Math.cos(a)*r,top+18+Math.sin(a)*r*.42+Math.abs(Math.cos(a))**2*64],m=[x+Math.cos(a)*r*.52,top+4+Math.sin(a)*r*.62];
      strokes(g,[[[[x,top+14],m,e],6,.9,.2]],c);for(let j=1;j<8;j++){const u=j/8,q=[mix(mix(x,m[0],u),mix(m[0],e[0],u),u),mix(mix(top+14,m[1],u),mix(m[1],e[1],u),u)];for(const s of [-1,1])L.push([[q,[q[0]+Math.cos(a)*9+s*5,q[1]+17-6*u]],3.2,.8,.1])}}
    strokes(g,L,c);
    shape(g,[[x-11,top+12,1],[x+11,top+12,1],[x+14,bell-50,1],[x-14,bell-50,1]],c,ink,2);
    for(let y=top+24,i=0;y<bell-54;y+=13,i++)M.push([[[x-13,y+(i%2?3:0)],[x,y+5],[x+13,y+(i%2?0:3)]],2.2]);
    shape(g,[[x-14,bell-52,1],[x+14,bell-52,1],[x+24,bell-34],[x+46,bell-12],[x+54,bell,1],[x-54,bell,1],[x-46,bell-12],[x-24,bell-34]],c,ink,2.4);M.push([[[x-48,bell-7],[x,bell-3],[x+48,bell-7]],2.4]);strokes(g,M,ink);
  }
  /** The lamp cut open: gold, black inside, and the oil. */
  lamp(g,x,foot,F,wick,t){
    const gold=this.gilt(),ink=C.ink,dark=blend(gold,'#241d0a',.55),top=foot-RIM,y=foot-mix(DEEP,RIM,clamp(this.oil,0,1.02)),wall=9;
    // its stand, with three feet out of the picture
    shape(g,[[x-8,foot-2,1],[x+8,foot-2,1],[x+11,F+4,1],[x-11,F+4,1]],BRONZE,ink,2);shape(g,[[x-42,foot+2],[x+42,foot+2],[x+30,foot+13],[x-30,foot+13]],BRONZE,ink,2);
    for(const s of [-1,1])ring(g,x+s*126,foot-100,16,7,ink),ring(g,x+s*126,foot-100,16,4,gold);
    const out=[...BOWL.map(([r,h])=>[x+r,foot-h]),...BOWL.slice().reverse().map(([r,h])=>[x-r,foot-h])];shape(g,out,gold,ink,2.6);
    const hs=[DEEP,26,40,58,76,94,112,RIM+6],inn=[...hs.map(h=>[x+Math.max(4,half(h)-wall),foot-h]),...hs.slice().reverse().map(h=>[x-Math.max(4,half(h)-wall),foot-h])];
    g.save();g.beginPath();inn.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=C.ink;g.fill();g.clip();
    const w=this.flow*3*(this.still?0:1);g.beginPath();g.moveTo(x-130,foot);g.lineTo(x-130,y+w);for(let i=0;i<=12;i++){const X=x-120+i*20;g.lineTo(X,y+Math.sin(i*1.7+t*9)*w)}g.lineTo(x+130,foot);g.closePath();g.fillStyle=blend('#8a6a1e',C.oil,.35+.65*this.flame);g.fill();
    strokes(g,[[[[x-108,y+1],[x,y+2],[x+108,y+1]],4.4,.9,.9],[[[x-52,y+13],[x-14,y+15],[x+22,y+13]],3,.3,.2],[[[x-20,y+27],[x+8,y+28]],2.4,.3,.2]],'#f6dd8c');
    g.restore();g.beginPath();inn.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=ink;g.lineWidth=1.8;g.stroke();
    // where the gold is cut, and the rim
    const A=[];for(let i=0;i<9;i++)for(const s of [-1,1]){const h=22+i*12.5,r=half(h);A.push([[[x+s*(r-1),foot-h],[x+s*(r-wall+1),foot-h-5]],1.7])}strokes(g,A,dark);
    for(const s of [-1,1])shape(g,[[x+s*(half(RIM)-wall-3),top-4,1],[x+s*(half(RIM)+6),top-4,1],[x+s*(half(RIM)+6),top+5,1],[x+s*(half(RIM)-wall-3),top+5,1]],this.gilt(2),ink,2);
    // the wick of flax that does not burn away, in its neck on the inner wall
    strokes(g,[[[[wick[0],wick[1]-4],[wick[0]-2,foot-62],[wick[0]-24,foot-30],[wick[0]-44,foot-24]],6,.9,.6]],C.white);shape(g,[[wick[0]-11,wick[1]+13,1],[wick[0]-7,wick[1]-7,1],[wick[0]+7,wick[1]-7,1],[wick[0]+11,wick[1]+13,1]],gold,ink,2);strap(g,[[wick[0]+9,wick[1]+9],[wick[0]+20,wick[1]+9],[x+half(RIM)-6,wick[1]+3]],5,gold,ink,1.6);
    const h=mix(30,166,this.flame)*(this.ran>0?.8+.2*Math.sin(t*21):1);fire(g,wick[0],wick[1]-6,h,t,{wide:.36,n:1});
    // Over the rim: it runs down the side away from the flame.
    if(this.ran>0){const u=clamp((this.t-this.spilt)/.9),p=[[x-half(RIM)-2,top-4],[x-half(110)-5,foot-108],[x-half(76)-5,foot-74],[x-half(48)-5,foot-46],[x-half(24)-3,foot-20],[x-36,foot-2],[x-44,foot+6],[x-31,foot+15],[x-13,foot+24],[x-12,mix(foot,F,.6)],[x-13,F]],n=Math.max(2,Math.ceil(u*p.length));for(const [d,c] of [[13,ink],[9,C.oil]])strokes(g,[[p.slice(0,n),d,.9,.7]],c);disc(g,p[n-1][0],p[n-1][1],6,C.oil)}
  }
  /** His arms, the jar with its lip always over the same place, and what comes out of it. */
  pour(g,cx,rim,foot,t){
    const h=this.wide?312:262,a=mix(1.02,1.92,ease(this.tilt)),lip=[cx-78+22*Math.min(1,this.tilt*1.7),rim-100+50*Math.min(1,this.tilt*1.7)],c=Math.cos(a),s=Math.sin(a),at=(u,v)=>[lip[0]+(u-.11*h)*c-(v+h)*s,lip[1]+(u-.11*h)*s+(v+h)*c],p=at(0,0);
    if(this.flow>.02){ // a stream bends out of the neck, thick and thin
      const y=foot-mix(DEEP,RIM,clamp(this.oil)),w=4+11*this.flow,x=lip[0]+3,to=x+15+9*this.flow;
      for(const [d,k] of [[w+4,C.ink],[w,C.oil],[w*.3,'#f6dd8c']])strokes(g,[[[[x-3,lip[1]-3],[x+9,lip[1]+16],[to,mix(lip[1],y,.55)],[to+1,y+3]],d,.95,.62]],k);
      strokes(g,[-1,1].map(q=>[[[to+q*9,y-1],[to+q*(20+7*Math.sin(t*13)),y-3-5*this.flow]],2.6,.3,.3]),'#f6dd8c');
    }
    const e=this.wide?5:4.5,under=at(-.02*h,-.20*h),grip=at(-.215*h,-.86*h);
    reachIn(g,under[0]-14,under[1]+30,e,'cup',-.30-.22*this.tilt,{cloth:C.sleeve,long:70});
    jar(g,p[0],p[1],h,'amphora',{turn:a});
    reachIn(g,grip[0],grip[1],e,'fist',.34+.20*this.tilt,{cloth:C.sleeve,long:80});
  }
  /** The old image: she stands stiff and small under her robe, and holds out the gold bowl. */
  athena(g,x,y,H){
    const gold=this.gilt(),bright=this.gilt(2),lit=ease((this.flame-.24)/.70),body=blend('#5f6b60',SILVER.body,.30+.70*lit),cloth=blend('#6b775f',C.silver,.25+.75*lit),k={...SILVER,body,cloth,rim:body},ink=C.ink,z=H/100;
    const on=(g,J)=>{const m=(p,q,u)=>[mix(p[0],q[0],u),mix(p[1],q[1],u)],n=J.neck,b=J.sh;
      // the aegis over the breast, scales and a hem of snakes, and the Gorgon's face on it
      const A=[[n[0]+4.4,n[1]+.6],[b[0]+9.6,b[1]+5],[b[0]+10.4,b[1]+12],[b[0]+6,b[1]+17.5],[b[0]-2,b[1]+18.4],[b[0]-7.6,b[1]+13],[b[0]-7.8,b[1]+5],[n[0]-4,n[1]+1]];shape(g,A,gold,ink,.5);
      const S=[];for(let r=0;r<4;r++)for(let i=0;i<6-(r>2?1:0);i++){const X=b[0]-6+i*2.7+(r%2?1.3:0),Y=b[1]+4+r*3.4;S.push([[[X-1.2,Y],[X,Y+1.5],[X+1.2,Y]],.42])}strokes(g,S,ink);
      for(let i=0;i<6;i++){const q=[[b[0]+10.2,b[1]+11],[b[0]+8,b[1]+15.6],[b[0]+4,b[1]+18.2],[b[0]-1,b[1]+18.6],[b[0]-5,b[1]+16.2],[b[0]-7.8,b[1]+11.6]][i],d=[1.4,1,.4,-.2,-.8,-1.4][i];strokes(g,[[[q,[q[0]+d+.9,q[1]+1.6],[q[0]+d-.5,q[1]+3],[q[0]+d+1,q[1]+4]],1.15,.9,.5]],bright)}
      // the Gorgon: snakes for hair, round eyes, a mouth from ear to ear, tusks, and the tongue out
      const f=[b[0]+2.2,b[1]+9.8],q=(u,v)=>[f[0]+u,f[1]+v],G=[];for(let i=0;i<11;i++){const a=-Math.PI*(-.12+1.24*i/10),c=Math.cos(a),d=Math.sin(a);G.push([[q(c*3.9,d*3.7),q(c*4.9-d*.6,d*4.7+c*.6),q(c*5.7+d*.5,d*5.5-c*.5)],1.25,.9,.6])}
      strokes(g,G.map(([p])=>[p,1.9,.9,.7]),ink);strokes(g,G,bright);disc(g,f[0],f[1],4.3,bright,4.1);ring(g,f[0],f[1],4.3,.45,ink,4.1);
      for(const d of [-1,1]){disc(g,f[0]+d*1.65,f[1]-1.1,1.12,C.white,.95);ring(g,f[0]+d*1.65,f[1]-1.1,1.12,.32,ink,.95);disc(g,f[0]+d*1.5,f[1]-1.05,.5,ink)}
      shape(g,[q(-2.9,1.5),q(0,1.15),q(2.9,1.5),q(2.3,2.6),q(0,2.95),q(-2.3,2.6)],ink);shape(g,[q(-.85,1.9),q(.85,1.9),q(.75,3.7),q(0,4.3),q(-.75,3.7)],C.red,ink,.3);
      strokes(g,[[[q(-3,-2.5),q(-1.7,-2.9),q(-.5,-2.0)],.6],[[q(.5,-2.0),q(1.7,-2.9),q(3,-2.5)],.6],[[q(-.7,.5),q(0,.8),q(.7,.5)],.6]],ink);strokes(g,[-2.1,-1.35,1.35,2.1].map(u=>[[q(u,1.55),q(u,2.35)],.55,.9,.2]),C.white);
      // the band on the neck, and her necklaces
      for(const [u,w] of [[.0,1.5],[.45,.9],[.8,.9]]){const q=m(n,[b[0],b[1]+3.4],u);strokes(g,[[[[q[0]-3.8-u*1.6,q[1]-.5],[q[0]+.4,q[1]+1.1+u],[q[0]+4.0+u*2.2,q[1]-.4]],w+.5,.9,.9]],ink);strokes(g,[[[[q[0]-3.7-u*1.6,q[1]-.5],[q[0]+.4,q[1]+1.1+u],[q[0]+3.9+u*2.2,q[1]-.4]],w,.9,.9]],bright)}
      // diadem and earring, on the head as it is tilted
      const P=J.put,D=[P(30,-82),P(27,-103),P(6,-112),P(-18,-104),P(-40,-82),P(-36,-72),P(-12,-86),P(8,-90)];shape(g,D,bright,ink,.5);for(const q of [P(24,-91),P(10,-99),P(-6,-99),P(-22,-90)])disc(g,q[0],q[1],.62,ink);
      disc(g,...P(-4,-26),1.0,bright);ring(g,...P(-4,-26),1.0,.32,ink);
      // the bowl on her hand
      const h=J.hn;shape(g,[[h[0]-1.5,h[1]-3.6],[h[0]+10.5,h[1]-3.6],[h[0]+8,h[1]-.7],[h[0]+4.5,h[1]+.3],[h[0]+1,h[1]-.7]],bright,ink,.5);strokes(g,[[[[h[0]-.6,h[1]-2.6],[h[0]+4.5,h[1]-2.1],[h[0]+9.6,h[1]-2.6]],.5]],ink)};
    figure(g,x,y,H,'stand',{k,dir:-1,dress:'peplos',head:'woman',cloth,line:ink,handN:'flat',handF:'fist',hem:true,reach:{near:[x-20*z,y-(this.wide?71:73)*z],far:[x-9*z,y-45*z]},over:on});
    // the edge that the flame draws along her face and arm
    if(lit>.05){g.globalAlpha=.55*lit;glow(g,x-20*z,y-70*z,150*lit+40,.30,'#ffc864');g.globalAlpha=1}
  }
}
