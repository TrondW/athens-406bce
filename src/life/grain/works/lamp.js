// Bringing a ship in at night. She steers for the lamp, slowly; the wind sets
// her to one side. So the lamp must not stand where she should go, but as far
// against the wind as the wind pushes her. She passes between two moles.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,Keep,frieze,level,say,strokes,shape,dot,clamp} from '../../works-art/brush.js';
import {figure,blend,poses} from '../../works-art/figure.js';
import {roundShip,trireme,masonry,sea,lamp,glow,fire,pole} from '../../works-art/things.js';
const LONG=26,GAP=.15;
export default class Lamp extends Bench{
  constructor(life,opts,end){
    const dark=!!opts?.covered;
    super(life,opts,end,dark?{title:'A lamp under a cloak',how:'Hold Space to show the lamp. Left and right carry it. Cover it when the guard ship looks this way: she shows two lights.',touch:'Hold “Show it”, and carry the lamp. Cover it when the guard ship shows two lights.',buttons:[['left','Left'],['right','Right'],['act','Show it',true]]}:{title:'A lamp on the mole',how:'Left and right carry the lamp along the quay. She steers for it, but late, and the wind pushes her. Bring her through between the two white lines of surf.',touch:'Carry the lamp along the quay. She steers for it, but late, and the wind pushes her.',buttons:[['left','Left'],['right','Right']]});
    this.dark=dark;this.seen=0;this.reset();this.tries=0;this.lamp=0;this.keep=new Keep();
  }
  reset(){this.u=0;this.x=(grain(this.tries??0,4)-.5)*.9;this.vx=0;this.passed=0}
  wind(){const s=this.t;return .5*Math.sin(s*.33+1)+.28*Math.sin(s*.71)+.12*Math.sin(s*1.9)}
  // The guard ship outside the harbour turns. She looks this way for three seconds in nine.
  get looking(){return this.dark&&(this.t+3)%9>6}
  get lit(){return !this.dark||this.down.has('act')}
  step(dt){
    const d=this.down;this.lv=(this.lv??0)+(((d.has('right')?1:0)-(d.has('left')?1:0))*.62-(this.lv??0))*(1-Math.exp(-8*dt));this.lamp=Math.max(-1,Math.min(1,this.lamp+this.lv*dt));
    if(this.t<1.5)return;
    this.u+=dt/(this.calm?LONG*1.4:LONG)*(this.lit?1:.3);const lit=this.lit;
    if(this.looking&&lit){this.seen+=dt;if(this.seen>1.1){this.tries++;this.seen=0;this.say('That was a horn. They’ve seen the light! The boat’s turned back.');this.life.host.sound?.('act');if(this.tries>2)return this.finish(.3,'In the end they have to row in without a light. He hears them bump along the stones for a long time before he sees them.');this.reset()}}else this.seen=Math.max(0,this.seen-dt*.4);
    // In the dark they rest on their oars, and drift only a little.
    const pull=lit?(this.lamp-this.x)*(this.dark?.8:.55):-this.x*.1,blow=this.wind()*(this.calm?.16:.4)*(this.dark?.45:1);this.vx+=((pull+blow)-this.vx)*(1-Math.exp(-1.5*dt));this.x+=this.vx*dt;
    if(!this.passed&&this.u>=.62){const off=Math.abs(this.x);if(off<GAP){this.passed=1-off/GAP*.6;this.say('She’s through! Now keep it still, at the quay.');this.life.host.sound?.('note')}
      else{this.tries++;this.life.host.sound?.('act');this.say('Surf, on '+(this.x<0?'her left':'her right')+'! They have seen it. She turns her nose out, and tries again.');if(this.tries>2)return this.finish(.3,'At the third go they get her in with four oars, and a lot of shouting.');this.reset()}}
    if(this.u>=1){const s=Math.min(1,this.passed*.75+.25*Math.max(0,1-Math.abs(this.x-this.lamp)));this.finish(Math.max(.35,s-this.tries*.18),s>.75?'She comes in right up to the lamp, without touching a thing.':'She’s in. She’s left some of her paint on the stones.')}
    else if(Math.abs(this.wind())>.55&&!(this.told>this.t)){this.told=this.t+9;if(!this.passed)this.say('The wind’s pushing her over to the '+(this.wind()<0?'left':'right')+'. Hold it the other way.')}
  }
  // The sea is painted as a map, as painters do when they need more of it: far
  // above, near below, the two moles across it, the quay under his feet.
  draw(c,w,h){
    const keep=this.keep.next(),floor=level(h),hz=h*.20,qt=Math.max(16,h*.055),quay=floor-qt,t=this.still?0:this.t,k=SILVER,lit=this.lit;
    // Depth: 0 far out, 1 at the quay.
    const Y=u=>hz+(h*.86-hz)*Math.pow(u,1.7),S=u=>.10+.9*Math.pow(u,1.7),X=(x,u)=>w/2+x*S(u)*w*.46;
    keep.lay(c,'still',this.dark,0,0,w,h,c=>{frieze(c,w,h);for(let i=0;i<13;i++){const x=w*grain(i,4),y=12+(hz-26)*grain(i,2),r=1.6+2*grain(i,6);if(this.dark&&x<w*.4)continue;dot(c,x,y,r,C.pale);if(i%3===0)strokes(c,[[[[x-r*3,y],[x+r*3,y]],1.2],[[[x,y-r*3],[x,y+r*3]],1.2]],C.pale)}},true);
    c.globalAlpha=.8;sea(c,0,hz,w,quay-hz-4,{t:t*1.6*(1+this.wind()),rows:Math.max(8,Math.round((quay-hz)/30))});c.globalAlpha=1;
    // The two moles, and the surf on their ends.
    const my=Y(.62),mh=Math.max(20,h*.085),f=3*Math.sin(t*2);for(const s of [-1,1]){const e=X(s*(GAP+.05),.62),a=s<0?-4:e,b=s<0?e:w+4;c.fillStyle=C.glaze;c.fillRect(a-(s>0?7:0),my-mh*.62-6,b-a+7,mh+12);masonry(c,Math.round(a),Math.round(my+mh*.5),Math.round(b-a),Math.round(mh/2)*2,Math.round(mh/2),{long:2.2,key:s});
      const L=[];for(let i=0;i<4;i++){const y=my-mh*.6+i*mh*.36;L.push([[[e-s*3,y+5+f],[e-s*(10+f),y],[e-s*17,y+4],[e-s*13,y+10],[e-s*8,y+8]],4.4,.5,.3])}strokes(c,L,C.white);strokes(c,[[[[e+s*6,my+mh*.5+9+f],[e+s*w*.06,my+mh*.5+5],[e+s*w*.12,my+mh*.5+10],[e+s*w*.2,my+mh*.5+6]],3,.8,.2]],C.white)}
    // The ship. Unlit and unlooked for she is only a dull shape on the water.
    const u=Math.min(1,this.u),K=Math.max(44,S(u)*Math.min(h*.46,w*.44)),roll=(this.still?0:.05*Math.sin(this.t*1.4))+this.vx*.4;c.save();c.translate(X(this.x,u),Y(u)+K*.04);c.rotate(roll);roundShip(c,0,0,K,{wind:this.wind()*1.4,light:!this.dark,tone:lit?C.hull:'#66735c',sail:lit?C.white:'#87937f'});c.restore();
    if(this.dark){const gx=w*(w<620?.24:.17),gl=Math.min(190,w*.34),on=this.looking;trireme(c,gx,hz+8,gl,{dir:on?1:-1,row:true,oars:16,phase:t*2,tone:on?C.hull:'#6d7a62'});for(const d of on?[-.30,.30]:[.36])fire(c,gx+gl*d,hz-gl*.13,on?24:11,t+d,{n:1,wide:.5});if(on){for(const d of [-.30,.30])glow(c,gx+gl*d,hz-gl*.17,30,.5);say(c,'They’re looking this way.',gx,hz-gl*.30,{size:18})}}
    // The quay, the man, the lamp. Which way the wind blows: a strip of cloth on a pole.
    masonry(c,0,floor,w,qt+1,qt,{long:3});c.fillStyle=C.silver;c.fillRect(0,quay-2,w,3);
    const lx=w/2+this.lamp*w*.46,H=Math.min(h*.31,210),dir=(this.dir=Math.abs(this.lv??0)>.05?Math.sign(this.lv):this.dir??1),up=this.shown=(this.shown??0)+((lit?1:0)-(this.shown??0))*.25;
    const walk=this.still?0:Math.min(1,Math.abs(this.lv??0)*2),st=Math.sin(this.t*6)*walk,P=blend('hug',poses.aloft,up),pose={...P,fn:[P.fn[0]+st*6,Math.max(0,st)*3,0],ff:[P.ff[0]-st*6,Math.max(0,-st)*3,.1]},ly=quay-H*(.86+.24*up),fl=this.still?1:1+.05*Math.sin(this.t*11);
    if(lit)glow(c,lx,ly,h*.34*fl,.46);const x=lx-dir*H*.15;
    figure(c,x,quay,H,pose,{dir,dress:'cloak',head:'man',wears:'cap',cloth:C.white,thin:C.fold,cloak:C.sleeve,by:[keep,'he'],reach:up>.4?{near:[lx-dir*4,ly+H*.05]}:null});
    if(lit)lamp(c,lx,ly,H*.10,t);
    const fw=this.wind(),px=w-92,py=quay-h*.24,q=4*Math.sin(t*7);pole(c,[px,quay],[px,py-4],5,3);shape(c,[[px,py,1],[px+fw*34,py-4+q],[px+fw*74,py+4,1],[px+fw*66,py+13],[px+fw*74,py+22,1],[px+fw*34,py+16+q],[px,py+18,1]],C.white,k.line,1.2);
  }
}
