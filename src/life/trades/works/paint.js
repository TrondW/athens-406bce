// Painting a red-figure cup. The brush goes on by itself; he leads it along
// the scratched sketch. What he paints is the edge. Then the ground is laid
// in black round it, and the figure is what was left alone.
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,line,disc,ring,smooth,word,noise} from './art.js';
import {RED,SILVER,shape,strokes,lay,leafCut} from '../../works-art/brush.js';
import {reachIn} from '../../works-art/figure.js';
import {strap,pole,openJar,stool} from '../../works-art/things.js';
// The cup itself is the one red-figure thing in the game: here the painting is the work.
const CUP=RED.body;
// Closed outlines in a box from -100 to 100, in strokes that share their ends,
// and the thin lines inside that are drawn when the edge is dry. Our own drawings.
export const subjects={
  dolphin:{name:'A dolphin',why:'He lives by the harbour, and he likes anything with a fish on it.',strokes:[
    [[88,34],[74,14],[50,-10],[24,-27],[4,-33]],[[4,-33],[0,-50],[-16,-60],[-14,-46],[-18,-32]],[[-18,-32],[-42,-22],[-62,-2],[-72,16]],
    [[-72,16],[-90,14],[-100,26],[-84,30],[-78,36],[-84,50],[-70,48],[-62,30]],[[-62,30],[-40,16],[-16,8],[4,8]],[[4,8],[0,24],[10,36],[16,24],[24,12]],[[24,12],[44,16],[60,28],[74,38],[88,34]]],
    inner:[[[-60,14],[-30,-4],[4,-10],[36,0],[60,18]],[[74,24],[66,28],[58,26]],[[-14,-44],[-6,-36]],[[8,14],[14,28]]],eye:[58,12]},
  owl:{name:'An owl',why:'It’s for his son. The boy’s sitting on a jury for the first time.',strokes:[
    [[-46,-58],[-30,-74],[-4,-78],[20,-74],[36,-58]],[[36,-58],[42,-40],[34,-24],[42,-4],[44,22]],[[44,22],[40,46],[26,64],[12,72]],[[12,72],[14,88],[4,88],[-2,74],[-10,74],[-10,90],[-20,88],[-20,70]],
    [[-20,70],[-44,76],[-72,92],[-84,86]],[[-84,86],[-66,60],[-58,30],[-54,0]],[[-54,0],[-46,-20],[-52,-40],[-46,-58]]],
    inner:[[[-36,-24],[-10,-16],[24,-24]],[[-6,-44],[-10,-34],[-4,-28],[0,-36],[-6,-44]],[[-30,2],[-44,40],[-66,78]],[[-6,0],[-20,42],[-44,72]],[[10,2],[14,30],[4,58]],[[26,4],[28,30],[20,54]]],eyes:[[-26,-44,13],[14,-44,13]]},
  horse:{name:'A horse',why:'He had to sell his in the spring, and he misses it.',strokes:[
    [[-70,88],[-66,46],[-50,10],[-24,-26]],[[-24,-26],[-8,-50],[2,-62],[6,-86],[18,-64]],[[18,-64],[34,-50],[50,-26],[70,0]],[[70,0],[84,12],[84,26],[72,34],[58,32]],[[58,32],[44,22],[28,16],[14,20]],[[14,20],[10,44],[20,68],[34,88]],[[34,88],[0,94],[-36,94],[-70,88]]],
    inner:[[[-58,50],[-34,16],[-10,-20],[4,-44]],[[-62,70],[-32,34],[-8,0],[8,-34]],[[-40,84],[-18,50],[0,20]],[[14,20],[22,2],[18,-20]],[[70,22],[62,20],[56,24]],[[18,-64],[8,-54],[6,-40]]],eye:[34,-28]},
};
const S=2.35,Y=300;
const long=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l};
export default class Paint extends Craft{
  static title='Painting a cup';static trade='At the painter’s table';static skill='clay';
  static how='Lead the brush along the scratched line. It goes on by itself. Lift it at the end of each stroke; the slip in the bowl dries while he thinks. The figure is not painted at all. It is what he leaves.';
  static keys=[['act','Set the brush down'],[['up','down','left','right'],'Up, Down, Left, Right']];
  static open='Do the outline first. The black comes after that.';
  setup(){this.pick=0;this.ids=Object.keys(subjects).slice(0,Math.max(1,1+this.level));if(this.opts.subject)this.ids=[this.opts.subject];else if(this.opts.all)this.ids=Object.keys(subjects);this.wish=this.opts.wish??null;this.set(this.ids[0]);this.choosing=this.ids.length>1;this.wetness=1;this.brushSound=this.loop({low:2900,q:2.6,pink:false})}
  set(id){this.id=id;this.sub=subjects[id];this.path=this.sub.strokes.map(s=>smooth(s,14).map(([x,y])=>[x*S,Y+y*S]));this.n=0;this.mine=[];this.marks=[];this.now=null;this.done_=0}
  go(){if(this.choosing){this.say(this.wish?subjects[this.wish].why:'Which one?');this.hint([[['left','right'],'Another, Another'],['act','This one']])}}
  press(n){
    if(this.choosing){if(n==='left'||n==='right'){this.pick=(this.pick+(n==='right'?1:-1)+this.ids.length)%this.ids.length;this.set(this.ids[this.pick]);this.sound('tick',.2);this.say(this.sub.name+'.')}
      if(n==='act'){this.choosing=false;this.hint(this.constructor.keys);this.sound('dip');this.say(!this.wish||this.wish===this.id?'Good. He’s scratched it in with a bit of wood. Now follow the line.':'“That isn’t what he asked for,” she says. “Oh, go on, then. Perhaps he’ll like it.”')}return}
    if(n==='act'&&!this.now&&this.n<this.path.length)this.down();
  }
  touch(what){if(this.choosing)return this.press(what==='down'?(this.ptr.x>0?'right':'left'):'');if(what==='down'&&!this.now&&this.n<this.path.length)this.down();if(what==='up'&&this.now&&this.now.p>.9)this.lift()}
  down(){const p=this.path[this.n],[x,y]=p[0],a=Math.atan2(p[3][1]-y,p[3][0]-x);this.now={x,y,a,i:0,p:0,pts:[[x,y]],err:0,k:0,load:this.wetness,len:long(p),gone:0};this.sound('dip');this.idle=0}
  tick(dt){
    if(this.choosing)return;
    if(this.n>=this.path.length){this.done_+=dt/(this.still?.5:3.6);if(this.done_>=1)this.sum();return}
    if(!this.now){this.idle=(this.idle??0)+dt;if(!this.calm&&this.idle>2.5){this.wetness=Math.max(.35,this.wetness-dt*.11);this.mutter('The slip’s getting thick.',6)}return}
    const s=this.now,p=this.path[this.n],speed=(this.calm?62:82)+5*this.level;let want=null;
    if(this.ptr.down){const dx=this.ptr.x-s.x,dy=this.ptr.y-s.y;if(Math.hypot(dx,dy)>7)want=Math.atan2(dy,dx)}
    else{const x=this.ax||(+this.on('right')-+this.on('left')),y=this.ay||(+this.on('down')-+this.on('up'));if(x||y)want=Math.atan2(y,x)}
    // The nearest place on the sketch, only looked for ahead of the last one.
    let best=1e9,at=s.i;for(let i=s.i;i<Math.min(p.length,s.i+9);i++){const d=Math.hypot(p[i][0]-s.x,p[i][1]-s.y);if(d<best){best=d;at=i}}s.i=at;s.p=at/(p.length-1);
    const j=Math.min(p.length-1,at+3),along=Math.atan2(p[j][1]-p[Math.max(0,j-3)][1],p[j][0]-p[Math.max(0,j-3)][0]),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
    // A practised wrist knows part of the way itself.
    const help=want===null?.12:(this.calm?.62:.46)+.03*this.level,aim=Math.atan2(p[j][1]-s.y,p[j][0]-s.x);let turn=want===null?0:clamp(wrap(want-s.a),-1,1)*(1-help)*8;turn+=clamp(wrap(mix2(along,aim)-s.a),-1,1)*help*11;
    if(want!==null&&Math.cos(want-along)<-.2)turn=clamp(wrap(want-s.a),-1,1)*5;
    s.a+=turn*dt;s.x+=Math.cos(s.a)*speed*dt;s.y+=Math.sin(s.a)*speed*dt;s.gone+=speed*dt;s.pts.push([s.x,s.y]);s.err+=best*best;s.k++;this.brushSound.set(.025,2600+600*Math.sin(s.a));
    if(best>30)this.mutter('Come back to the line.',3);
    if(s.i>=p.length-2||s.gone>s.len*1.35)this.lift();
  }
  lift(){
    const s=this.now,rms=Math.sqrt(s.err/Math.max(1,s.k)),cover=s.p;this.marks.push(clamp(1.08-rms/(this.calm?30:22))*clamp(cover+.05)*(.75+.25*s.load));this.mine.push({pts:thin(s.pts),load:s.load});this.now=null;this.n++;this.brushSound.set(0);this.idle=0;this.wetness=1;
    const m=this.marks.at(-1);if(this.n<this.path.length)this.say(m>.85?['That’s a good clean line.','Now the next one just like that.','He’s got the hang of it now.','Good.'][this.n%4]:m>.5?'It’s a bit wobbly.':'That’s gone right off. He’ll have to hide it with the black.');
    else{this.say('Now fill in the black, right up to the line, and not over it.');this.hint([]);this.sound('brush')}
  }
  sum(){const s=this.marks.reduce((a,b)=>a+b,0)/this.marks.length,right=!this.wish||this.wish===this.id;this.finish(s*(right?1:.94),{subject:this.id,right,gives:'painted'})}
  verdict(s){const w=this.wish&&this.wish!==this.id?' And it is not what he asked for. ':' ';return s>.86?'“Look at that!” says Melitta. “I wish I’d done that one.”'+w:s>.62?'“That’s good,” says Melitta. “He’ll be pleased with that.”'+w:s>.38?'“It’s all right from a distance,” says Melitta. “Put it at the back.”'+w:'“What is it?” says Melitta. “No, don’t tell me.”'+w}
  // ---- the picture ----
  figure(){const p=this.mine.flatMap(m=>m.pts);return p}
  paint(g){
    const show=this.stage==='show',k=show?1:clamp(this.done_),R=276,ink=RED.line,at=l=>l.map(([x,y])=>[x*S,Y+y*S]);
    // the cup from above, with its two handles; the wide brush has gone round in it
    for(const s of [-1,1]){const p=[[-14,-48],[40,-46],[64,-30],[60,0],[64,30],[40,46],[-14,48]].map(([x,y])=>[s*(R+x),Y+y]);strap(g,p,13,k>.5?RED.line:CUP,k>.5?CUP:ink,2)}
    lay(g,'tondo',-R-2,Y-R-2,R*2+4,R*2+4,g=>{disc(g,0,Y,R,CUP);g.save();g.beginPath();g.arc(0,Y,R,0,TAU);g.clip();for(let i=0;i<90;i++){const r=R*Math.sqrt(noise(i)),a=noise(i+.3)*TAU,l=.25+noise(i+.6)*.9,p=[];for(let j=0;j<6;j++)p.push([Math.cos(a+l*j/5)*r,Y+Math.sin(a+l*j/5)*r]);g.globalAlpha=.10;strokes(g,[[p,1.5+noise(i+.8)*4,.4,.2]],i%2?'#a95c30':'#f0b889')}g.restore();g.globalAlpha=1;ring(g,0,Y,R-1,2,ink)});
    g.save();g.beginPath();g.arc(0,Y,R-3,0,TAU);g.clip();
    if(k>0){ // black runs round the figure from the edge inwards
      g.fillStyle=C.glaze;if(k<1&&!show){g.save();g.beginPath();for(let i=0;i<=46;i++){const a=-1.57+TAU*clamp(k*1.5)*i/46;g.lineTo(Math.cos(a)*R*1.2,Y+Math.sin(a)*R*1.2)}g.lineTo(0,Y);g.closePath();g.clip()}
      g.beginPath();g.arc(0,Y,R,0,TAU);this.figure().forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill('evenodd');
      const L=[];for(let i=0;i<34;i++){const a=noise(i)*TAU,r=noise(i+.4)*R*.5+R*.48,p=[];for(let j=0;j<5;j++)p.push([Math.cos(a+j*.16)*r,Y+Math.sin(a+j*.16)*r]);L.push([p,1+noise(i+.7)*3,.4,.2])}g.globalAlpha=.5;strokes(g,L,C.streak);g.globalAlpha=1;if(k<1&&!show)g.restore();
      const v=show?1:clamp((k-.68)/.3);if(v>0){g.globalAlpha=v;strokes(g,this.sub.inner.map((l,i)=>[at(l),i%3===2?3.2:4.6,.35,.15]),ink);strokes(g,this._dilute(),RED.thin);this._eyes(g);g.globalAlpha=1;ring(g,0,Y,R-20,2.4,CUP);ring(g,0,Y,R-46,2.4,CUP);this._wreath(g,R-33)}
    }
    if(k<=0){
      // The sketch, scratched in with a point of wood; the stroke that is next is the darkest.
      this.path.forEach((p,i)=>{if(i>=this.n||this.choosing){const now=i===this.n&&!this.choosing;g.setLineDash(now?[]:[8,6]);line(g,p,now?3.2:2,now?'#4a200d':'#6e3517');g.setLineDash([])}});
      if(this.choosing){g.globalAlpha=.75;strokes(g,this.sub.inner.map(l=>[at(l),2.6,.3,.2]),'#6e3517');g.globalAlpha=1}
    }
    for(const m of this.mine)line(g,m.pts,mix(5,8.4,m.load),ink);
    if(this.now)line(g,this.now.pts,mix(5,8.4,this.now.load),ink);
    if(!this.now&&!this.choosing&&this.n<this.path.length&&!show){const [x,y]=this.path[this.n][0],q=this.path[this.n][4],a=Math.atan2(q[1]-y,q[0]-x),b=this.still?0:Math.sin(this.t*4)*3,e=(r,t=0)=>[x+Math.cos(a+t)*r,y+Math.sin(a+t)*r];for(const [w,c] of [[7,ink],[3.2,'#ffffff']]){ring(g,x,y,13+b,w,c);line(g,[e(20),e(40)],w,c);line(g,[e(31,-.45),e(40),e(31,.45)],w,c)}}
    g.restore();
    if(!show&&!this.choosing&&this.stage==='play'){const s=this.now??(k<=0&&this.n<this.path.length?{x:this.path[this.n][0][0]+16,y:this.path[this.n][0][1]+18}:null);if(s){const X=s.x+44,E=s.y+28;pole(g,[s.x+92,s.y+58],[s.x+12,s.y+8],7,4.4,SILVER,C.wood,1.4);shape(g,[[s.x,s.y],[s.x+7,s.y+9],[s.x+15,s.y+12],[s.x+16,s.y+6],[s.x+8,s.y+2]],ink,C.silver,1);reachIn(g,X,E,4.3,'fist',Math.PI+.62,{flip:-1,cloth:C.sleeve,long:150})}}
    if(this.wide){const x=-424,F=this.B-24;if(!show){stool(g,x,F,104,84);openJar(g,x,F-84,40,'bowl',.7,{wet:true,c:this.wetness>.7?'#7a4526':'#3a2014',wall:6});word(g,this.wetness>.7?'slip, thin':'slip, thick',x,F-146,{size:17,c:C.dim})}if(this.wish&&!show){word(g,'Asked for:',420,110,{size:17,c:C.dim});word(g,subjects[this.wish].name.toLowerCase(),420,138,{size:21})}}
    if(this.choosing)word(g,'‹  '+this.sub.name+'  ›',0,Y+R-52,{size:26,c:ink});
  }
  /** Diluted glaze: the small lines that one sees only from near. */
  _dilute(){return this.sub.inner.slice(0,4).map(l=>[l.map(([x,y])=>[x*S+7,Y+y*S+9]),1.8,.4,.2])}
  _eyes(g){const e=this.sub.eye,put=(x,y,r)=>{ring(g,x*S,Y+y*S,r*S,2.6,RED.line);disc(g,x*S,Y+y*S,r*S*.42,RED.line)};if(e)put(...e,5);for(const v of this.sub.eyes??[])put(...v)}
/** The border inside the lip, left in the colour of the clay like the figure: a wreath of olive that closes at the top. */
  _wreath(g,r){lay(g,'wreath',-r-16,Y-r-16,r*2+32,r*2+32,g=>{const n=30,at=t=>[Math.cos(t)*r,Y+Math.sin(t)*r];for(const s of [-1,1]){strokes(g,[[Array.from({length:19},(_,i)=>at(Math.PI/2+s*(i/18)*(Math.PI-.10))),2,.9,.5]],CUP);for(let i=0;i<n;i++){const t=Math.PI/2+s*(.05+i/n*(Math.PI-.16)),[x,y]=at(t),d=t+s*Math.PI/2;leafCut(g,x,y,d+(i%2?.5:-.5),25,CUP,CUP,.2)}}for(const a of [-.05,0,.05]){const [x,y]=at(-Math.PI/2+a);disc(g,x,y,3,CUP)}})}
}
const mix2=(a,b)=>Math.atan2(Math.sin(a)+Math.sin(b)*1.2,Math.cos(a)+Math.cos(b)*1.2);
const thin=p=>p.filter((_,i)=>i%3===0||i===p.length-1);
