// The day of the jugs. Everybody has his own, nobody says a word. Hold it to
// tip the jug: too little and nothing comes, too much and it runs into the
// beard. And one has to breathe. Smikythion pulls faces.
import {Bench} from '../home/works/bench.js';
import {C,SILVER,Keep,frieze,level,say,rule,shape,strokes,dot,clamp,mix,ease} from '../works-art/brush.js';
import {figure} from '../works-art/figure.js';
import {jar,openJar,stool,table} from '../works-art/things.js';
import {sound} from './sound.js';
export default class Jugs extends Bench{
  constructor(life,opts,end){super(life,opts,end,{title:'The day of the jugs',how:'Hold space: tip the jug. Let go: breathe. Down: look away, before you laugh.',touch:'Hold Drink to tip the jug, let go to breathe. Look away before you laugh.',buttons:[['act','Drink',true],['down','Look away']]});Object.assign(this,{left:1,tilt:0,air:1,his:1,spilt:0,ready:2.2,face:null,next:7,laugh:0,wet:0,keep:new Keep()})}
  get level(){const need=.20+.72*(1-this.left);return [need,need+.24]}  // the emptier the jug, the further it has to tip
  step(dt){
    if(this.ready>0){this.ready-=dt;if(this.ready<=0){this.say('The trumpet.');sound(this.life.host.audio,'trumpet',{hz:330,long:.9})}return}
    const k=this.calm?.75:1,away=this.down.has('down'),drink=this.down.has('act')&&!this.choke&&!away;this.tilt=Math.max(0,Math.min(1.22,this.tilt+(drink?.95:-1.7)*dt*k));const [a,b]=this.level;this.flow=0;
    if(this.tilt>a){this.flow=1;this.left-=dt*.068*(this.tilt>b?1.15:1);this.air-=dt*.21*k;if((this.gulp=(this.gulp??0)+dt)>.42){this.gulp=0;sound(this.life.host.audio,'drink')}if(this.tilt>b){this.spilt+=dt*.06;this.wet=1;this.say('It’s gone down his chin.')}}else this.air=Math.min(1,this.air+dt*(drink?.12:.72));
    this.wet=Math.max(0,this.wet-dt*.6);if(this.air<=0&&!this.choke){this.choke=1.7;this.say('He’s choking. He has to put it down for a bit.')}if(this.choke&&(this.choke-=dt)<=0){this.choke=0;this.air=.55;this.say('Drink. Breathe. Drink.')}
    // The rival drinks like a man who has done it before: steadily, and with a rest.
    this.his-=dt*(Math.sin(this.t*.9)>-.35?.041:.010)*k;
    if(!this.face&&(this.next-=dt)<0){this.face={t:0,met:0};this.next=8;this.say('Smikythion’s pulling faces at him across the table. Look down!')}
    if(this.face){this.face.t+=dt;if(this.face.t>.9&&!away)this.face.met+=dt;if(this.face.met>.9){this.face=null;this.choke=1.5;this.left=Math.min(1,this.left+.02);this.spilt+=.04;this.say('It came out of his nose. Nobody’s allowed to laugh, and they’re all shaking.')}else if(this.face.t>3){this.face=null;this.say('Smikythion’s given up. Drink!')}}
    if(this.left<=0||this.his<=0){const won=this.left<=0&&this.spilt<.22;this.life.flags['b3:jug']=won?'won':'lost';this.finish(won?1:Math.max(.2,.8*(1-this.left)),won?'He’s first! He turns his jug upside down, and there’s only one drop. Smikythion wants to see it done again.':this.left<=0?'He’s first, but half of it’s gone down his cloak. The judges are having a look at the cloak.':'Euthias has won. He turns his jug over and takes a bow, and he still isn’t allowed to say anything. It’s killing him.')}
  }
  // Two men on stools, a small table between them, and nobody says a word.
  draw(c,w,h){
    const k=SILVER,keep=this.keep.next(),small=w<620,g=level(h),H=small?Math.min(h*.62,w*.86):Math.min(h*.92,w*.60),s=H/100,x=w*(small?.27:.46),sx=w*(small?.80:.86),t=this.still?0:this.t,tilt=Math.min(1.2,this.tilt),drink=this.down.has('act'),up=ease(clamp(tilt*3+(drink?.3:0))),away=this.down.has('down'),jh=s*21,seat=g-s*26;
    keep.lay(c,'still','',0,0,w,h,c=>{frieze(c,w,h);for(const q of [x,sx])stool(c,q,g,s*26,s*26);table(c,(x+sx)/2+s*1,g,s*(small?22:30),s*31,{k})},true);
    // His jug: its lip comes to his mouth, and then it goes over.
    const lip=this.lip??[x+s*8,g-s*64],turn=-tilt*1.35*up,rest=[x+s*20,g-s*41],off=[-jh*.20,-jh*.5],co=Math.cos(turn),si=Math.sin(turn),mid=[mix(rest[0],lip[0]-(off[0]*co-off[1]*si)+s*.6,up),mix(rest[1],lip[1]-(off[0]*si+off[1]*co)+s*1.2,up)];
    const mine=c=>{const foot=[mid[0]-si*jh*.5,mid[1]+co*jh*.5];jar(c,foot[0],foot[1],jh,'jug',{k,body:C.lit,turn})};
    const near=[mid[0]+co*jh*.30-si*jh*.05,mid[1]+si*jh*.30+co*jh*.05],far=[mid[0]-si*jh*.44,mid[1]+co*jh*.44];
    // drawn between his two arms, so that he holds it
    const me=figure(c,x,seat+s*26,H,{hip:[0,27],lean:.02-.14*up,bow:0,near:[17,40],far:[19,44],fn:[21,0,0],ff:[15,0,0],en:1,ef:1,head:away?.42:-.20*up},{dress:'cloak',head:'man',wears:'wreath',cloth:C.white,cloak:C.white,thin:C.fold,handN:'cup',handF:'cup',by:[keep,'he'],reach:{near,far},under:(q)=>{q.save();q.scale(1/s,1/s);q.translate(-x,-g);mine(q);q.restore()}});
    this.lip=this.lip?[mix(this.lip[0],me.mouth[0],.3),mix(this.lip[1],me.mouth[1],.3)]:me.mouth;
    if(this.wet>0){const L=[];for(let i=0;i<5;i++){const q=(t*1.6+i*.21)%1,a=me.mouth[0]+s*(1+i*.9),b=me.mouth[1]+s*(3+q*22);L.push([[[a,b],[a+s*.3,b+s*2.6]],s*1.0,.5,1])}strokes(c,L,C.red)}
    // Euthias drinks steadily, and with a rest. Smikythion makes faces.
    const f=this.face?clamp(this.face.t*2):0,his=this.ready<=0&&!f&&Math.sin(this.t*.9)>-.35,hx=sx-s*20;
    const face=Object.assign((q,J)=>{const m=J.mouth;shape(q,[[m[0]-.6,m[1]-.8],[m[0]+3.4,m[1]+.4],[m[0]+4.6,m[1]+3.4],[m[0]+2.6,m[1]+4.2],[m[0]-.4,m[1]+1.6]],C.red,C.ink,.7)},{still:true}),jug=h=>jar(c,...h,jh,'jug',{k,handles:true});
    if(f)jug([(x+sx)/2+s*4,g-s*31]);const he=figure(c,sx,seat+s*26,H*.97,{hip:[0,27],lean:.05+.05*f,bow:0,near:[17,42],far:[20,45],fn:[21,0,0],ff:[15,0,0],en:f?-1:1,ef:f?-1:1,high:f?1:0,head:f?.12*Math.sin(t*7):-.02},{dir:-1,dress:'cloak',head:'youth',wears:'wreath',by:[keep,'other'],handN:f?'open':'cup',handF:f?'open':'cup',...(f?{over:face,wristN:-1.2,wristF:-1.6}:{}),reach:f?{near:[sx+s*4,g-s*78],far:[sx-s*9,g-s*84]}:{near:[hx+s*2,g-s*(his?44:41)],far:[hx-s*3,g-s*(his?41:38)]}});if(!f)jug([hx-s*1,g-s*(his?35:32)]);
    if(f)say(c,'Look down',Math.min(w-60,sx),g-s*92,{size:22,how:'600'});
    // Three plain measures: his jug and mine, how far to tip, and his breath.
    const J=small?h*.13:Math.min(h*.20,120),jy=small?J+24:J+30,j0=small?J*.55+16:w*.045+J*.4,j1=j0+J*(small?1.15:1.35);openJar(c,j0,jy,J,'jug',clamp(this.left),{k,c:'#9c3a42',wet:true,wall:J*.06});openJar(c,j1,jy,J,'jug',clamp(this.his),{k,c:'#9c3a42',wet:true,wall:J*.06});say(c,'Yours',j0,jy+22,{size:18});say(c,'Euthias',j1,jy+22,{size:18});
    const [a,b]=this.level,X=small?j1+J*.75:w*.045,W=small?w-X-18:Math.min(250,w*.22),y1=small?38:jy+74,y2=y1+(small?62:70);
    say(c,'Tip',X,y1-8,{size:18,align:'left'});rule(c,X,y1,W,24,[{to:a/1.25,word:'',on:false},{to:Math.min(1,b/1.25),word:'',on:true},{to:1,word:'',on:false}],tilt/1.25,{k});
    say(c,'Breath',X,y2-8,{size:18,align:'left'});rule(c,X,y2,W,24,[{to:.3,word:'',on:false},{to:1,word:'',on:true}],clamp(this.air),{k,mark:.3});
  }
}
