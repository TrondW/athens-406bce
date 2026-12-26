// Laying mud brick along a cord. The cord shows the line; a brick that touches
// it pushes it, and then every brick after it is wrong as well. Bricks of the
// time were about a foot and a half square and lay in a bed of mud.
import {Bench,grain} from './bench.js';
import {C,SILVER,frieze,say,shape,strokes} from '../../works-art/brush.js';
import {reachIn} from '../../works-art/figure.js';
import {mud} from '../../works-art/things.js';
const ALL=8,GAP=5;
export default class Brick extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'Along the cord',how:'Arrows up and down move the brick, left and right turn it. Space sets it. Close to the cord, but never on it.',touch:'Drag to move the brick, sideways to turn it. Close to the cord, but never on it.',
      buttons:[['left','Turn left'],['right','Turn right'],['up','Away'],['down','Closer'],['act','Set it',true]]});
    this.laid=[];this.push=0;this.next();
  }
  listen(){let from=null;const cv=this.canvas;cv.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY];cv.setPointerCapture?.(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!from||this.done)return;this.y+=(e.clientY-from[1])*.35;this.a+=(e.clientX-from[0])*.05;from=[e.clientX,e.clientY];this.keep()});const off=()=>{from=null};cv.addEventListener('pointerup',off);cv.addEventListener('pointercancel',off)}
  // y: distance of the front edge from its right place, + is over the cord. a: degrees.
  next(){const i=this.laid.length;this.y=-26-grain(i,3)*16;this.a=(grain(i,7)>.5?1:-1)*(4+grain(i,5)*7)}
  keep(){this.y=Math.max(-60,Math.min(14,this.y));this.a=Math.max(-16,Math.min(16,this.a))}
  /** How far its worst corner stands out, in the same measure. */
  out(y=this.y,a=this.a){return y+Math.abs(a)*.9}
  step(dt){
    const d=this.down,k=this.calm?.6:1;if(d.has('up'))this.y-=30*k*dt;if(d.has('down'))this.y+=30*k*dt;if(d.has('left'))this.a-=11*k*dt;if(d.has('right'))this.a+=11*k*dt;this.keep();
    const o=this.out();if(o>GAP&&!this.touching){this.touching=true;this.push=Math.min(12,this.push+o*.35);this.say('The cord’s been knocked. It doesn’t quite go back.');this.life.host.sound?.('act')}else if(o<GAP-2)this.touching=false;
    this.push=Math.max(this.laid.length?1.2*this.laid.filter(b=>b.hit).length:0,this.push-dt*3);
  }
  press(n,down){
    if(n!=='act'||!down)return;const off=Math.abs(this.y)+Math.abs(this.a)*1.6,q=Math.max(0,1-Math.max(0,off-1.6)/20),hit=this.out()>GAP;
    this.laid.push({y:this.y,a:this.a,q:hit?q*.5:q,hit});this.life.host.sound?.('act');
    this.say(hit?'It’s touching the cord. Now the next one will be out as well.':q>.86?'True.':Math.abs(this.a)>3?'It’s crooked.':this.y<-6?'It’s too far back from the line.':'That’s near enough. The lime will cover it.');
    if(this.laid.length===ALL){const s=this.laid.reduce((a,b)=>a+b.q,0)/ALL;return this.finish(s,s>.86?'He takes the cord away and looks along the wall. It’s dead straight.':s>.55?'It’s a bit wavy. Most walls are.':'It’s crooked from one end to the other. It’ll have to do.')}this.next();
  }
  // Seen from above: field stones, wet clay on them, the bricks, and the cord in front.
  draw(c,w,h){
    const k=SILVER;frieze(c,w,h,{border:'tongues',line:false});
    const n=Math.min(ALL,w<640?4:ALL),size=Math.min(w/(n+.7),h*.42),shown=Math.max(0,Math.min(this.laid.length,ALL-1)-(n-1)),x0=(w-size*n)/2,line=h*.70,u=size/74;
    for(let i=-1;i<n*2+2;i++)for(let r=0;r<2;r++){const j=(i+shown*2)*2+r,x=x0+(i-.3)*size/2,y=line-size*(.02+.56*r)+(grain(j,3)-.5)*8,W=size*.49,H=size*.54,q=m=>(grain(j,m)-.5)*size*.09;shape(c,[[x+size*.05,y+q(1)],[x+q(2)*.4,y-H*.5],[x+W*.3,y-H+q(3)],[x+W*.8,y-H*.98+q(4)],[x+W,y-H*.5+q(5)*.4],[x+W*.85,y+q(6)],[x+W*.4,y+size*.02]],['#66726b','#75817a','#5a665f'][Math.abs(j)%3],k.line,2);strokes(c,[[[[x+W*.3,y-H*.62],[x+W*.5,y-H*.70],[x+W*.66,y-H*.6]],1.4]],'#a9b4ae')}
    const m=x0+size*Math.max(0,this.laid.length-shown+1)+6;shape(c,[[x0-8,line-size-3,1],[x0+size*.4,line-size-8],[(x0+m)/2,line-size-4],[m-size*.2,line-size-8],[m,line-size-2,1],[m+5,line-size*.6],[m+1,line-size*.3],[m-2,line+1,1],[(x0+m)/2,line+3],[x0-8,line,1],[x0-12,line-size*.4],[x0-7,line-size*.7]],'#86604a',k.line,2);
    const one=(i,b,lift)=>{c.save();c.translate(x0+(i-shown+.5)*size,line-size/2+b.y*u);c.rotate(b.a*Math.PI/180);if(lift){c.globalAlpha=.55;c.fillStyle=C.ink;c.fillRect(-size*.46,-size*.44,size*.95,size*.95);c.globalAlpha=1}mud(c,-size*.475,size*.475,size*.95,size*.95,i+3,{k,tone:lift?C.lit:undefined,e:2.4,rough:.012,straw:15});c.restore()};
    this.laid.forEach((b,i)=>{if(i>=shown)one(i,b,false)});
    if(this.laid.length<ALL){one(this.laid.length,this,true);const a=this.a*Math.PI/180,X=x0+(this.laid.length-shown+.5)*size,Y=line-size/2+this.y*u;for(const q of [-1,1]){const px=q*size*.27,py=-size*.36;reachIn(c,X+px*Math.cos(a)-py*Math.sin(a),Y+px*Math.sin(a)+py*Math.cos(a),size*.030,'open',Math.PI/2+a+q*.10,{k,flip:q,cloth:C.sleeve,long:Math.max(60,Y/(size*.030)*1.1)})}}
    // The cord between its two pegs, the clearest line in the picture.
    const y=line+GAP*u,x=x0+(this.laid.length-shown+.5)*size,cord=(W,f)=>{c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(x,y+this.push*u*2,w,y);c.strokeStyle=f;c.lineWidth=W;c.stroke()};cord(6.5,C.ink);cord(3.2,C.white);
    say(c,Math.min(ALL,this.laid.length+1)+' of '+ALL,24,h-22,{size:20,align:'left'});
  }
}
