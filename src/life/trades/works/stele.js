// Letters in stone, in stoichedon: every letter stands under the one above,
// in a grid, without a space between the words. The painter has laid the
// line out in red. If he has left a letter out, the grid knows it first.
// Attic letters as they were still cut in these years (E for a long e, O for
// a long o, XS for Ionic X). The formula is that of the city's decrees.
import {Craft} from './craft.js';
import {C,clamp,mix,noise,line,disc,word,ease,under} from './art.js';
import {SILVER,shape,strokes,lay,boxed} from '../../works-art/brush.js';
import {reachIn} from '../../works-art/figure.js';
import {pole} from '../../works-art/things.js';
const arc=(a,b)=>Array.from({length:9},(_,i)=>{const t=mix(a,b,i/8);return [.5+.40*Math.cos(t),.5+.42*Math.sin(t)]});
const D=-Math.PI/2;
// Strokes in a box from 0 to 1, each from where the chisel is set to where it leaves.
export const letters={
  Α:[[[.5,.02],[.08,.98]],[[.5,.02],[.92,.98]],[[.24,.64],[.76,.64]]],Β:[[[.16,.02],[.16,.98]],[[.16,.02],[.72,.24]],[[.72,.24],[.16,.48]],[[.16,.48],[.8,.74]],[[.8,.74],[.16,.98]]],
  Δ:[[[.5,.04],[.06,.96]],[[.5,.04],[.94,.96]],[[.06,.96],[.94,.96]]],Ε:[[[.16,.02],[.16,.98]],[[.16,.03],[.82,.03]],[[.16,.5],[.72,.5]],[[.16,.97],[.82,.97]]],
  Η:[[[.14,.02],[.14,.98]],[[.86,.02],[.86,.98]],[[.14,.5],[.86,.5]]],Ι:[[[.5,.02],[.5,.98]]],Κ:[[[.18,.02],[.18,.98]],[[.82,.04],[.2,.5]],[[.2,.5],[.86,.96]]],Λ:[[[.2,.02],[.2,.98]],[[.2,.98],[.8,.62]]],
  Μ:[[[.14,.04],[.06,.98]],[[.14,.04],[.5,.62]],[[.86,.04],[.5,.62]],[[.86,.04],[.94,.98]]],Ν:[[[.14,.04],[.14,.98]],[[.14,.04],[.84,.80]],[[.84,.02],[.84,.80]]],
  Ο:[arc(D,D-Math.PI),arc(D,D+Math.PI)],Ρ:[[[.2,.02],[.2,.98]],[[.2,.03],[.78,.28]],[[.78,.28],[.2,.54]]],Π:[[[.14,.03],[.86,.03]],[[.14,.03],[.14,.98]],[[.86,.03],[.86,.62]]],
  Σ:[[[.84,.04],[.16,.24]],[[.16,.24],[.74,.5]],[[.74,.5],[.16,.76]],[[.16,.76],[.84,.96]]],Τ:[[[.06,.04],[.94,.04]],[[.5,.04],[.5,.98]]],Υ:[[[.1,.03],[.5,.5]],[[.9,.03],[.5,.5]],[[.5,.5],[.5,.98]]],Χ:[[[.12,.04],[.88,.96]],[[.88,.04],[.12,.96]]],
  Θ:[arc(D,D-Math.PI),arc(D,D+Math.PI),[[.46,.5],[.56,.5]]],Φ:[arc(D,D-Math.PI),arc(D,D+Math.PI),[[.5,-.06],[.5,1.06]]],Γ:[[[.2,.98],[.2,.02]],[[.2,.04],[.8,.04]]],
};
export const texts={
  decree:{title:'A decree of the city',head:'ΕΔΟΧΣΕΝ ΤΕΙ ΒΟΛΕΙ ΚΑΙ ΤΟΙ ΔΕΜΟΙ · ΑΝΤΙΟΧΙΣ …',means:'“The Council and the People decided. Antiochis …”',rows:['ΕΔΟΧΣΕΝΤΕ','ΙΒΟΛΕΙΚΑΙ'],cut:'ΤΟΙΔΕΜΟΙΑ',out:4,next:'ΝΤΙΟΧΙΣΕΠ'},
  honours:{title:'A man who is praised',head:'… ΕΠΑΙΝΕΣΑΙ ΔΕ ΣΟΤΕΡΙΔΕΝ …',means:'“… and to praise Soterides …”',rows:['ΕΠΑΙΝΕΣΑ'],cut:'ΙΔΕΣΟΤΕΡ',out:5,next:'ΙΔΕΝΕΠΕΙ'},
  grave:{title:'A stone for Soterides',head:'ΕΝΘΑΔΕ ΚΕΙΤΑΙ ΣΟΤΕΡΙΔΕΣ …',means:'“Here lies Soterides …”',rows:['ΕΝΘΑΔΕΚΕΙ'],cut:'ΤΑΙΣΟΤΕΡΙ',out:6,next:'ΔΕΣΗΟΝΜΕΤ'},
  names:{title:'Four names',head:'ΣΟΣΙΑΣ · ΤΙΜΟΝ · ΣΙΜΙΑΣ · ΣΑΝΝΙΟΝ',means:'Four men, one under the other.',rows:['ΣΟΣΙΑΣ ','ΤΙΜΟΝ  ','ΣΙΜΙΑΣ '],cut:'ΣΑΝΝΙΟΝ',out:3,next:'       '},
};
export default class Stele extends Craft{
  static title='Letters in stone';static trade='At the letter-cutter’s';static skill='stone';
  static how='Set the chisel along the stroke and hold; let go where the stroke ends. For a slanting stroke hold two keys at once, or draw along it with a finger. Each letter stands under the one above. If a row does not come out, ask before cutting further.';
  static keys=[[['up','down','left','right'],'Up, Down, Left, Right'],['alt','“Something is missing here.”']];
  static open='Take your time. You can’t rub it out again.';
  setup(){
    const T=this.txt=texts[this.opts.text]??texts.decree;this.n=T.cut.length;this.fault=this.opts.fault!==false;this.fixed=!this.fault;this.row=this.fault?T.cut.slice(0,T.out)+T.cut.slice(T.out+1)+' ':T.cut;
    this.li=0;this.si=0;this.p=0;this.done_=[];this.marks=[];this.dust=[];this.asked=0;this.tap=0;this.flow=0;
  }
  geo(){const w=Math.min(560,this.wide?620:560)/this.n,c=Math.min(66,w),rows=this.txt.rows.length+2;return {c,h:c*1.12,x:-this.n*c/2,y:this.wide?128:150,rows}}
  cell(i,r){const G=this.geo();return [G.x+i*G.c+G.c*.17,G.y+r*G.h+G.h*.15,G.c*.66,G.h*.68]}
  stroke(){const ch=letters[this.row[this.li]];return ch?.[this.si]}
  static len(s){let l=0;for(let i=1;i<s.length;i++)l+=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);return l}
  tick(dt){
    if(this.li>=this.n||!this.stroke()){return this.row[this.li]===' '&&!this.fixed?this.found():this.sum()}
    if(this.rest>0){this.rest-=dt;return}
    const s=this.stroke(),a=s[0],b=s.at(-1),l=Stele.len(s),d=[b[0]-a[0],b[1]-a[1]],m=Math.hypot(...d)||1;let x=0,y=0;
    if(this.ptr.down){const [cx,cy,cw,ch]=this.cell(this.li,this.txt.rows.length),q=this.point(s,Math.min(1,this.p));const px=(this.ptr.x-cx)/cw,py=(this.ptr.y-cy)/ch;x=px-q[0];y=py-q[1];const dist=Math.hypot(x,y);if(dist<.10||dist>1.1){x=y=0}}
    else{x=this.ax||(+this.on('right')-+this.on('left'));y=this.ay||(+this.on('down')-+this.on('up'))}
    const v=Math.hypot(x,y),along=v?(x*d[0]+y*d[1])/v/m:0,slant=Math.min(Math.abs(d[0]),Math.abs(d[1]))>.24;
    if(v&&along>(this.calm||this.ptr.down?.62:slant?.86:.88)){
      this.p+=dt*(this.calm?1.05:1.5)*(1+.06*this.level+(this.calm?.1:.45)*this.flow)/l;this.cutting=true;this.wrong=0;this.tap-=dt;
      if(this.tap<=0){this.tap=.13-.045*this.flow;this.sound('tick',noise(this.t));const q=this.at(s,Math.min(1.1,this.p));for(let i=0;i<4;i++)this.dust.push({x:q[0],y:q[1],vx:(noise(this.t*31+i)-.5)*90,vy:-30-60*noise(this.t*17+i),l:1})}
      if(this.p>1.17){this.sound('chip');this.say('That’s gone too far. The edge has chipped.');this.end_(.25)}
    }else{
      if(this.cutting&&v===0||this.cutting&&along<0){this.cutting=false;if(this.p>.80)this.end_(clamp(1.12-Math.abs(this.p-1)*3.6));else this.shorts=(this.shorts??0)+1}
      if(v&&!this.cutting){this.wrong=(this.wrong??0)+dt;if(this.wrong>.55)this.mutter('Not that way. Follow the red line.',3)}
    }
  }
  end_(q){this.done_.push([this.li,this.si,Math.min(this.p,1.17),this.row[this.li]]);this.marks.push(q);this.cutting=false;this.p=0;this.si++;// A clean stroke makes the next one lighter: after a few of them the chisel runs.
    this.flow=q>.8?Math.min(1,this.flow+.17):this.flow*.4;this.rest=.10-.06*this.flow;this.keys.delete('none');
    if(this.si>=letters[this.row[this.li]].length){this.si=0;this.li++;this.sound('dull');
      if(!this.fixed&&this.li===this.txt.out+1&&!this.warned){this.warned=true;this.mutter('He looks at the rows above, and then along his own.',0)}
      else if(this.marks.slice(-3).every(m=>m>.8))this.mutter(['That’s good. He’s getting quicker.','That’s straight, right under the one above.','That’s a nice clean edge.'][this.li%3],4)}}
  press(n){
    if(n!=='alt')return;if(this.fixed)return this.say(this.fault?'“It’s all right now,” says Euthydikos. “Go on.”':'“There’s nothing missing,” says Euthydikos. “Go on, cut!”');
    if(this.li>this.txt.out)return this.found();
    this.fixed=true;this.asked=1;this.row=this.txt.cut;this.sound('good');this.say('“You’re right,” says Euthydikos. “There are eight there, and it ought to be nine.”'.replace('Eight',['','','','','','Five','Six','Seven','Eight'][this.n-1]??'One less').replace('nine',['','','','','','','six','seven','eight','nine'][this.n]??'more')+' He takes the brush and lays the row again. “You counted.”');
    this.flash=this.t;
  }
  // The row is cut, and the last place is empty: some of it has to come out again.
  found(){if(this.fixed)return;this.fixed=true;this.erased=this.t;this.asked=.0;this.sound('chip');this.say('The row doesn’t come out. There’s a letter missing, and he’s cut it like that. Now it’s all got to be ground down and cut again.');
    this.row=this.txt.cut;this.done_=this.done_.filter(d=>d[0]<this.txt.out);this.li=this.txt.out;this.si=0;this.p=0;this.rest=1.2;this.sunk=true;
    // The teacher cuts most of it anew; he does the letter that was missing.
    for(let i=this.txt.out+1;i<this.n;i++)letters[this.row[i]].forEach((s,k)=>this.done_.push([i,k,1,this.row[i]]));this.short=true}
  sum(){const m=this.marks.reduce((a,b)=>a+b,0)/Math.max(1,this.marks.length);this.finish(clamp(m-.03*(this.shorts??0)-(this.sunk?.28:0)),{counted:!this.sunk,text:this.opts.text??'decree'})}
  verdict(s){return (this.sunk?'“You’ll always see the dent there,” says Euthydikos. “I’ve got four of those up on the Acropolis. I never walk past them.” ':this.asked?'“My brother-in-law painted that,” says Euthydikos. “Wait till I tell him!” ':'')+(s>.84?'He tilts the stone to the light and looks along it for a long time. “I’ve got nothing to say,” he says. “I’m trying to find something.”':s>.6?'“That’s good,” he says. “You can read that from the road.”':s>.35?'“You can read it,” he says. “If you know what it says.”':'“We’ll put it round the back,” he says.')}
  point(s,p){const l=Stele.len(s)*p;let g=0;for(let i=1;i<s.length;i++){const d=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);if(g+d>=l||i===s.length-1){const t=(l-g)/d;return [mix(s[i-1][0],s[i][0],t),mix(s[i-1][1],s[i][1],t)]}g+=d}return s[0]}
  at(s,p,i=this.li,r=this.txt.rows.length){const [x,y,w,h]=this.cell(i,r),q=this.point(s,p);return [x+q[0]*w,y+q[1]*h]}
  _cut(g,i,r,s,p,w=6){const n=8,pts=[];for(let k=0;k<=n;k++)pts.push(this.at(s,p*k/n,i,r));line(g,pts.map(([x,y])=>[x+1.4,y+1.6]),w+1,'#ffffffcc');line(g,pts,w,'#79867f');line(g,pts.map(([x,y])=>[x-.8,y-.9]),w*.45,'#2f3a33')}
  paint(g){
    const F=this.bands(g),G=this.geo(),T=this.txt,k=T.rows.length,w=Math.min(this.W-16,G.c*this.n+76),x0=-w/2,red='#ad3f34';
    // the slab, white marble, with its small moulding; the veins in it are hardly more than a thought
    lay(g,'slab',x0-16,this.top-6,w+32,F-this.top+8,g=>{const t=this.top-4;shape(g,[[x0,t,1],[x0+w,t,1],[x0+w,F,1],[x0,F,1]],boxed(g,x0-w*.3,t-60,w*1.9,(F-t)*1.7,'#ccd5d0'),C.ink,2.4);const V=[];for(let i=0;i<26;i++){const y=t+noise(i)*(F-t),x=x0+noise(i*1.7)*w*.7,l=40+noise(i*2)*130;V.push([[[x,y],[x+l*.4,y+5+noise(i*3)*6],[x+l,y+3+noise(i*4)*12]],1.4+noise(i*5)*1.6,.3,.1])}g.globalAlpha=.55;strokes(g,V,'#9aa7a1');g.globalAlpha=1;strokes(g,[[[[x0+w-9,t+8],[x0+w-9,F-10]],4,.6,.6],[[[x0+12,F-8],[x0+w-12,F-8]],4,.6,.6]],'#8d9a94')});
    word(g,T.head,0,this.top+40,{within:Math.min(this.W,w)-28,size:this.wide?21:19,c:'#7a2127'});word(g,T.means,0,this.top+40+under(28),{within:Math.min(this.W,w)-28,size:17,c:'#2c3827',italic:true});
    // the grid the painter has ruled, fine as a hair
    for(let i=0;i<=this.n;i++)line(g,[[G.x+i*G.c,G.y-6],[G.x+i*G.c,G.y+G.h*(k+2)+4]],.9,'#a03c3466');for(let r=0;r<=k+2;r++)line(g,[[G.x-6,G.y+r*G.h],[G.x+G.c*this.n+6,G.y+r*G.h]],.9,'#a03c3466');
    if(this.sunk){const [x,y,,h]=this.cell(T.out,k);g.fillStyle='#a9b5af';g.fillRect(x-8,y-6,G.c*(this.n-T.out)-6,h+12)}
    T.rows.forEach((row,r)=>[...row].forEach((c,i)=>letters[c]?.forEach(s=>this._cut(g,i,r,s,1))));
    if(!this.sunk||this.t-this.erased>1)[...this.row].forEach((c,i)=>{if(i<this.li||!letters[c])return;const f=this.flash?ease((this.t-this.flash)/.8):1;letters[c].forEach((s,j)=>{if(i===this.li&&j<this.si)return;g.globalAlpha=f;line(g,Array.from({length:9},(_,z)=>this.at(s,z/8,i)),i===this.li&&j===this.si?5.4:4,i===this.li&&j===this.si?red:'#b9564c');g.globalAlpha=1})});
    [...T.next].forEach((c,i)=>letters[c]?.forEach(s=>line(g,Array.from({length:9},(_,z)=>this.at(s,z/8,i,k+1)),3,'#b98a84')));
    for(const [i,j,p,c] of this.done_)this._cut(g,i,k,letters[c][j],p);
    const s=this.stage==='play'&&!(this.rest>.2)?this.stroke():null;
    if(s){
      if(this.p>0)this._cut(g,this.li,k,s,this.p);const a=this.at(s,Math.min(1.17,this.p)),b=this.at(s,1),d=Math.atan2(this.at(s,.3)[1]-this.at(s,0)[1],this.at(s,.3)[0]-this.at(s,0)[0]);
      disc(g,...b,6,red);if(!this.cutting){const z=this.still?0:Math.sin(this.t*5)*3,e=[a[0]+Math.cos(d)*(28+z),a[1]+Math.sin(d)*(28+z)];line(g,[a,e],3.6,C.ink);line(g,[[e[0]+Math.cos(d+2.6)*11,e[1]+Math.sin(d+2.6)*11],e,[e[0]+Math.cos(d-2.6)*11,e[1]+Math.sin(d-2.6)*11]],3.6,C.ink)}
      // He holds the chisel from below, and strikes from below: what is to be cut, and counted, stays in sight.
      const hit=this.cutting?clamp(this.tap/.13):.55,ux=.78,uy=.626,P=(k,o=0)=>[a[0]+ux*k-uy*o,a[1]+uy*k+ux*o],iron=C.iron,far=(q,t)=>(F+90-q[1])/Math.sin(t)/4.4;
      pole(g,P(12),P(112),9,11,SILVER,iron,2);shape(g,[[...P(0),1],[...P(16,-4.5),1],[...P(16,4.5),1]],iron,C.ink,2);strokes(g,[[[P(16,-1.6),P(108,-2)],2,.8,.6]],C.white);const f=P(60,2);reachIn(g,f[0]-4,f[1]+8,4.4,'fist',-1.12,{cloth:C.sleeve,long:far(f,1.12)});
      // the mallet falls along the line of the chisel
      const m=P(122+hit*34),r=Math.atan2(uy,ux)+hit*.16,q=(x,y)=>[m[0]+x*Math.cos(r)-y*Math.sin(r),m[1]+x*Math.sin(r)+y*Math.cos(r)];pole(g,q(4,20),q(4,150),11,10,SILVER,C.wood,2);shape(g,[[...q(-16,-25),1],[...q(23,-31),1],[...q(23,31),1],[...q(-16,25),1]],C.wood,C.ink,2.4);strokes(g,[-13,0,13].map(v=>[[q(-12,v),q(4,v*1.1),q(19,v*1.2)],1.8]),C.thin);const h=q(4,122);reachIn(g,h[0]+6,h[1]+5,4.4,'fist',Math.PI+.98,{flip:-1,cloth:C.sleeve,long:far(h,.98)});
    }
    for(const p of this.dust){p.l-=this.dt*1.67;p.x+=p.vx*this.dt;p.y+=p.vy*this.dt;p.vy+=360*this.dt;if(p.l>0){disc(g,p.x,p.y,3.1*p.l,C.ink);disc(g,p.x,p.y,2.2*p.l,C.white)}}this.dust=this.dust.filter(p=>p.l>0);
  }
}
