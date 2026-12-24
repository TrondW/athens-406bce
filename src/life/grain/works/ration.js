// One jar, six bowls, forty days. He says how much goes into each bowl; ten
// days go by at a time, and one sees what they have done. Something happens in
// between. Nobody dies here: whoever gets too little lies down in the daytime.
import {Bench} from '../../home/works/bench.js';
import {C,WHITE,frieze,say,pen,strokes,shape,clamp,mix} from '../../works-art/brush.js';
import {figure,lying,blend} from '../../works-art/figure.js';
import {jar,openJar,stool,jarWide} from '../../works-art/things.js';
const FULL=120,DAYS=40,STEP=.25;
const EVENTS=[null,
  {text:'Mikon has a cough. He needs a whole measure now, or it will settle.',who:1,need:1},
  {text:'Phanes has caught six small fish. They stretch the jar by six measures.',jar:6},
  {text:'It is freezing at night. Whoever is on the wall needs more. That is you.',who:0,need:.8}];
export default class Ration extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Struck level',how:'Left and right choose a bowl, up and down put more or less into it. Space: ten days like that. It has to last for forty.',touch:'Choose a bowl, more or less. Then ten days like that. It has to last for forty.',buttons:[['left','Before'],['right','Next'],['down','Less'],['up','More'],['act','Ten days',true]]});
    const friend=life.flags['g:oar']==='stay'?'Thallos':'Moschion';
    this.bowls=['Lykos','Mikon','Myrto','Ampelis','Phanes',friend].map((name,i)=>({name,give:.5,need:i===1||i===4?.5:.62,well:.85}));
    this.i=0;this.jar=FULL;this.day=0;this.n=0;this.given=[0,0,0,0,0,0];this.pour=0;
  }
  get daily(){return this.bowls.reduce((a,b)=>a+b.give,0)}
  get lasts(){return this.daily?Math.floor(this.jar/this.daily):99}
  press(n,down){
    if(!down||this.pour>0)return;const b=this.bowls[this.i],s=k=>this.life.host.sound?.(k);
    if(n==='left'||n==='right'){this.i=(this.i+(n==='left'?5:1))%6;s('next');this.tell()}
    else if(n==='up'||n==='down'){b.give=Math.max(0,Math.min(1,b.give+(n==='up'?STEP:-STEP)));s('act');this.tell()}
    else if(n==='act'){this.pour=1.6;s('note')}
  }
  tell(){const b=this.bowls[this.i];this.say(b.name+': '+['nothing','a quarter of a measure','half a measure','three quarters','a whole measure'][b.give*4]+'. '+(b.well<.35?'Lies down in the daytime. ':b.well<.6?'Is getting thin. ':'')+'Like this the jar lasts '+this.lasts+' more days, and there are '+(DAYS-this.day)+' to go.')}
  step(dt){
    if(!(this.pour>0))return;this.pour-=dt;if(this.pour>0)return;
    const days=Math.min(10,this.lasts);this.bowls.forEach((b,i)=>{b.well=Math.max(.08,Math.min(1,b.well+(b.give-b.need)*.55));this.given[i]+=b.give*days});this.jar=Math.max(0,this.jar-this.daily*days);this.day+=days;
    if(days<10)return this.finish(.1+.15*this.day/DAYS,'The jar is empty on the '+this.day+(this.day%10===1&&this.day!==11?'st':this.day%10===2&&this.day!==12?'nd':this.day%10===3&&this.day!==13?'rd':'th')+' day.');
    if(this.day>=DAYS)return this.close();
    const e=EVENTS[++this.n];if(e.jar)this.jar+=e.jar;if(e.who!==undefined){this.bowls[e.who].need=e.need;this.i=e.who}
    const low=this.bowls.filter(b=>b.well<.35).map(b=>b.name);this.say(e.text+(low.length?' '+low.join(' and ')+(low.length>1?' lie':' lies')+' down in the daytime.':''));
  }
  close(){
    this.life.flags['w:gave']=this.given.map(g=>Math.min(100,Math.round(g/DAYS*100))).join();
    const w=this.bowls.map(b=>b.well),mean=w.reduce((a,b)=>a+b,0)/6,me=this.given[0],rest=this.given.slice(1).reduce((a,b)=>a+b,0)/5;
    this.life.flags['w:less']=me<rest-1.2?'self':me>rest+1.2?'others':'even';
    this.finish(Math.min(1,.35+.45*mean+.4*Math.min(...w)),Math.min(...w)>=.35?'Forty days. There is a handful left in the bottom, and everybody can still stand on the stairs.':'Forty days. Not everybody gets up when somebody knocks. But they are all there.');
  }
  // White ground, as on the oil jars for the dead and for the house: the six of
  // them round the jar, and under the line what each one gets.
  draw(c,w,h){
    const k=WHITE,tall=w<620,rows=tall?2:1,cols=tall?3:6,cell=tall?Math.min(210,h*.315):Math.min(178,h*.31),floor=tall?0:h-cell;frieze(c,w,h,{k,border:'eggs',line:false});
    const pour=this.pour>0?1-this.pour/1.6:1,L=Math.min(1,(this.jar-(this.pour>0?this.daily*Math.min(10,this.lasts)*pour:0))/FULL),top=clamp(h*.05,18,28)+26;
    const jh=tall?h-cell*2-top-14:Math.min(floor-top-24,w*.30),jx=w/2,jy=tall?h-cell*2-6:floor,jw=jh*.92;
    // The jar, cut open: what is left, with a mark for every ten days at this rate.
    openJar(c,jx,jy,jh,'pithos',L,{k});for(let n=1;n<5;n++){const v=(this.jar-this.daily*10*n)/FULL;if(v<=0)break;const y=jy-jh*(.06+.86*v),r=jarWide('pithos',.06+.86*v)*jh-jh*.05;c.beginPath();c.moveTo(jx-r,y);c.lineTo(jx+r,y);c.setLineDash([9,6]);c.lineWidth=4.5;c.strokeStyle='#fdf6e4';c.stroke();c.lineWidth=2.2;c.strokeStyle=C.ink;c.stroke();c.setLineDash([])}
    say(c,'Day '+this.day+' of '+DAYS,jx,jy-jh-14,{size:19,c:k.words});
    const side=tall?w*.94:(w-jw)/2-10,cw=tall?w*.96/3:Math.min(200,side/3);if(!tall){c.fillStyle=C.brown;c.fillRect(0,floor,w,2)}
    this.bowls.forEach((b,i)=>{
      const x=tall?w/2+(i%3-1)*cw:i<3?jx-jw*.52-cw*(2.5-i):jx+jw*.52+cw*(i-2.5),y=tall?h-cell*(1.44-Math.floor(i/3)):floor,on=i===this.i,dir=tall?(i%3===2?-1:1):i<3?1:-1,boy=i===1||i===4;
      const H=(tall?Math.min(cell*.70,cw*.98):Math.min(h*.46,cw*1.55))*(boy?.72:1),r=Math.min(cw*.25,tall?cell*.16:cell*.25),by=y+(tall?cell*.19:cell*.44),yy=by+(tall?28:cell*.40);
      // Whose turn it is to be thought about: a lighter field, a frame and a mark over the head.
      if(on){const a=x-cw*.47,t=tall?y-cell*.54:y-H*.96,e=tall?y+cell*.42:h-6;c.fillStyle='#fbf4e2';c.fillRect(a,t,cw*.94,e-t);c.strokeStyle=C.red;c.lineWidth=2.5;c.strokeRect(a,t,cw*.94,e-t);shape(c,[[x-9,t-3,1],[x+9,t-3,1],[x,t+11,1]],C.red);if(!tall){c.fillStyle=C.brown;c.fillRect(a,floor,cw*.94,2)}}
      const o={k,dir,...WHO[b.name],handN:'cup',handF:'cup',big:boy?1.2:1};if(tall){c.fillStyle=C.brown;c.fillRect(x-cw*.42,y,cw*.84,1.6)}
      if(b.well<.35)lying(c,x+dir*H*.04,y,Math.min(H,cw*.86),o);else{const thin=clamp((.85-b.well)/.4),p=blend('sit','slump',thin);stool(c,x-dir*H*.09,y,H*.26,H*.215,{k});figure(c,x-dir*H*.09,y,H,p,o)}
      // The bowl, heaped as he has said, and the quarters beside it.
      const g=b.give*(this.pour>0?clamp(pour*2.2):1);if(g>0){const q=r*(.45+.55*g),t=r*.62*g;shape(c,[[x-q,by-r*.56],[x-q*.6,by-r*.56-t*.75],[x,by-r*.56-t],[x+q*.6,by-r*.56-t*.75],[x+q,by-r*.56],[x,by-r*.4]],C.gold,k.line,1.3);strokes(c,[[[[x-q*.4,by-r*.62-t*.3],[x-q*.25,by-r*.62-t*.42]],1.6],[[[x+q*.1,by-r*.6-t*.5],[x+q*.26,by-r*.6-t*.38]],1.6],[[[x+q*.42,by-r*.6-t*.2],[x+q*.55,by-r*.6-t*.28]],1.6],[[[x-q*.1,by-r*.6-t*.14],[x+q*.08,by-r*.6-t*.2]],1.6]],k.line)}
      jar(c,x,by,r*.62,'bowl',{k,body:C.red,e:1.4});
      for(let q=0;q<4;q++){const X=x+(q-1.5)*r*.46,Y=by+(tall?5:cell*.13);c.beginPath();c.rect(X-r*.17,Y,r*.34,tall?6:9);c.fillStyle=b.give*4>q?C.brown:'#fbf4e2';c.fill();c.strokeStyle=C.brown;c.lineWidth=1.4;c.stroke()}
      say(c,b.name,x,yy,{size:tall?16:18,c:k.words,how:on?'700':'500'})});
  }
}
// Who they are: two men, two women, two boys.
const WHO={Lykos:{dress:'exomis',head:'man',cloth:'#c98d4e'},Mikon:{dress:'tunic',head:'youth',cloth:'#e6d6b4'},Myrto:{dress:'peplos',head:'woman',cloth:'#b6553a'},Ampelis:{dress:'peplos',head:'woman',wears:'veil',cloth:'#8b9a98',cloak:'#5f7478'},Phanes:{dress:'tunic',head:'youth',cloth:'#cdb27c'},Moschion:{dress:'cloak',head:'man',cloth:'#e6d6b4',cloak:'#93412f'},Thallos:{dress:'exomis',head:'youth',wears:'cap',cloth:'#b98a5d',capCloth:'#d8b98c'}};
