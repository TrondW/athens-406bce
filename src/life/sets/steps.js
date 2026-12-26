// Steps, and singing back. Three kinds of the same thing:
//   echo      the boy sings a line, one sings it back; no hurry, only order
//   rehearse  long, short, long, in the street, slowly and then less slowly
//   perform   the same in the theatre, before everybody; and the pipe stops
// The rhythm is the cretic: long, short, long, five parts to a foot. The
// score is a plain list (see notes()), so that a test can dance it.
import {Bench,grain} from '../home/works/bench.js';
import {Lens} from './lens.js';
import {C,SILVER,frieze,ground,say,shape,strokes,ring,dot,tally,clamp,wrong} from '../works-art/brush.js';
import {figure,blend,poses,handAt} from '../works-art/figure.js';
import {bird,pipes,pipesDown} from '../works-art/things.js';
import {sound} from './sound.js';
import {loud} from './crowd.js';
const LONG=2,FOOT=5,pipe=[196,220,247,294,330];
/** [{t,key,line}] and what happens in between. t in seconds. */
export function notes(mode,calm=false){
  const list=[],marks=[];let t=calm?3:2.4,left=true;const k=calm?1.35:1;
  const part=(feet,unit,{clap=0,dark=false,word='',look='',mark=''}={})=>{unit*=k;marks.push({t:t-unit*1.5,word,look,mark});for(let i=0;i<feet;i++){for(const [u,l] of [[0,1],[LONG,0],[LONG+1,1]]){const last=u===LONG+1;list.push({t:t+u*unit,key:clap&&last&&(i+1)%clap===0?'act':left?'left':'right',long:!!l,dark});left=!left}t+=FOOT*unit}return t};
  const rest=(sec,o)=>{marks.push({t:t,...o});t+=sec};
  if(mode==='perform'){
    part(6,.25,{word:'In they come from the side, out of the sea.',look:'wide',mark:'still'});rest(1.8,{word:'They’re laughing already. It’s the eyebrows.',look:'seats',mark:'laugh'});
    part(8,.235,{clap:2,word:'Two rows now, right through each other. Long, short, long.',look:'line'});rest(6.4,{word:'They all stand still. Then there’s the gull, high up, all alone.',look:'gull',mark:'gull'});
    part(4,.27,{word:'Now they all come right up to the front, and stamp, and say it to the whole city.',look:'front',mark:'still'});
    rest(1.6,{word:'The pipe’s stopped!',look:'front',mark:'silent'});part(6,.27,{dark:true,word:'The reed’s broken! Keep going, you know it by now!',mark:'dark'});
    part(6,.25,{clap:2,word:'Somebody’s started clapping the time for them. Now they’re all doing it.',look:'wide',mark:'join'});rest(5.2,{word:'',look:'gap',mark:'gap'});
  }else{
    part(6,.31,{word:'Slowly now. Left, right, left. Right, left, right.'});rest(1.6,{word:'“And now with the hands,” says Midon.'});part(6,.28,{clap:2,word:'There’s a clap on every second foot.'});rest(1.6,{word:'“And now quicker,” says Midon. “There’s a dog after you!”'});part(8,.235,{clap:2,word:'Don’t think about it.'});rest(1,{word:''});
  }
  return {list,marks,end:t};
}
export const lines=[['down','left','right'],['left','right','up','right'],['up','right','left','down'],['down','right','left','right','up'],['left','up','right','left','right','down']];
const tones={down:392,left:440,right:494,up:587},high={down:0,left:1,right:2,up:3};
export default class Steps extends Bench{
  constructor(life,opts,end){
    const m=opts.mode??'rehearse',echo=m==='echo';
    super(life,opts,end,echo?{title:'Sing it back',how:'Listen. Then sing it back with the four arrow keys. Up is the highest.',touch:'Listen. Then sing it back. High is the highest.',buttons:[['down','Low'],['left','Lower'],['right','Higher'],['up','High']]}
      :{title:m==='perform'?'The Oars':'Long, short, long',how:'Left foot, right foot, when the mark reaches the line. Space: clap.',touch:'Left foot, right foot, when the mark reaches the line. And clap.',buttons:[['left','Left foot',true],['act','Clap'],['right','Right foot',true]]});
    this.mode=m;this.city=m==='perform'&&!!life.host.world;if(this.city){this.el.className+=' hand-over';this.el.style.background='none'}
    if(echo)Object.assign(this,{i:0,j:0,phase:'he',wait:1.0,clean:0,sung:[],bad:false});
    else{const n=notes(m,this.calm);Object.assign(this,{list:n.list.map(o=>({...o})),marks:n.marks.slice(),stop:n.end,at:-.2,hits:0,head:0,foot:[0,0],clap:0,flash:null,pipeAt:0})}
  }
  listen(){this.lens=this.city?new Lens(this.life.host):null;this.stage=this.city?this.life.byId.get('sets')?.crowd?.('chorus'):null;{const S=this.city?this.life.byId.get('sets'):null;this.seats=S?.seats?m=>S.seats(m):null}}
  _look(k){const v=this.life.byId.get('sets')?.views?.[k];if(v&&this.lens?.on)this.lens.to(v[0],v[1],v[2],v[3]??2.4)}
  get window(){return this.calm?.24:.165}
  press(n,down){
    if(!down)return;if(this.mode==='echo')return this._sing(n);
    const a=this.life.host.audio;if(n==='act'){this.clap=1;sound(a,'clap')}else if(n==='left'||n==='right'){this.foot[n==='left'?0:1]=1;sound(a,'stamp')}else return;
    let best=null;for(const o of this.list){if(o.done)continue;const d=Math.abs(o.t-this.at);if(o.t-this.at>this.window)break;if(d<=this.window*(o.dark?1.35:1)&&o.key===n&&(!best||d<Math.abs(best.t-this.at)))best=o}
    if(best){best.done='hit';this.hits++;this.run=(this.run??0)+1;this.flash={t:0,ok:true}}else{this.run=0;this.flash={t:0,ok:false}}
  }
  // ---- singing ----
  _sing(n){
    const L=lines[this.i];if(!tones[n]||this.phase!=='you')return;sound(this.life.host.audio,'voice',{hz:tones[n]/2,long:.34});this.sung.push(n);this.pop=0;this.life.host.hero?.body?.face?.act?.say('la',{how:'sing',seconds:.5});
    if(L[this.j]!==n){this.bad=true;this.phase='oops';this.wait=1.1;this.say('He shakes his head, and sings it again for you.');return}
    if(++this.j>=L.length){if(!this.bad)this.clean++;this.phase='good';this.wait=.9;this.say(['Yes.','He nods, and sings the next bit.','He’s coming a bit closer.','He’s smiling now.','He sings the last bit with you.'][this.i])}
  }
  _echo(dt){
    this.pop=(this.pop??1)+dt;if(this.phase==='you')return;if((this.wait-=dt)>0)return;const L=lines[this.i];
    if(this.phase==='he'){if(this.j<L.length){const n=L[this.j++];this.now=n;this.nowAt=this.t;sound(this.life.host.audio,'voice',{hz:tones[n],long:.42});this.wait=this.calm?.72:.52;if(this.j===1)this.say('Listen.')}else{this.phase='you';this.j=0;this.sung=[];this.now=null;this.say('Now you.')}}
    else if(this.phase==='oops'){this.phase='he';this.j=0;this.sung=[];this.wait=.3}
    else{this.i++;if(this.i>=lines.length)return this.finish(Math.max(.25,this.clean/lines.length),'“It’s all there,” he says. “It’s all flat. But it’s all there.”');this.bad=false;this.phase='he';this.j=0;this.sung=[];this.wait=.5}
  }
  // ---- dancing ----
  step(dt){
    if(this.mode==='echo')return this._echo(dt);
    this.at+=dt;const a=this.life.host.audio;this.foot[0]=Math.max(0,this.foot[0]-dt*4);this.foot[1]=Math.max(0,this.foot[1]-dt*4);this.clap=Math.max(0,this.clap-dt*4);if(this.flash&&(this.flash.t+=dt)>.4)this.flash=null;
    while(this.marks.length&&this.marks[0].t<=this.at){const m=this.marks.shift();if(m.word)this.say(m.word);if(m.look)this._look(m.look);if(m.mark)this._mark(m.mark)}
    while(this.head<this.list.length&&this.list[this.head].t+this.window*1.4<this.at){const o=this.list[this.head++];if(!o.done){o.done='miss';this.run=0}}
    // The pipe plays what the feet should do; when it breaks, only the feet are left.
    while(this.pipeAt<this.list.length&&this.list[this.pipeAt].t<=this.at){const o=this.list[this.pipeAt];if(!o.dark)sound(a,'pipe',{hz:pipe[(this.pipeAt*2+(this.pipeAt>>2))%5],long:o.long?.36:.17});if(this.stage||this.mode==='rehearse')sound(a,'stamp',{gain:o.dark?.25:.45});this.pipeAt++;this.beat=0;this.side=(this.side??0)^1}
    this.beat=(this.beat??1)+dt;
    if(this.at>this.stop){const s=this.hits/this.list.length;if(this.mode==='perform')Object.assign(this.life.flags,{'b3:place':s>=.55?'fourth':'fifth'});this.finish(s,this.mode==='perform'?'For a moment there isn’t a sound. Then the whole theatre’s on its feet.':s>=.75?'Midon takes the pipes out of his mouth. “That was good,” he says. He sounds quite surprised.':s>=.3?'“It’ll do,” says Midon. “We’ll go over the middle bit tomorrow.”':'“And again,” says Midon. “From the top.”')}
  }
  _mark(m){
    const s=this.stage,q=this.seats;if(m==='gap'){this.say(this.life.flags['b3:gap']==='open'?'They’re standing the way they sat in the ship. There’s one gap in the row.':'They’re standing the way they sat in the ship, and there’s a gap. Then they all move up by one, and you can’t see it any more.');s?.set(this.life.flags['b3:gap']==='open'?'open':'close');q?.('still');sound(this.life.host.audio,'pipe',{hz:147,long:2.6,gain:.7});return}
    if(m==='gull')for(const [i,hz] of [587,494,587,659,587,494,440].entries())sound(this.life.host.audio,'voice',{hz,long:.7,at:.6+i*.72});
    if(m==='laugh')q?.('laugh');else if(m==='still'||m==='gull'||m==='silent')q?.('still');else if(m==='join')q?.('warm');s?.set(m==='gull'||m==='silent'?'stand':'dance');
  }
  gone(){super.gone();this.seats?.('end');this.stage?.set?.('stand')}
  finish(score,text){if(this.done)return;super.finish(score,text);if(score!==null&&this.lens?.on)this.wait=2.6;if(this.lens?.on)this.home=1.4}
  update(dt){super.update(dt);if(this.lens?.on){if(this.done&&this.home!==undefined&&(this.home-=dt)<0){this.lens.back(1.0);this.home=undefined}this.lens.update(dt)}}
  // ---- what one sees ----
  draw(c,w,h){
    if(this.mode==='echo')return this._drawEcho(c,w,h);const k=SILVER,small=w<620,low=this.city?h*.74:h*.70;if(this.city)c.clearRect(0,0,w,h);
    if(!this.city){
      ground(c,0,0,w,h);const g=frieze(c,w,low+h*.02),H=Math.min(h*.52,w*(small?.52:.36)),n=small?3:5,b=clamp((this.beat??1)*4),up=Math.sin(Math.PI*b)*.7,now=this.list[Math.max(0,this.pipeAt-1)],dark=now?.dark,span=small?w*.94:Math.min(w*.80,H*3.6),x0=(small?w*.5:w*.44)-span/2,on=this.mode==='perform',look=this.life.flags?.['b3:look'];
      const wool={sail:C.white,blue:'#4a7c93',bare:C.deep}[look];
      for(let i=0;i<n;i++){const me=i===(n>>1),x=x0+span*(i+.5)/n,L=me?this.foot[0]:dark?0:this.side?up:0,R=me?this.foot[1]:dark?0:this.side?0:up,cl=me?this.clap:now?.key==='act'?1-b:0,z=this.still?.5:1;
        const p=blend(L>=R?'stamp':OTHER,'clap',clamp(cl*1.4)),pose=blend('stand',p,Math.max(cl,clamp((L>=R?L:R)*1.2)*z));
        figure(c,x,g,H*(me?1.03:.97),pose,{dress:'exomis',head:on?'man':['man','youth','man','old','youth'][(i+(small?1:0))%5],...(on?{mask:1,wears:'blade'}:{}),cloth:me?C.white:on&&wool&&look!=='sail'?wool:undefined,thin:me?C.fold:undefined,handN:cl>.4?'flat':'fist',handF:cl>.4?'flat':'fist'})}
      if(!small)figure(c,x0+span+H*.36,g,H*.97,'pipe',{dir:-1,dress:'long',head:'youth',wears:'band',hem:true,over:dark?pipesDown:pipes(k),reach:dark?{near:[x0+span+H*.30,g-H*.46],far:[x0+span+H*.27,g-H*.44]}:null});
    }
    // the lane: three lines, one for each foot and one for the hands
    const y0=low+h*.045,room=h-y0-h*.02,row=room/3,hx=w*(small?.24:.28),speed=w*(small?.36:.26),keys=['left','act','right'],name=['Left','Clap','Right'];
    c.fillStyle=this.city?'#10160be0':C.ink;c.fillRect(0,y0-10,w,h-y0+10);if(this.city){c.fillStyle=C.fold;c.fillRect(0,y0-10,w,2)}
    keys.forEach((q,i)=>{const y=y0+row*(i+.5),p=q==='act'?this.clap:this.foot[i?1:0];strokes(c,[[[[0,y],[w*.5,y],[w,y]],1.4,1,1]],C.thin);say(c,name[i],16,y-1,{size:small?17:19,align:'left',base:'middle'});dot(c,hx,y,row*.40,C.ink);ring(c,hx,y,row*.40,2.5+3*p,C.pale)});
    for(const o of this.list){const x=hx+(o.t-this.at)*speed;if(x<hx*.62)continue;if(x>w+40)break;if(o.done==='hit'&&x<hx)continue;const y=y0+row*(keys.indexOf(o.key)+.5);if(o.dark&&!this.calm){const q=1-(x-hx)/(w*.5);if(q<0)continue;c.globalAlpha=.10+.12*q}else c.globalAlpha=o.done==='miss'?.25:1;
      if(o.key==='act'){for(const d of [-1,1])handAt(c,x+d*row*.05,y+row*.22,row*.058,'flat',-Math.PI/2+d*.12,{k:{...k,body:C.gold},dir:d})}else sole(c,x,y,Math.min(row*.46,w*.04),o.key==='left'?-1:1,o.long)}c.globalAlpha=1;
    if(this.flash){c.globalAlpha=1-this.flash.t/.4;say(c,this.flash.ok?'In time':'Off',hx+row*.62,y0+row*.5,{size:19,c:this.flash.ok?C.right:wrong(),base:'middle',align:'left',how:'600'});c.globalAlpha=1}
  }
  // The boy sings, the other sings it back: birds on four lines between them.
  _drawEcho(c,w,h){
    const k=SILVER,small=w<620,g=frieze(c,w,h),H=Math.min(h*.66,w*.50),L=lines[Math.min(this.i,lines.length-1)],he=this.phase==='he',you=this.phase==='you',bx=w*(small?.17:.15),mx=w*(small?.84:.86);
    figure(c,bx,g,H*.72,he?'talk':'stand',{dress:'tunic',head:'boy',big:1.12,look:he?-.12:0,sings:he&&this.now&&this.t-(this.nowAt??0)<.34,handN:he?'open':'fist'});figure(c,mx,g,H,you?'talk':'stand',{dir:-1,dress:'cloak',head:'man',cloth:C.white,thin:C.fold,look:you?-.08:.10,sings:you&&this.pop<.34,handN:you?'open':'fist'});
    const x0=w*(small?.10:.29),x1=w*(small?.90:.70),top=h*(small?.13:.17),step=((small?g-H*1.12:g-H*.22)-top)/4,line=['High','Higher','Lower','Low'],S=[];for(let i=0;i<4;i++){const y=top+step*(i+.5);S.push([[[x0,y],[(x0+x1)/2,y+1],[x1,y]],2.2,.8,.8]);if(!small)say(c,line[i],x0-12,y,{size:19,align:'right',base:'middle'});else say(c,line[i],x0,y-6,{size:16,align:'left',c:C.rope})}strokes(c,S,C.fold);
    // His are red like the clay and look at the other; the ones sung back are white and look at him.
    const put=(n,i,own,big)=>{const x=x0+(x1-x0)*(i+(small?1.15:.7))/(L.length+(small?.7:.4)),y=top+step*(3-high[n]+.5);bird(c,x,y,Math.min(step*.40,small?17:27)*(big?1.25:1),{k,tone:own?C.white:C.gold,dir:own?-1:1})};
    if(he||this.phase==='oops')L.slice(0,this.phase==='oops'?L.length:this.j).forEach((n,i)=>put(n,i,false,i===this.j-1&&this.t-(this.nowAt??0)<.3));this.sung.forEach((n,i)=>put(n,i,true,i===this.sung.length-1&&this.pop<.2));
    tally(c,w/2,Math.max(24,h*.055),this.i,lines.length,13,k);
  }
}
const OTHER={...poses.stamp,fn:poses.stamp.ff,ff:poses.stamp.fn};
/** The print of a sandal: long for a long step, short for a short one; the hollow of the foot tells left from right. */
function sole(c,x,y,s,side,long){const l=long?1.75:1.0;c.save();c.translate(x,y);shape(c,[[-s*l,0],[-s*.86*l,-s*.44*side],[-s*.3*l,-s*.40*side],[s*.2*l,-s*.60*side],[s*.78*l,-s*.58*side],[s*l,-s*.1*side],[s*.82*l,s*.34*side],[s*.25*l,s*.42*side],[-s*.3*l,s*.16*side],[-s*.84*l,s*.38*side]],C.silver,C.ink,1.6);strokes(c,[[[[-s*.62*l,-s*.22*side],[-s*.62*l,s*.18*side]],2,.9,.9],[[[s*.18*l,-s*.42*side],[s*.62*l,-s*.06*side],[s*.18*l,s*.22*side]],2.2,.8,.8]],C.ink);c.restore()}
