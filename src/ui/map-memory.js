// What the visitor's map remembers: the ground that has been walked, and
// notes written on it. Kept in this browser only. Ground not yet seen is
// hatched, as an engraver would leave it.
export const key='athens.map.1',cell=60,reach=95;
const limits={trod:6000,notes:40,letters:60};
export function clean(raw){
  const out={trod:new Set(),notes:[]};
  if(!raw||typeof raw!=='object')return out;
  if(Array.isArray(raw.trod))for(const c of raw.trod.slice(0,limits.trod))if(typeof c==='string'&&/^-?\d{1,4},-?\d{1,4}$/.test(c))out.trod.add(c);
  if(Array.isArray(raw.notes))for(const n of raw.notes)if(out.notes.length<limits.notes&&n&&Number.isFinite(n.x)&&Number.isFinite(n.z)&&Math.abs(n.x)<2e4&&Math.abs(n.z)<2e4&&typeof n.text==='string'&&n.text.trim())
    out.notes.push({x:n.x,z:n.z,text:n.text.trim().slice(0,limits.letters)});
  return out;
}
// How long a way takes on foot, in minutes: streets are a third longer than
// the straight line, and he walks four and a half kilometres in an hour.
export const minutes=(a,b)=>Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])*1.33/75);
export const inWords=m=>m<4?'A few minutes on foot.':m<56?'About '+Math.max(5,Math.round(m/5)*5)+' minutes on foot.':m<80?'About an hour on foot.':m<105?'An hour and a half on foot.':'About '+(m<150?'two':m<210?'three':'four')+' hours on foot.';

export class MapMemory{
  constructor(store){
    try{this.store=store??globalThis.localStorage}catch{}
    let raw=null;try{raw=JSON.parse(this.store.getItem(key))}catch{}
    Object.assign(this,clean(raw));this.last='';
  }
  save(){try{this.store.setItem(key,JSON.stringify({v:1,trod:[...this.trod],notes:this.notes}))}catch{}}
  step(x,z){
    const c=Math.round(x/cell)+','+Math.round(z/cell);if(c===this.last)return false;
    this.last=c;if(this.trod.has(c)||this.trod.size>=limits.trod)return false;
    this.trod.add(c);this.save();return true;
  }
  knows(x,z,r=reach){
    const n=Math.ceil(r/cell),i=Math.round(x/cell),j=Math.round(z/cell);
    for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)if(this.trod.has((i+a)+','+(j+b))&&Math.hypot((i+a)*cell-x,(j+b)*cell-z)<=r)return true;
    return false;
  }
  write(x,z,text){
    text=text.trim().slice(0,limits.letters);if(!text||this.notes.length>=limits.notes)return null;
    const n={x:Math.round(x*10)/10,z:Math.round(z*10)/10,text};this.notes.push(n);this.save();return n;
  }
  strike(n){const i=this.notes.indexOf(n);if(i>=0){this.notes.splice(i,1);this.save()}}

  // Hatching over everything not yet seen, with soft holes where he has been.
  hatch(g,{X,Y,s,W,H,r,sea},found=[]){
    const c=this.sheet??=document.createElement('canvas');if(c.width!==Math.round(W*r)||c.height!==Math.round(H*r)){c.width=Math.round(W*r);c.height=Math.round(H*r)}
    const k=c.getContext('2d');k.setTransform(r,0,0,r,0,0);k.globalCompositeOperation='source-over';k.clearRect(0,0,W,H);
    k.fillStyle='rgba(233,224,198,.42)';k.fillRect(0,0,W,H);
    // The lines belong to the ground: they move with the map.
    const step=7,dx=((X(0)+Y(0))%step+step)%step;k.strokeStyle='rgba(92,74,52,.50)';k.lineWidth=.9;k.beginPath();
    for(let u=dx-step;u<W+H;u+=step){k.moveTo(u,0);k.lineTo(u-H,H)}k.stroke();
    k.globalCompositeOperation='destination-out';
    if(sea)k.drawImage(sea.c,X(sea.box[0]),Y(sea.box[1]),(sea.box[2]-sea.box[0])*s,(sea.box[3]-sea.box[1])*s);
    if(!this.hole){const o=this.hole=document.createElement('canvas');o.width=o.height=64;const q=o.getContext('2d'),f=q.createRadialGradient(32,32,17,32,32,32);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');q.fillStyle=f;q.fillRect(0,0,64,64)}
    const hole=(x,z,m)=>{const u=X(x),v=Y(z),d=Math.max(5,m*s);if(u>-d&&v>-d&&u<W+d&&v<H+d)k.drawImage(this.hole,u-d,v-d,d*2,d*2)};
    for(const t of this.trod){const i=t.indexOf(',');hole(+t.slice(0,i)*cell,+t.slice(i+1)*cell,reach*1.25)}
    for(const p of found)hole(p.at[0],p.at[1],(p.r||40)+80);
    g.drawImage(c,0,0,W,H);
  }
}
