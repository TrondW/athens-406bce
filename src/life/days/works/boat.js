// Round the stake and back, eight men to a boat. The steersman calls; the oar
// goes in on his call. Before the turn he calls faster, and one side has to
// hold water.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,Keep,frieze,level,say,plate,strokes,shape,dot,ring,course,clamp,mix,ease} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {pole,strap,sea,dolphin} from '../../works-art/things.js';
const STROKES=22,TURN=[10,11,12];
export default class Boat extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Round the stake',how:'Press Space each time the ring closes. At the stake hold Left instead, so that she turns.',touch:'Press “Pull” each time the ring closes. At the stake hold “Hold water” instead.',buttons:[['left','Hold water'],['act','Pull',true]]});
    this.n=0;this.u=0;this.way=0;this.v=0;this.marks=[];this.hits=0;this.rival=0;this.turned=0;this.q=null;this.keep=new Keep();
  }
  get beat(){const n=this.n;return (n>=7&&n<10?1.15:n>17?1.05:1.4)*(this.calm?1.4:1)}
  get turning(){return TURN.includes(this.n)}
  press(n,down){
    if(!down||n!=='act'||this.t<1.6)return;if(this.turning){this.say('Not now! Hold water on the left!');return}
    if(this.q!==null)return;const off=Math.abs(this.u<.5?this.u:1-this.u)*this.beat;
    // Early counts for the stroke that is coming, late for the one that has gone by.
    this.q=Math.max(0,1-Math.max(0,off-.07)/.33);this.v+=.35+this.q*.9;this.life.host.sound?.(this.q>.5?'next':'act');
  }
  step(dt){
    if(this.t<1.6)return;this.u+=dt/this.beat;if(this.turning&&this.down.has('left'))this.turned+=dt;
    if(this.u>=.5&&!this.closed){this.closed=true;if(!this.turning){const q=this.q??0;this.marks.push(q);this.say(q>.8?'“In!” That’s all eight of them together.':q>.4?'“In!” That was a bit off.':'“In!” Somebody’s got an oar in the back.')}this.q=null}
    if(this.u>=1){this.u-=1;this.closed=false;this.n++;this.life.host.sound?.('note');if(this.n===TURN[0])this.say('There’s the stake! Left side, hold water!');if(this.n===TURN[2]+1){const q=Math.min(1,this.turned/2.6);this.marks.push(q,q,q);this.say(q>.7?'They’re round! He could have touched it!':'That was wide. That was very wide. Somebody on the mole’s waving to them.')}}
    this.v*=Math.exp(-1.1*dt);this.way+=this.v*dt;if(this.n>=STROKES){const s=this.marks.reduce((a,b)=>a+b,0)/this.marks.length;this.finish(s,s>.8?'They’re second, by a nose! The steersman’s going round kissing everybody.':s>.45?'They’re fifth. At least nobody fell in.':'Eighth.')}
  }
  // A long boat from the side, as on the rim of a wine bowl: the crew sits with
  // the back to the bow, the steersman looks ahead. The sea runs along below.
  draw(c,w,h){
    const k=SILVER,small=w<620,keep=this.keep.next(),floor=level(h,{border:'tongues'}),L=Math.min(w*(small?.98:.90),h*1.72),cx=w/2,wl=h*(small?.62:.66),turn=this.turning?(this.n-TURN[0]+this.u)/3:0,p=this.n+this.u;
    // The oars bite on the call, are drawn while the ring opens, and come back through the air.
    const u=this.u,air=u<.5?0:Math.sin((u-.5)*2*Math.PI),d=u<.5?ease(u*2):1-ease(u*2-1),bob=this.still?0:Math.sin(this.t*1.7)*h*.004-d*h*.004;
    keep.lay(c,'still','',0,0,w,h,c=>{frieze(c,w,h,{border:'tongues',line:false});if(!small)dolphin(c,w*.93,wl+h*.165,h*.12,{k,turn:.05})},true);
    sea(c,0,wl-h*.10,w,h*.10,{t:this.t,run:-this.way*26,rows:2,c:'#5c706a'});
    // The stake: far ahead at first, beside her in the turn, then behind.
    if(this.n>=TURN[0]-2&&this.n<=TURN[2]+2){const q=(p-(TURN[0]-2))/5,x=mix(w*1.04,-w*.04,q),y=wl-h*.03;pole(c,[x,y+h*.06],[x+2,y-h*.30],8,7,k,C.white,1.4);shape(c,[[x+3,y-h*.29],[x+h*.05,y-h*.30],[x+h*.10,y-h*.275],[x+h*.095,y-h*.225],[x+h*.045,y-h*.24],[x+3,y-h*.225]],C.red,C.pale,1.6)}
    c.save();c.translate(cx,wl+bob);c.rotate(-.012*Math.sin(turn*Math.PI)*(this.still?0:1));const at=(u,v)=>[u*L,v*L],deck=-.052;
    // The far side shows as heads and shoulders half a hand ahead.
    const H=L*(small?.27:.235),seat=i=>-.120+i*.128,oar=(i,far)=>{const x=seat(i)-(far?.022:0),hold=this.turning&&!far,q=hold?.5:d,th=[(x-.078)*L,deck*L-H*.02],R=L*.155,a=Math.PI/2-mix(.40,-.40,q),up=hold?0:air*H*.24;return {q,hold,wet:hold||air<.1,th,b:[th[0]+Math.cos(a)*R,th[1]+Math.sin(a)*R-up],h:[x*L-L*mix(.092,.030,q),deck*L-H*mix(.25,.30,q)+up*.25]}};
    // They pull as one man: whoever looks the same is the same picture, laid down twice.
    const rower=(i,far)=>{const me=i===2&&!far,o=oar(i,far),x=seat(i)-(far?.022:0);figure(c,x*L,deck*L+H*.17,H,blend('oarIn','oarOut',o.q),{dir:-1,dress:'exomis',head:['man','youth','man','youth'][far?3-i:i],wears:i%2?'cap':null,cloth:me?C.white:far?C.deep:undefined,thin:me?C.fold:undefined,by:[keep,far?'far'+i%2:me?'he':'near'+i%2],reach:{near:o.h,far:[o.h[0]-L*.006,o.h[1]+H*.02]}});return o};
    const shaft=(o,me,far)=>{const e=[o.b[0]-(o.b[0]-o.th[0])*.24,o.b[1]-(o.b[1]-o.th[1])*.24];pole(c,o.h,o.b,me?7:5,me?7:5,k,me?C.pale:far?C.deep:C.wood,1.3);strap(c,[e,o.b],me?15:12,me?C.pale:far?C.deep:C.wood,C.ink,1.3)};
    for(let i=0;i<4;i++)shaft(rower(i,true),false,true);
    const mine=[];for(let i=0;i<4;i++)mine.push(rower(i,false));
    // The steersman at the stern, one hand on the oar, the other calls.
    const sx=-.335,loud=this.turning?1:clamp(1-Math.min(u,1-u)*5);figure(c,sx*L,deck*L-H*.10,H*1.05,blend('stand','talk',.35+.65*loud),{dress:'cloak',head:'man',wears:'wreath',handN:this.turning?'point':'open',sings:loud>.4,by:[keep,'steers']});
    // The hull: a ram at the bow, an eye, the stern post bent over like a feather.
    const hull=[[.415,-.004,1],[.50,.012,1],[.415,.032],[.36,.046],[.1,.052],[-.22,.050],[-.36,.028],[-.435,-.030],[-.468,-.105],[-.452,-.180],[-.405,-.215,1],[-.428,-.165],[-.425,-.115],[-.390,-.070],[-.33,deck,1],[.36,deck,1],[.398,-.115],[.43,-.150,1],[.432,-.10],[.415,-.055]].map(q=>[...at(q[0],q[1]),q[2]]);
    shape(c,hull,C.hull,C.ink,2.4);const S=[[[at(-.41,-.044),at(-.30,-.024),at(0,-.020),at(.39,-.022)],3],[[at(-.37,.004),at(-.2,.022),at(.1,.024),at(.40,.014)],2]];for(let i=0;i<5;i++)S.push([[at(-.437+i*.006,-.16+i*.018),at(-.452+i*.007,-.15+i*.022)],2]);strokes(c,S,C.ink);
    const e=at(.375,-.018);c.beginPath();c.ellipse(...e,L*.020,L*.0115,0,0,7);c.fillStyle=C.white;c.fill();c.strokeStyle=C.ink;c.lineWidth=2;c.stroke();dot(c,...e,L*.0065,C.ink);
    mine.forEach((o,i)=>{dot(c,...o.th,L*.007,C.ink);shaft(o,i===2,false);if(o.wet&&!this.still){const b=o.b;strokes(c,[[[[b[0]-L*.020,b[1]+2],[b[0]-L*.030,b[1]-L*.012],[b[0]-L*.016,b[1]-L*.020]],2.6],[[[b[0]+L*.016,b[1]+2],[b[0]+L*.026,b[1]-L*.010],[b[0]+L*.014,b[1]-L*.016]],2.6]],C.pale)}});
    // the steering oar
    pole(c,at(sx+.045,-.165),at(sx-.085,.062),7,8,k,C.wood,1.4);strap(c,[at(sx-.055,.010),at(sx-.092,.075)],L*.020,C.wood,C.ink,1.4);c.restore();
    sea(c,0,wl+h*.045,w,floor-wl-h*.045,{t:this.t,run:-this.way*44,rows:Math.max(2,Math.round((h-wl)/(small?56:46)))});
    // The call: a ring that closes on the stroke. In the turn, the word instead.
    const ry=82,q=this.u<.5?this.u:1-this.u,R=17+(this.u<.5?q*2:(1-this.u)*2)*34;
    if(this.turning)plate(c,'Hold water',cx,ry-8,{size:26});
    else{dot(c,cx,ry,56,C.ink);ring(c,cx,ry,17,5,C.right);ring(c,cx,ry,R,4,C.pale);if(q*this.beat<.09)dot(c,cx,ry,14,C.pale)}
    course(c,w*.1,h-46,w*.8,Math.min(1,p/STROKES));
  }
}
