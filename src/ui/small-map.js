import {small,under} from './errand-map.js';
// An optional round map beside the picture, turned so that ahead is up. It
// is drawn from a sheet of the big map that is renewed now and then.
import {night,olive,silver,white,leaf,veil} from './look.js';
import {shown} from './papyrus.js';
const px=1.6,half=300,view=96;
export class SmallMap{
  constructor(atlas,parent){
    this.atlas=atlas;this.el=document.createElement('canvas');this.el.className='small-map';this.el.setAttribute('aria-hidden','true');this.el.hidden=true;
    this.words=Object.assign(document.createElement('p'),{className:'small-far',hidden:true});this.words.setAttribute('aria-hidden','true');parent.append(this.el,this.words);this.tile=document.createElement('canvas');this.tile.width=this.tile.height=half*2*px;this.at=null;this.t=0;
  }
  update(pos,dir,on){
    if(this.el.hidden===on){this.el.hidden=!on;this.far=null;this.words.hidden=true}if(!on)return;
    const now=performance.now();if(now-this.t<48)return;this.t=now;const T=shown();if(this.look!==T.key){this.look=T.key;this.at=null}
    if(!this.at||Math.max(Math.abs(pos.x-this.at[0]),Math.abs(pos.z-this.at[1]))>half-view-20){
      this.at=[pos.x,pos.z];const g=this.tile.getContext('2d'),n=half*2*px,[x0,z0]=this.at;
      g.setTransform(1,0,0,1,0,0);this.atlas._land(g,{s:px,X:x=>(x-x0)*px+n/2,Y:z=>(z-z0)*px+n/2,W:n,H:n,plain:true});
      this.cost=performance.now()-now;
    }
    const r=Math.min(2,devicePixelRatio||1),d=this.el.clientWidth||168,c=this.el;if(c.width!==Math.round(d*r))c.width=c.height=Math.round(d*r);
    const g=c.getContext('2d'),R=d/2,k=R/view,a=Math.atan2(dir.x,-dir.z);
    g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,d,d);g.save();g.beginPath();g.arc(R,R,R-2,0,7);g.clip();
    g.translate(R,R);g.rotate(-a);g.scale(k/px,k/px);g.drawImage(this.tile,-half*px-(pos.x-this.at[0])*px,-half*px-(pos.z-this.at[1])*px);g.restore();
    // The rim of a coin: olive, with a bright line inside it.
    for(const [q,l,tone] of [[R-3.5,7,olive],[R-7.4,1.2,veil(white,.85)]]){g.beginPath();g.arc(R,R,q,0,7);g.lineWidth=l;g.strokeStyle=tone;g.stroke()}
    const disc=(u,v,q,tone)=>{g.beginPath();g.arc(u,v,q,0,7);g.fillStyle=tone;g.fill()};
    const all=this.atlas._errands?.()??[],m=all.find(e=>e.now),at=e=>{const dx=(e.at[0]-pos.x)*k,dz=(e.at[1]-pos.z)*k;return [dx*Math.cos(a)+dz*Math.sin(a),-dx*Math.sin(a)+dz*Math.cos(a)]};
    for(const e of all)if(e!==m){const [u,v]=at(e),q=Math.min(1,(R-12)/(Math.hypot(u,v)||1)),x=R+u*q,y=R+v*q;disc(x,y,7.4,T.silver);disc(x,y,5.6,night);disc(x,y,3.9,white)}
    if(m)small(g,m,at(m),R,k);
    // He himself lies on top.
    g.beginPath();g.moveTo(R,R-13);g.lineTo(R+7.6,R+8);g.lineTo(R,R+4);g.lineTo(R-7.6,R+8);g.closePath();g.lineJoin='round';g.lineWidth=4.5;g.strokeStyle=T.silver;g.stroke();g.fillStyle=night;g.fill();
    const far=under(m,pos);if(this.far!==far){this.far=far;this.words.textContent=far;this.words.hidden=!far}
    const u=R-Math.sin(a)*(R-13),v=R-Math.cos(a)*(R-13);disc(u,v,12.4,olive);g.fillStyle=silver;g.font='600 16px '+T.name;g.textAlign='center';g.textBaseline='alphabetic';g.fillText('N',u,v+5.7);
  }
}
