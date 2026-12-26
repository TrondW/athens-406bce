// The frogs' dance: the one in front shows the steps, and one does them after
// him, in time. Four rounds, each a little longer than the last.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,frieze,plate,tally} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {pipes,stone} from '../../works-art/things.js';
const WAYS=['left','right','up','down'],NAME={left:'Left',right:'Right',up:'Jump',down:'Down'},LENGTH=[3,4,5,6],PACE=.62;
export default class Chorus extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Everybody goes left',how:'Watch the frog in front. Then do the same with the arrows, in the same order.',touch:'Watch the frog in front. Then do the same, in the same order.',buttons:[['left','Left'],['right','Right'],['up','Jump'],['down','Down']]});
    this.round=0;this.marks=[];this.pace=this.calm?PACE*1.5:PACE;this.pose={who:0,way:null,t:0};this.deal();
  }
  deal(){const n=LENGTH[this.round];this.steps=[];for(let i=0;i<n;i++){let k=Math.floor(grain(this.round*7+i,3)*4);if(i>1&&WAYS[k]===this.steps[i-1]&&WAYS[k]===this.steps[i-2])k=(k+1)%4;this.steps.push(WAYS[k])}this.at=-1;this.show=1.1;this.mine=false;this.wrong=0;this.i=0;this.slow=0}
  press(n,down){
    if(!down||!this.mine||!WAYS.includes(n)||this.rest>0)return;this.move(1,n);this.slow=0;
    if(n===this.steps[this.i]){this.i++;this.life.host.sound?.('next')}else{this.wrong++;this.life.host.sound?.('act');this.say(['He’s walked into Myrto. She just turns him round.','The donkey went that way as well. They were both wrong.','That was a lovely step. It isn’t in this play.'][(this.wrong+this.round)%3]);if(this.wrong>=3)this.i=this.steps.length}
    if(this.i>=this.steps.length){this.marks.push(Math.max(0,1-this.wrong*.34));this.rest=1.2;if(!this.wrong)this.say(['Good! And now one more.','“You’ve done that before,” says Phanes. “In the water.”','They’re all doing it now. Somebody’s started to croak.','That’s it! That’s the whole lake!'][this.round])}
  }
  move(who,way){this.pose={who,way,t:.45}}
  step(dt){
    if(this.pose.t>0)this.pose.t-=dt;
    if(this.rest>0){this.rest-=dt;if(this.rest<=0){this.round++;if(this.round>=LENGTH.length){const s=this.marks.reduce((a,b)=>a+b,0)/this.marks.length;return this.finish(s,s>.8?'That’s thirty frogs, and only one of them’s a donkey.':'“It doesn’t matter,” says Phanes. “Real frogs get it wrong, too.”')}this.deal();this.say('Watch.')}return}
    if(!this.mine){this.show-=dt;if(this.show<=0){this.at++;if(this.at>=this.steps.length){this.mine=true;this.say('Now you.')}else{this.move(0,this.steps[this.at]);this.life.host.sound?.('note');this.show=this.pace}}}
    // Whoever has forgotten is shown it again; nobody is made to guess.
    else if((this.slow+=dt)>6&&!this.done){this.at=-1;this.mine=false;this.i=0;this.show=.6;this.slow=0;this.say('We’ll do it again. Watch.')}
  }
  // An actor in the mask of a frog, his cushions tied on under a tunic that is
  // too short. k: how much of the step is left; face: which way he looks.
  frog(c,x,y,H,way,k,face,o){
    const m=!way?0:this.still?(k>0?1:0):Math.sin(Math.max(0,Math.min(1,k/.45))*Math.PI),dx=way==='left'?-1:way==='right'?1:0,rest=o.i%2?'stand':'talk',p=blend(rest==='talk'?READY:'stand',{left:'lunge',right:'lunge',up:'leap',down:'frog'}[way]??'stand',Math.min(1,m*1.25));
    return figure(c,x+dx*m*H*.10,y,H,p,{dir:dx||face,dress:'padded',tights:true,handN:'open',handF:'open',sway:-m*3*(dx?1:.4),big:1.12,...o});
  }
  draw(c,w,h){
    const floor=frieze(c,w,h),p=this.pose,on=p.t>0,small=w<620,H=small?Math.min((floor-104)*.44,w*.56):Math.min((floor-104)*.86,w*.27),n=small||w>=1100?small?3:5:4,step=small?0:H*.17,lx=small?w*.5:Math.max(H*.5,w*.12),up=small?floor-H*1.10:floor-step,x0=small?H*.28:lx+H*.66,x1=w-(small?H*.28:w>900?H*.78:H*.34);
    // The one in front stands on a step and shows it; the others look at him. On a narrow pot he has a row to himself.
    if(small){c.fillStyle=C.silver;c.fillRect(w*.08,up,w*.84,2)}else stone(c,lx-H*.34,floor,H*.68,step,1);
    if(!small&&w>900)figure(c,w-H*.26,floor,H*.98,'pipe',{dir:-1,dress:'long',head:'youth',wears:'band',hem:true,over:pipes(SILVER)});
    const me=n>>1;for(let i=0;i<n;i++){const x=n>1?x0+(x1-x0)*i/(n-1):x0,late=i===n-1?.07:0;this.frog(c,x,floor,H*(i===me?1:.95),on&&p.who===1?p.way:null,p.t+(p.t>0?late:0),-1,i===me?{i,wears:'frog',cloth:C.white,thin:C.fold}:{i,wears:i%3===1?'frogUp':'frog',head:i===1?'man':'youth'})}
    this.frog(c,lx,up,H*.95,on&&p.who===0?p.way:null,p.t,1,{i:0,wears:'frog',hem:true});
    // The step in words, while it is shown; and how far he is.
    const word=on?NAME[p.way]:this.mine&&!(this.rest>0)?'Now you':'';if(word)plate(c,word,w/2,38);
    tally(c,w/2,80,this.mine?this.i:this.at+1,this.steps.length,13);
  }
}
const READY={hip:[0,49.4],lean:.05,bow:0,head:0,near:[17,58],far:[-6,54],en:1,ef:1,fn:[6,0,0],ff:[-8,0,.1]};
