// The last stretch of the torch race. Whoever runs hard gets there soon, and
// with a dead torch. Run, feel the flame go small, ease off, run again.
import {Bench,grain} from '../../home/works/bench.js';
import {C,SILVER,Keep,frieze,say,plate,rule,strokes,shape,dot,course,clamp,mix} from '../../works-art/brush.js';
import {figure,stride} from '../../works-art/figure.js';
import {torch,fire,column,masonry,glow} from '../../works-art/things.js';
const WAY=100;
export default class Torch extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'The first whose torch still burns',how:'Hold Space to run. The wind of running eats the flame: ease off when it is small. Left and right shield it from the gusts.',touch:'Hold “Run”. Ease off when the flame is small. Shield it from the gusts.',buttons:[['left','Shield left'],['right','Shield right'],['act','Run',true]]});
    this.x=0;this.v=0;this.f=.9;this.others=[{x:4,v:4.1,name:'Aiantis'},{x:-3,v:4.35,name:'Leontis'},{x:1,v:3.8,name:'Oineis'}];this.out=0;this.keep=new Keep();
  }
  gust(){const k=Math.floor(this.t/3.1),u=this.t%3.1;return u<1.5&&k>0?(grain(k,8)<.5?-1:1):0}
  step(dt){
    if(this.t<1.2)return;const run=this.down.has('act'),g=this.gust(),guard=(this.down.has('right')?1:0)-(this.down.has('left')?1:0);
    this.v+=((run?6.2:2.6)-this.v)*(1-Math.exp(-1.8*dt));this.x+=this.v*dt;
    const wind=Math.max(0,this.v-3.1)*.095*(this.calm?.6:1)+(g&&guard!==g?.12:0);this.f=Math.max(0,Math.min(1,this.f+(.17*(1-this.f)-wind)*dt));
    // The others are no better at it: one of them loses his flame before the gate.
    for(const [i,o] of this.others.entries()){if(o.dead)continue;o.x+=o.v*dt*(1+.12*Math.sin(this.t*.9+i*2));if(i===1&&o.x>71){o.dead=true;this.say(o.name+' has lost his flame. He goes on running, out of politeness.')}}
    if(this.f<=.02){this.out++;this.f=.55;this.v=.5;this.say(this.out>2?'It’s out! The potters are rolling up their sleeves.':'It’s out! Somebody in the crowd’s got a lamp. It takes ages to catch.');this.life.host.sound?.('act');if(this.out>2)return this.finish(.25)}
    else if(this.f<.3&&!(this.told>this.t)){this.told=this.t+5;this.say('It’s getting small! Slow down!')}
    if(this.x>=WAY){const ahead=this.others.filter(o=>!o.dead&&o.x>=WAY).length;this.finish(Math.max(.35,1-ahead*.22-this.out*.15),ahead?'The altar’s lit already. But his is still burning!':'He holds it to the wood, and nothing happens. Then the whole altar goes up, and so does the shouting.')}
  }
  // Night is the glaze itself. The runners in the short tunic, on two grounds:
  // the others behind and higher, he in front; people stand along the way.
  draw(c,w,h){
    const k=SILVER,keep=this.keep.next(),small=w<620,floor=h*.85,v=w/42,cam=this.x-12,X=x=>(x-cam)*v,H=Math.min(h*.52,w*.46),up=floor-h*.13;
    keep.lay(c,'still','',0,0,w,h,c=>{frieze(c,w,h,{border:'tongues',line:false});strokes(c,[[[[0,floor],[w*.5,floor+2],[w,floor]],2.8,1,1],[[[0,up+2],[w*.5,up],[w,up+2]],2.4,1,1]],C.silver)},true);
    // Those who watch, dim; brighter where a torch goes by.
    const n0=Math.floor(cam/4.6)-1;for(let i=n0;i<(cam+46)/4.6;i++){const at=i*4.6+grain(i)*1.6;if(at>WAY-4)continue;const near=Math.abs(at-this.x)<7,z=['cloak','peplos','long','cloak'][Math.floor(grain(i,2)*4)],wo=z==='peplos';figure(c,X(at),up,H*(.60+.06*grain(i,4)),near&&i%2?'talk':'stand',{dir:-1,dress:z,head:wo?'woman':['man','old','youth'][Math.floor(grain(i,5)*3)],cloth:near?'#5d6d58':'#36432f',skin:near?C.cloth:'#667363',look:0})}
    // The gate: the altar with the wood laid ready.
    const gx=X(WAY);if(gx<w+260){const W=Math.max(v*4.2,h*.16),ah=h*.20;masonry(c,gx,up,W,ah,ah/3,{k,key:'altar'});shape(c,[[gx-v*.4,up-ah,1],[gx+W+v*.4,up-ah,1],[gx+W+v*.4,up-ah-h*.03,1],[gx-v*.4,up-ah-h*.03,1]],C.silver,C.ink,1.6);for(let i=0;i<5;i++)strokes(c,[[[[gx+W*(.12+i*.17),up-ah-h*.03],[gx+W*(.2+i*.15),up-ah-h*(.07+.012*(i%2))]],9,.8,.8]],C.wood);if(this.x>=WAY)fire(c,gx+W/2,up-ah-h*.04,h*.2,this.still?0:this.t,{k,wide:.7})}
    const run=(x,y,s,f,p,o,wind)=>{const pose=this.still?'run':stride(p),hop=this.still?0:Math.abs(Math.sin(p*Math.PI*2))*s*.018,sc=s/100,hand=[x+sc*23,y-sc*82-hop];figure(c,x,y-hop,s,pose,{dress:'tunic',head:'youth',wears:'band',...o,reach:{near:hand,...(o.guard?{far:[hand[0]+sc*(o.guard>0?13:-11),hand[1]-sc*20]}:{})},handF:o.guard?'open':'fist'});torch(c,hand[0],hand[1],s*.27,f,this.still?0:this.t+x,{k,wind:-wind,turn:.12});};
    const g=this.gust(),guard=(this.down.has('right')?1:0)-(this.down.has('left')?1:0);
    this.others.forEach((o,i)=>run(X(o.x),up+h*(.02+i*.012),H*.80,o.dead?0:.5,o.x*.155+i*.3,{cloth:C.deep,head:i===2?'man':'youth',by:[keep,i]},.5));
    const mx=X(this.x),my=floor-2;if(this.f>0)glow(c,mx+H*.25,my-H*1.1,H*(.35+.65*this.f),.5);
    run(mx,my,H,Math.max(this.f,.001),this.x*.145,{cloth:C.white,thin:C.fold,by:[keep,'he'],guard:this.t>1.2?guard:0},clamp(this.v*.13-(g*.5),-1,1));
    // The flame as a measure, and which side the gust comes from.
    const W=Math.min(280,w*.6);rule(c,w/2-W/2,42,W,26,[{to:.3,word:'',on:false},{to:1,word:'',on:true}],this.f,{k,size:18,mark:.3});say(c,'flame',w/2,93,{size:19});
    if(g&&this.t>1.2){const S=[];for(let i=0;i<4;i++){const y=h*(.31+.05*i),x=w/2-g*W*(.2+.08*(i%2))+(this.still?0:g*((this.t*160+i*60)%120-60));S.push([[[x-g*90,y],[x-g*20,y-5],[x+g*40,y],[x+g*52,y-9],[x+g*42,y-13]],3.4,.3,.6])}strokes(c,S,C.pale);plate(c,g<0?'‹ gust from the left':'gust from the right ›',w/2,122,{size:20})}
    course(c,w*.1,h-46,w*.8,Math.min(1,this.x/WAY),this.others.map(o=>o.x/WAY));
  }
}
