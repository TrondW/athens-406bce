// The sign over whoever he has to see now, and over what he has to put his hand to.
//
// Whoever: the owl, struck in silver. What: a silver olive leaf, hanging, its point on the thing. Both are drawn
// once on a small canvas and only pushed about by the compositor: no shader, no texture in the city, nothing to
// lay out. The same two pictures stand on the map (errand-map.js), so that one knows the other again.
//
// Where they stand comes from src/game/story-marks.js, four times a second, and the living head in every frame.
// Far off the sign keeps its size, near by it makes itself small and faint, and stays above the hair. Behind a
// wall, a hill or other people only a faint hint of it is left. During a talk it is gone.
import {h} from './h.js';
import {olive,oliveMid,night,leaf,white,metal,veil} from './look.js';
import {heightAt} from '../world/athens_heightfield.js';
import {screen} from '../life/hud/priority.js';
export const FAR=60,NEAR=7;
const LOW=/sit|squat|crouch|kneel|ground|sleep|lie/,POOL=4,PX=128,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

let owl=null;const waiting=[];
function coin(draw){
  if(!owl){owl=new Image();owl.onload=()=>{for(const f of waiting.splice(0))f()};owl.src=new URL('./type/owl.webp',import.meta.url).href}
  if(owl.complete&&owl.naturalWidth)draw();else waiting.push(draw);
}
const pictures={};
/** The sign as a picture of 128 by 128, its point at the middle of the lower edge. person: the owl; else the leaf. */
export function picture(person){
  const id=person?'owl':'leaf';if(pictures[id])return pictures[id];
  const c=pictures[id]=document.createElement('canvas');c.width=c.height=PX;const g=c.getContext('2d');g.lineJoin='round';
  if(person){
    const face=()=>{
      g.clearRect(0,0,PX,PX);
      g.beginPath();g.moveTo(64,126);g.lineTo(45,98);g.arc(64,56,53,Math.PI*.62,Math.PI*.38);g.lineTo(83,98);g.closePath();g.fillStyle=olive;g.fill();
      g.beginPath();g.moveTo(64,119);g.lineTo(54,103);g.lineTo(74,103);g.closePath();g.fillStyle='#e4e9e7';g.fill();
      g.beginPath();g.arc(64,56,48.5,0,7);g.fillStyle='#fff';g.fill();g.beginPath();g.arc(64,56,45.5,0,7);g.fillStyle=metal(g,18,10,92,92);g.fill();
      if(owl.naturalWidth){g.imageSmoothingQuality='high';g.filter='contrast(1.3) brightness(1.18)';g.drawImage(owl,18,10,92,92);g.filter='none'}
    };coin(face);if(!owl.naturalWidth)face();
  }else{
    // A leaf that hangs from its twig, and a small one beside it.
    const blade=(x,y,a,l,w)=>{
      g.save();g.translate(x,y);g.rotate(a);const path=()=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w,l*.26,w*.95,l*.66,0,l);g.bezierCurveTo(-w*.95,l*.66,-w,l*.26,0,0);g.closePath()};
      path();g.lineWidth=11;g.strokeStyle=olive;g.stroke();path();g.fillStyle=metal(g,-w,0,w*2,l);g.fill();
      g.beginPath();g.moveTo(0,l*.08);g.lineTo(0,l*.9);g.lineWidth=2.6;g.strokeStyle=oliveMid;g.stroke();g.restore()};
    blade(66,30,-.95,52,17);blade(60,26,.95,44,15);blade(64,20,0,100,27);
    g.beginPath();g.moveTo(64,28);g.quadraticCurveTo(62,14,70,5);g.lineWidth=9;g.strokeStyle=olive;g.lineCap='round';g.stroke();g.lineWidth=3.4;g.strokeStyle='#d6dcda';g.stroke();
  }
  return c;
}

/** Does somebody stand in the line from the eye to the sign? */
export function crowded(folk,skip,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;if(l<1)return false;
  for(const p of folk){
    if(p===skip||p.shown===false)continue;const x=p.x-a.x,z=p.z-a.z,t=(x*dx+z*dz)/l;if(t<.04||t>.97)continue;
    const off=Math.abs(x*dz-z*dx)/Math.sqrt(l);if(off>.27)continue;
    // A head is narrower than shoulders, and whoever sits or crouches by a fire is seen over.
    const tall=(p.look?.tall??1)*(LOW.test(p.act??'')?1.2:1.74),y=a.y+(b.y-a.y)*t-(p.y??0);if(y>.1&&y<tall&&(y<tall-.32||off<.14))return true;
  }
  return false;
}
/** How large and how clear at so many metres: {px, seen 0–1}. High: pixels that one metre has at one metre. */
export function shows(d,high,person,far=FAR){
  const near=clamp((d-1.6)/(NEAR-1.6),0,1),px=clamp(.5*high/Math.max(d,1),32,50)*(person?1:.8)*(.62+.38*near);
  return {px,seen:d>=far?0:Math.min(1,(far-d)/4)*(.42+.58*near)};
}

