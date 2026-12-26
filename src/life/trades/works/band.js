// Weaving a pattern band. Four sheds, four notes: the pattern is a tune, and
// whoever has it in the hands does not look any more. A row that is wrong
// stands in the cloth, unless he takes it out again, as Penelope did.
import {Craft} from './craft.js';
import {C,TAU,clamp,mix,line,poly,word,ease} from './art.js';
import {SILVER,shape,strokes} from '../../works-art/brush.js';
import {figure,blend} from '../../works-art/figure.js';
import {pole} from '../../works-art/things.js';
const DIR=['left','up','right','down'];const up=[0,1,2,3],back=[3,2,1,0];
export const bands={
  zigzag:{name:'Running water',row:[...up,...back.slice(1),1,2,3,2,1,0,1,2,3,2,1,0,1,2,3,2,1],rows:24},
  diamond:{name:'Diamonds',row:[0,1,2,3,3,2,1,0,0,1,2,3,3,2,1,0,0,1,2,3,3,2,1,0,0,1,2,3],rows:28},
  goose:{name:'The goose’s eye',row:[0,1,2,3,0,1,2,3,2,1,0,3,2,1,0,1,2,3,0,1,2,3,2,1,0,3,2,1,0,1],rows:30},
};
const COLS=22,on=(c,s)=>{const u=((c%6)+6)%6,k=u<=3?u:6-u;return k===s||k===(s+1)%4};
export default class Band extends Craft{
  static title='A pattern band';static trade='At the loom';static skill='word';
  static how='Each key lifts other threads and leaves another row. Copy the finished band on the left, row by row, from below. There is no hurry. When the hands have the tune, she covers the band, and they go on alone.';
  static keys=[[['left','up','right','down'],'First shed, Second shed, Third shed, Fourth shed'],['alt','Take a row out']];
  static open='Don’t count. If you count, you’ll lose it.';
  setup(){this.b=bands[this.opts.band]??bands[['zigzag','diamond','goose'][Math.min(2,this.level)]];this.seq=this.b.row.slice(0,this.b.rows);this.made=[];this.undone=0;this.fly=1;this.beat=0;this.last=[];this.streak=0;this.cover=0;this.blind=0;this.next=null}
  press(n){
    if(n==='alt'){if(!this.made.length)return;this.made.pop();this.undone++;this.next=null;this.streak=0;this.sound('cut');return this.say(this.undone>3?'“Never mind,” she says. “I’ve done that a hundred times.”':'He pulls the thread out again. You can’t even see where it was.')}
    const s=DIR.indexOf(n);if(s<0||this.made.length>=this.seq.length)return;
    // Hands that are ahead of the shuttle are not made to wait: the next shed is kept for them.
    if(this.fly<.55){this.next=n;return}
    this.made.push(s);this.fly=0;this.beat=1;this.sound('shed',s);this.last.push(this.t);if(this.last.length>7)this.last.shift();
    const i=this.made.length-1,right=this.seq[i]===s;if(right){this.streak++;if(this.cover>.5){this.blind++;this.sound('shed',s+4)}}else this.streak=0;
    if(!right){if(this.level<2||this.calm)this.mutter('Something has gone crooked. Look at the row.',1.5)}
    else if(!this.calm&&this.streak===8&&!this.told){this.told=true;this.say('She puts a cloth over the finished one. “Now try it without looking.”')}
    else if(this.last.length>6&&this.last[6]-this.last[0]<5)this.mutter(['It goes like a tune now.','His hands are ahead of him.','He hasn’t looked at the other band for a while.'][i%3],6);
    if(this.made.length===this.seq.length)this.ending=this.t;
  }
  tick(dt){if(this.next&&this.fly>=.55){const n=this.next;this.next=null;this.press(n)}
    // The cloth over the copy goes up again by itself as soon as he is lost.
    this.cover=this.near(this.cover,!this.calm&&this.told&&this.streak>=4&&this.made.length<this.seq.length?1:0,5,dt);this.fly=Math.min(1,this.fly+dt*(this.still?9:4.2));this.beat=Math.max(0,this.beat-dt*3.4);if(this.ending!=null){if(this.t-this.ending>1.1)this.sum();else if(this.made.length<this.seq.length)this.ending=null}}
  get wrong(){return this.made.reduce((n,s,i)=>n+(s!==this.seq[i]),0)}
  sum(){const w=this.wrong/this.seq.length;this.finish(clamp(1-w*2.6-.012*Math.max(0,this.undone-2)+.012*Math.min(8,this.blind)),{wrong:this.wrong,band:this.b.name,gives:'band'})}
  touch(){}
  verdict(s,d){return s>.92?'She turns it over and looks at the back. “Good,” she says. “That’s really good.”':s>.7?'“'+['','One thread','Two rows','Three rows'][Math.min(3,d.wrong)]+' crooked. You will always see it. Nobody else.”':s>.4?'“It’s a nice pattern,” she says. “It’s just not the one I showed you.”':'“We’ll undo it,” she says. “We’ll have to start again, I’m afraid.”'}
  _cloth(g,x,y,w,rows,h,{ghost=false,from=0,mark=false}={}){
    const c=w/COLS;poly(g,[[x-9,y+4],[x+w+9,y+4],[x+w+9,y-rows.length*h],[x-9,y-rows.length*h]],C.wine);
    for(let r=0;r<rows.length;r++){const Y=y-(r+1)*h,bad=mark&&rows[r]!==this.seq[r];for(let i=0;i<COLS;i++){const hit=on(i,rows[r]);g.fillStyle=hit?C.white:'#43151a';const o=r===rows.length-1&&!ghost&&this.fly<1?1-this.fly:0;if(o>.0&&i/COLS>this.fly*1.3)continue;g.beginPath();g.ellipse(x+(i+.5)*c,Y+h/2,c*.56,h*.50,hit?.0:.14,0,TAU);g.fill();if(hit){g.fillStyle='#b99f7088';g.fillRect(x+i*c+c*.18,Y+h*.60,c*.64,h*.18)}}
      for(const e of [x-9,x+w+3]){g.fillStyle=r%2?C.gold:C.wine;g.fillRect(e,Y+1,6,h-1)}if(bad){line(g,[[x+w+13,Y+h/2],[x+w+30,Y+h/2]],4,C.white)}}
  }
  paint(g){
    const F=this.bands(g),wide=this.wide,W=wide?330:300,h=wide?13.2:13,x=wide?-112:-88,y=wide?452:470,n=this.made.length,show=this.stage==='show',ink=C.ink;
    // the loom: two posts, a cloth beam, warp with its weights, rods for the sheds
    const topY=this.top+(wide?26:46),wy=Math.min(F-46,y+58);for(const X of [x-50,x+W+50])pole(g,[X,F],[X,topY-10],20,16,SILVER,C.wood,2);pole(g,[x-72,topY],[x+W+72,topY],15,15,SILVER,C.wood,2);
    const A=[],B=[];for(let i=0;i<=COLS*2;i++){const X=x+i*W/COLS/2;(i%2?A:B).push([[X,y-n*h],[X,topY+8]])}for(const [l,c] of [[A,C.white],[B,'#c0645a']]){g.beginPath();for(const [p,q] of l){g.moveTo(...p);g.lineTo(...q)}g.strokeStyle=c;g.lineWidth=1.6;g.stroke()}
    // the ends of the warp hang down under the cloth, each bundle with its clay weight
    for(let i=0;i<8;i++){const X=x+(i+.5)*W/8,t=this.still?0:Math.sin(this.t*9+i)*2*this.beat;strokes(g,[-6,0,6].map(d=>[[[X+d*2,y+20],[X+d*.3+t,wy]],1.8,.9,.9]),C.white);shape(g,[[X-5+t,wy-3,1],[X+5+t,wy-3,1],[X+12+t,wy+25,1],[X-12+t,wy+25,1]],C.clay,ink,1.8);line(g,[[X-1.5+t,wy+5],[X+1.5+t,wy+5]],3,ink)}
    pole(g,[x-72,y+14],[x+W+72,y+14],16,16,SILVER,C.wood,2);
    if(!show)for(let s=0;s<4;s++){const Y=topY+24+s*15,l=this.made.at(-1)===s?6*this.beat:0,on=this.made.at(-1)===s&&this.beat>0;pole(g,[x-42,Y-l],[x+W+42,Y-l],on?8:6,on?8:6,SILVER,on?C.white:C.wood,1.6)}
    this._cloth(g,x,y,W,this.made,h,{mark:true});
    if(!show&&this.fly<1){const X=mix(n%2?x-60:x+W+60,n%2?x+W+60:x-60,ease(this.fly)),Y=y-n*h-h*.1;shape(g,[[X-32,Y],[X-14,Y-8],[X+14,Y-8],[X+32,Y],[X+14,Y+8],[X-14,Y+8]],C.wood,ink,2);line(g,[[X-12,Y],[X+12,Y]],5,C.wine)}
    if(this.beat>.05)pole(g,[x-24,y-n*h-4-10*this.beat],[x+W+24,y-n*h-4-10*this.beat],9,7,SILVER,C.wood,1.8);
    // the band to be copied
    const mw=wide?210:112,mx=wide?-452:-270,mh=h,visible=this.seq;this._cloth(g,mx,y,mw,visible,mh,{ghost:true});if(wide)word(g,this.b.name,mx+mw/2,y+36,{size:20});
    if(this.cover>.02&&!show){const a=y-n*mh,b=y-visible.length*mh-10,Y=mix(b,a,ease(this.cover)),S=[];shape(g,[[mx-16,b,1],[mx+mw+16,b,1],[mx+mw+13,Y,1],[mx+mw*.5,Y+4],[mx-13,Y,1]],C.white,ink,2);for(let i=1;i<9;i++)S.push([[[mx-16+i*(mw+32)/9,b+3],[mx-15+i*(mw+28)/9+3*Math.sin(i*2),(b+Y)/2],[mx-13+i*(mw+26)/9,Y-2]],2.2,.3,.5]);strokes(g,S,C.fold)}
    if(!show&&n<this.seq.length){const Y=y-n*mh-mh/2;shape(g,[[mx-29,Y-10,1],[mx-29,Y+10,1],[mx-11,Y,1]],C.white,ink,2);for(const d of [-1,1]){const q=Y+d*(mh/2+1.5);line(g,[[mx-10,q],[mx+mw+10,q]],4,ink);line(g,[[mx-10,q],[mx+mw+10,q]],2,C.white)}}
    // which key lifts which threads
    const threads=(X,Y,s)=>{for(let i=0;i<7;i++){g.beginPath();g.ellipse(X+i*10.5,Y,5.6,8,0,0,TAU);g.fillStyle=on(i,s)?C.white:'#43151a';g.fill();g.strokeStyle=on(i,s)?ink:'#a8635a';g.lineWidth=1.2;g.stroke()}};
    if(!show){const kx=392,ky=wide?160:0,put=[[-1,0],[0,-1],[1,0],[0,1]];
      if(wide)put.forEach(([a,b],s)=>{const X=kx+a*62-34,Y=ky+b*56,next=this.calm&&this.seq[n]===s;threads(X,Y,s);word(g,['←','↑','→','↓'][s],X+32,Y+24,{size:21,c:next?C.white:C.dim});if(next)line(g,[[X-6,Y-14],[X+70,Y-14]],3,C.white)});
      else put.forEach(([a,b],s)=>{const X=-272+s*146,Y=F-46,next=this.calm&&this.seq[n]===s;threads(X+18,Y+28,s);word(g,['←','↑','→','↓'][s],X,Y+28,{size:21,c:next?C.white:C.dim})})}
    // She stands by and looks on; now and then her hand goes with it.
    if(wide)figure(g,398,F,286,blend('stand','talk',.35+.4*this.beat),{dir:-1,dress:'peplos',head:'woman',wears:'band',hem:true,handN:'open'});
  }
}
