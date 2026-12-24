// An optional round map beside the picture, turned so that ahead is up. It
// is drawn from a sheet of the big map that is renewed now and then.
const px=1.6,half=300,view=96;
export class SmallMap{
  constructor(atlas,parent){
    this.atlas=atlas;this.el=document.createElement('canvas');this.el.className='small-map';this.el.setAttribute('aria-hidden','true');this.el.hidden=true;
    parent.append(this.el);this.tile=document.createElement('canvas');this.tile.width=this.tile.height=half*2*px;this.at=null;this.t=0;
  }
  update(pos,dir,shown){
    if(this.el.hidden===shown)this.el.hidden=!shown;if(!shown)return;
    const now=performance.now();if(now-this.t<48)return;this.t=now;
    if(!this.at||Math.max(Math.abs(pos.x-this.at[0]),Math.abs(pos.z-this.at[1]))>half-view-20){
      this.at=[pos.x,pos.z];const g=this.tile.getContext('2d'),n=half*2*px,[x0,z0]=this.at;
      g.setTransform(1,0,0,1,0,0);this.atlas._land(g,{s:px,X:x=>(x-x0)*px+n/2,Y:z=>(z-z0)*px+n/2,W:n,H:n,plain:true});
      this.cost=performance.now()-now;
    }
    const r=Math.min(2,devicePixelRatio||1),d=this.el.clientWidth||168,c=this.el;if(c.width!==Math.round(d*r))c.width=c.height=Math.round(d*r);
    const g=c.getContext('2d'),R=d/2,k=R/view,a=Math.atan2(dir.x,-dir.z);
    g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,d,d);g.save();g.beginPath();g.arc(R,R,R-2,0,7);g.clip();
    g.translate(R,R);g.rotate(-a);g.scale(k/px,k/px);g.drawImage(this.tile,-half*px-(pos.x-this.at[0])*px,-half*px-(pos.z-this.at[1])*px);g.restore();
    const spot=(x,z,colour,size)=>{const dx=(x-pos.x)*k,dz=(z-pos.z)*k,u=dx*Math.cos(a)+dz*Math.sin(a),v=-dx*Math.sin(a)+dz*Math.cos(a),l=Math.hypot(u,v),q=Math.min(1,(R-11)/(l||1));
      g.beginPath();g.arc(R+u*q,R+v*q,size,0,7);g.fillStyle=colour;g.fill();g.lineWidth=2;g.strokeStyle='#fdf6e6';g.stroke()};
    for(const e of this.atlas._errands?.()??[])spot(...e.at,e.now?'#b4492f':'#c9b58c',e.now?6:4.5);
    g.beginPath();g.arc(R,R,R-2,0,7);g.lineWidth=3;g.strokeStyle='#2a2119';g.stroke();
    g.beginPath();g.moveTo(R,R-9);g.lineTo(R+6,R+7);g.lineTo(R,R+3);g.lineTo(R-6,R+7);g.closePath();g.fillStyle='#b4492f';g.fill();g.lineWidth=1.6;g.strokeStyle='#fff8e6';g.stroke();
    const u=R-Math.sin(a)*(R-13),v=R-Math.cos(a)*(R-13);g.beginPath();g.arc(u,v,9,0,7);g.fillStyle='#2a2119';g.fill();g.fillStyle='#fdf6e6';g.font='600 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('N',u,v+.5);
  }
}
