// Setting roof tiles from the eaves up. A tile is let slide down the rafters
// until its foot lies a hand's breadth over the one below. Too short and the
// rain gets in; too far and it pushes the others off the edge.
import {Bench,grain} from './bench.js';
import {C,SILVER,ground,branch,say,plate,shape,strokes,lay} from '../../works-art/brush.js';
import {figure,reachIn} from '../../works-art/figure.js';
import {pole} from '../../works-art/things.js';
const COLS=3,ROWS=3,LEN=1,LAP=.18,TOP=3.35;
export default class Tiles extends Bench{
  constructor(life,opts,end){
    super(life,opts,end,{title:'From the eaves up',how:'Hold Space to let the tile slide, let go to stop it. Up pulls it back. Enter lays it. One hand of overlap, no more.',pad:'Hold the stick down to let the tile slide, let go to stop it. Up pulls it back. A lays it. One hand of overlap, no more.',touch:'Hold “Let it slide”, and let go when its foot covers the marked hand’s breadth.',buttons:[['up','Pull back'],['down','Let it slide'],['act','Lay it',true]]});
    this.laid=[];this.next();
  }
  key(e){if(e.code==='Space'){e.preventDefault();if(!e.repeat)this.hit('down');return}super.key(e)}
  begin(){super.begin();const u=this.up;globalThis.removeEventListener?.('keyup',u);this.up=e=>e.code==='Space'?this.let('down'):u(e);globalThis.addEventListener?.('keyup',this.up)}
  next(){this.pos=TOP;this.v=0;this.slid=false}
  get row(){return this.laid.length%ROWS}
  get col(){return Math.floor(this.laid.length/ROWS)}
  /** Where its foot ought to be, up the slope from the eaves. */
  get goal(){const below=this.laid[this.laid.length-1];return this.row?below.at+LEN-LAP:0}
  step(dt){
    const d=this.down,k=this.calm?.55:1;
    if(d.has('down')){this.v=Math.min(1.15,this.v+1.5*dt)*1;this.slid=true}else this.v=Math.max(0,this.v-6*dt);
    if(d.has('up'))this.pos=Math.min(TOP,this.pos+.45*dt);this.pos-=this.v*k*dt;
    const end=this.goal-.26;if(this.pos<end){this.pos=end;this.v=0;if(!this.knock){this.knock=true;this.say('It’s knocked against the one below. Pull it back.')}}else this.knock=false;
  }
  press(n,down){
    if(n!=='act'||!down)return;if(!this.slid)return this.say('It’s got to come down first.');
    const off=this.pos-this.goal,q=Math.max(0,1-Math.max(0,Math.abs(off)-.025)/.24);this.laid.push({at:this.pos,q});this.life.host.sound?.('act');
    this.say(q>.85?'That one’s perfect.':off>0?'That’s too short. The rain’ll come in there.':'That’s too far down. It’s lying on the next one.');
    if(this.laid.length===COLS*ROWS){const s=this.laid.reduce((a,b)=>a+b.q,0)/this.laid.length;return this.finish(s,s>.85?'The ridge tiles go on, and then a whole jug of water, to try it. It’s bone dry inside.':s>.5?'There’s one drip, over by the wall. He puts a bowl under it.':'It’s all right as long as it doesn’t rain.')}this.next();
  }
  // The slope from in front: rafters, laths, and red tiles from the eaves up.
  draw(c,w,h){
    const k=SILVER;ground(c,0,0,w,h);
    const s=Math.min(h/4.25,w/4.4),wide=s*.92,x0=w/2-wide*COLS/2,base=h-s*.42,y=p=>base-p*s,L=x0-wide*.6,R=x0+wide*(COLS+.6);
    // A neighbour on the ladder hands them up.
    if(w>900){const lx=L-s*.75,H=h*.50,ly=h-H*.40;for(const q of [-1,1])pole(c,[lx-s*.42+q*s*.16,h+4],[lx+s*.30+q*s*.16,h*.20],6,5,k,C.wood,1.3);for(let i=0;i<11;i++){const t=i/11,X=lx-s*.42+s*.72*t,Y=h-(h*.8)*t;pole(c,[X-s*.18,Y],[X+s*.18,Y],5,5,k,C.wood,1.2)}
      figure(c,lx-s*.10,ly,H,'aloft',{dress:'exomis',head:'man',wears:'cap',handN:'flat',handF:'flat',reach:{near:[lx+s*.20,ly-H*.99],far:[lx-s*.02,ly-H*1.0]}});c.save();c.translate(lx+s*.10,ly-H*1.03);c.rotate(-.12);flat(c,-s*.36,-s*.13,s*.72,s*.13,k);c.restore()}
    c.fillStyle='#323e29';c.fillRect(L,base+6,R-L,h);branch(c,L,base+9,R-L,18,k);
    lay(c,'rafters',L-4,y(3.62),R-L+8,s*3.66,c=>{for(let i=0;i<=7;i++){const x=x0-wide*.5+i*wide*(COLS+.9)/7;pole(c,[x,y(3.55)],[x,base+4],12,12,k,'#78805c',1.4)}for(let p=.1;p<3.6;p+=.42)pole(c,[x0-wide*.55,y(p)],[x0+wide*(COLS+.55),y(p)+(grain(p*9)-.5)*3],8,7,k,C.wood,1.3)});
    const tile=(col,at,i,lift)=>{const x=x0+col*wide+wide*.03,W=wide*.94,t=y(at+LEN),b=y(at),f=[C.clay,'#ae6a4a','#c98a67'][i%3];if(lift){c.globalAlpha=.55;c.fillStyle=C.ink;c.fillRect(x+7,t+7,W,b-t+4);c.globalAlpha=1}
      shape(c,[[x,t,1],[x+W,t,1],[x+W,b,1],[x+W*.5,b+2],[x,b,1]],lift?C.lit:f,k.line,2);strokes(c,[[[[x+W*.09,t+4],[x+W*.09,b-6]],3,.9,.9],[[[x+W*.91,t+4],[x+W*.91,b-6]],3,.9,.9],[[[x+3,b-7],[x+W*.5,b-6],[x+W-3,b-7]],2.4,.9,.9]],k.line);strokes(c,[[[[x+W*.16,t+6],[x+W*.16,b-12]],1.6,.8,.8],[[[x+W*.3,(t+b)/2],[x+W*.5,(t+b)/2-3],[x+W*.64,(t+b)/2]],1.4],[[[x+W*.4,(t+b)/2+s*.2],[x+W*.6,(t+b)/2+s*.18],[x+W*.72,(t+b)/2+s*.2]],1.2]],C.earth)};
    // The upper one lies over the lower, so the lowest is drawn first.
    this.laid.forEach((b,i)=>tile(Math.floor(i/ROWS),b.at,i,false));
    if(this.laid.length<COLS*ROWS){const x=x0+this.col*wide,q=this.goal,a=y(q+LAP),b=y(q);
      // One hand's breadth of overlap: hatched, and its lower edge a broken line.
      c.fillStyle='#e4ece7cc';c.fillRect(x+4,a,wide-8,b-a);c.save();c.beginPath();c.rect(x+4,a,wide-8,b-a);c.clip();c.beginPath();for(let i=-20;i<wide+20;i+=11){c.moveTo(x+i,b);c.lineTo(x+i+(b-a),a)}c.strokeStyle=C.thin;c.lineWidth=1.8;c.stroke();c.restore();
      tile(this.col,this.pos,this.laid.length,true);const mark=(W,f)=>{c.beginPath();c.moveTo(x-16,b);c.lineTo(x+wide+16,b);c.strokeStyle=f;c.lineWidth=W;c.stroke()};mark(6,C.ink);c.setLineDash([9,6]);mark(3,C.white);c.setLineDash([]);
      for(const d of [-1,1])reachIn(c,x+wide*(.5+d*.24),y(this.pos+LEN*.86),s*.030,'flat',Math.PI/2+d*.10,{k,flip:d,cloth:C.sleeve,long:Math.max(60,y(this.pos+LEN*.86)/(s*.030)*1.1)})}
    // Cover tiles close the joints of the finished rows.
    const full=Math.floor(this.laid.length/ROWS);for(let q=1;q<full+(this.laid.length===COLS*ROWS?1:0);q++)if(q<COLS){const x=x0+q*wide;shape(c,[[x-s*.09,y(2.72),1],[x+s*.09,y(2.72),1],[x+s*.09,base+2,1],[x,base+6],[x-s*.09,base+2,1]],'#a25c3d',k.line,2);strokes(c,[[[[x-s*.02,y(2.66)],[x-s*.02,base-4]],1.6,.8,.8]],C.lit)}
const n=Math.min(COLS*ROWS,this.laid.length+1)+' of '+COLS*ROWS;w>900?say(c,n,24,40,{size:20,align:'left'}):plate(c,n,52,30,{size:19});
  }
}
const flat=(c,x,y,w,h,k)=>{shape(c,[[x,y,1],[x+w,y,1],[x+w,y+h,1],[x+w*.93,y+h,1],[x+w*.9,y+h*.5,1],[x+w*.1,y+h*.5,1],[x+w*.07,y+h,1],[x,y+h,1]],C.lit,k.line,1.6)};