export class Signs{
  constructor(xp){
    this.xp=xp;this.t=0;this.look=0;this.list=[];
    this.el=h('div.signs',{'aria-hidden':'true',hidden:true});
    this.all=Array.from({length:POOL},()=>{
      const c=h('canvas',{width:String(PX),height:String(PX)}),el=h('div.sign',{hidden:true},h('span',null,h('i'),c));this.el.append(el);
      return {el,c,pen:c.getContext('2d'),kind:null,on:false,hid:false,ask:0,x:0,y:0,z:0,who:null,far:FAR,opacity:-1,lift:0};
    });
    xp.root.prepend(this.el);picture(true);
  }
  hide(){if(!this.el.hidden)this.el.hidden=true}
  // Which people and things: asked four times a second.
  _choose(G){
    const m=G.mark,w=this.xp.walker.worldPos,all=this.all;let n=0;
    const put=(who,x,z,far)=>{
      if(n>=POOL)return;const s=all[n++],kind=who?'owl':'leaf';
      if(s.kind!==kind){s.kind=kind;s.el.classList.toggle('thing',!who);s.of=null}
      const p=picture(!!who);if(s.of!==p||s.kind==='owl'&&!s.done){s.pen.clearRect(0,0,PX,PX);s.pen.drawImage(p,0,0);s.of=p;s.done=!!owl?.naturalWidth}
      if(s.who!==who||s.px!==x||s.pz!==z){s.ask=0;s.px=x;s.pz=z}
      s.who=who;s.far=far;if(!who){s.x=x;s.z=z;s.y=this.xp.walker._groundYAt(x,z)+1.55}
    };
    if(m&&G.xp.settings.signs!==false){
      // What he has to find for himself shows its sign only when he is as good as there.
      const far=m.area?m.who?24:11:FAR;
      if(m.who)put(m.who,0,0,far);
      else if(m.things)for(const a of m.things){if(Math.hypot(a[0]-w.x,a[1]-w.z)<far+4)put(null,a[0],a[1],far)}
      else if(m.go&&!m.area&&Math.hypot(m.at[0]-w.x,m.at[1]-w.z)>m.go+1.5)put(null,m.at[0],m.at[1],far);
    }
    for(let i=0;i<POOL;i++)if(all[i].on!==i<n){all[i].on=i<n;if(i>=n){all[i].el.hidden=true;all[i].who=null}}
    this.n=n;
  }
  update(dt){
    const xp=this.xp,G=xp.game,gone=!G?.on||screen.whole||!!xp.mode||G.holds.size>0||xp.herms?.trip;
    if(gone){this.hide();this.look=0;return}
    if((this.look-=dt)<=0){this.look=.25;this._choose(G)}
    if(!this.n)return this.hide();
    if(this.el.hidden)this.el.hidden=false;
    const c=xp.engine.camera,o=xp.engine.floatingOrigin,v=this.v??=c.position.clone(),eye=this.eye??={x:0,y:0,z:0},at=this.at??={x:0,y:0,z:0},w=xp.walker.worldPos,W=innerWidth,H=innerHeight,text=xp.settings.text??1;
    c.updateMatrixWorld();const high=H/2/Math.tan(c.fov*Math.PI/360);
    if(o.localToWorldXZ){const e=o.localToWorldXZ(c.position.x,c.position.z);eye.x=e[0];eye.z=e[1];eye.y=c.position.y}
    for(let i=0;i<this.n;i++){
      const s=this.all[i];
      if(s.who){if(!G.cast.has(s.who)||G._between(s.who)){this._off(s);continue}const p=G.cast.head(s.who);s.x=p.x;s.z=p.z;s.y=p.y+.2}
      const d=Math.hypot(s.x-w.x,s.z-w.z),k=shows(d,high,!!s.who,s.far);if(k.seen<=0){this._off(s);continue}
      const [x,z]=o.worldToLocalXZ(s.x,s.z);v.set(x,s.y,z).project(c);
      if(v.z>=1||Math.abs(v.x)>1.05||v.y<-1.05||v.y>1.02){this._off(s);continue}
      if((s.ask-=dt)<=0){
        // Somebody passes the sign: it does not flicker, the change is drawn out by the style sheet.
        s.ask=.2;at.x=s.x;at.y=s.y+.12;at.z=s.z;const hid=this._hidden(eye,at,s.who&&G.cast.people?.get(s.who)?.p,G);if(hid!==s.hid){s.hid=hid;s.el.classList.toggle('hid',hid)}
      }
      // While he looks about him, names stand over the heads: the sign stands on the name.
      const up=xp.about?.on&&s.who?24+16*text:0;s.lift+=(up-s.lift)*Math.min(1,dt*12);
      const px=k.px*(1+(text-1)*.4),op=Math.round(k.seen*50)/50;
      if(op!==s.opacity){s.opacity=op;s.el.style.opacity=op}
      s.el.style.transform='translate3d('+((v.x+1)*W/2).toFixed(1)+'px,'+((1-v.y)*H/2-3-s.lift).toFixed(1)+'px,0) scale('+(px/64).toFixed(3)+')';
      if(s.el.hidden)s.el.hidden=false;
    }
  }
  _off(s){if(!s.el.hidden)s.el.hidden=true}
  _hidden(a,b,self,G){
    const ray=this.xp.collision?.raycastCameraArm;
    if(ray&&ray.call(this.xp.collision,a.x,a.y,a.z,b.x,b.y,b.z,.04)<.985)return true;
    for(let i=1;i<8;i++){const t=i/8;if(heightAt(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)>a.y+(b.y-a.y)*t+.15)return true}
    const w=this.xp.walker,he=this.he??={x:0,y:0,z:0};he.x=w.worldPos.x;he.z=w.worldPos.z;he.y=w._feetY??w.worldPos.y-1.6;
    return crowded(G.cast.life?.people??[],self,a,b)||w.thirdPerson&&crowded(this.me??=[he],null,a,b);
  }
}
