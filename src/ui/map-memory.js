// What the visitor's map remembers: the ground that has been walked, and
// notes written on it. Kept in this browser only. Ground not yet seen has no ink.
export const key='athens.map.1',cell=60,reach=95;
const limits={trod:6000,notes:40,letters:60,heard:400,routes:3,points:60};
/** The five signs he draws himself. */
export const signs=[['bread','Bread'],['water','Water'],['shade','Shade, and a place to sit'],['friend','A friend'],['care','Take care here']];
const num=n=>Number.isFinite(n)&&Math.abs(n)<2e4;
export function clean(raw){
  const out={trod:new Set(),notes:[],heard:new Set(),routes:[]};
  if(!raw||typeof raw!=='object')return out;
  if(Array.isArray(raw.trod))for(const c of raw.trod.slice(0,limits.trod))if(typeof c==='string'&&/^-?\d{1,4},-?\d{1,4}$/.test(c))out.trod.add(c);
  if(Array.isArray(raw.notes))for(const n of raw.notes)if(out.notes.length<limits.notes&&n&&Number.isFinite(n.x)&&Number.isFinite(n.z)&&Math.abs(n.x)<2e4&&Math.abs(n.z)<2e4&&typeof n.text==='string'&&n.text.trim())
    out.notes.push({x:n.x,z:n.z,text:n.text.trim().slice(0,limits.letters),...(Number.isInteger(n.sign)&&signs[n.sign]?{sign:n.sign}:{})});
  if(Array.isArray(raw.heard))for(const id of raw.heard.slice(0,limits.heard))if(typeof id==='string'&&id.length<60)out.heard.add(id);
  // Ways that somebody described: where to, past what, and the line of it.
  if(Array.isArray(raw.routes))for(const r of raw.routes.slice(-limits.routes))if(r&&typeof r.name==='string'&&Array.isArray(r.past)&&Array.isArray(r.pts)&&r.pts.length>1&&r.pts.length<=limits.points&&r.pts.every(p=>Array.isArray(p)&&num(p[0])&&num(p[1])))
    out.routes.push({name:r.name.slice(0,90),past:r.past.filter(t=>typeof t==='string'&&t.length<60).slice(0,6),pts:r.pts.map(p=>[p[0],p[1]])});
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
  save(){try{this.store.setItem(key,JSON.stringify({v:1,trod:[...this.trod],notes:this.notes,heard:[...this.heard],routes:this.routes}))}catch{}}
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
  /** A quick answer to: can anything of the ground about (x,z) be on his sheet? found: places with at and r. */
  ground(found=[]){
    const k=this.trod.size+'/'+found.length;if(this.grown?.k===k)return this.grown.near;
    // The ground he has walked only grows: what was counted is not counted again.
    const old=this.grown?.of===found.length?this.grown:null,all=old?.all??new Set(),grow=(i,j,n)=>{for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)all.add((i+a)*4096+j+b)};
    let n=0;for(const t of this.trod){if(++n<=(old?.n??0))continue;const i=t.indexOf(',');grow(+t.slice(0,i),+t.slice(i+1),3)}
    if(!old)for(const p of found)grow(Math.round(p.at[0]/cell),Math.round(p.at[1]/cell),Math.ceil(((p.r||40)+90)/cell)+1);
    const near=(x,z)=>all.has(Math.round(x/cell)*4096+Math.round(z/cell));this.grown={k,near,all,n,of:found.length};return near;
  }
  /** A place he has been told about. */
  hear(id){if(this.heard.has(id)||this.heard.size>=limits.heard)return false;this.heard.add(id);this.save();return true}
  /** A way that was described to him. The same goal twice is one way. */
  told(name,past,pts){
    if(!pts||pts.length<2)return;const step=Math.max(1,Math.ceil(pts.length/(limits.points-1))),thin=pts.filter((_,i)=>i%step===0);if(thin.at(-1)!==pts.at(-1))thin.push(pts.at(-1));
    this.routes=[...this.routes.filter(r=>r.name!==name),{name,past,pts:thin.slice(0,limits.points).map(p=>[Math.round(p[0]),Math.round(p[1])])}].slice(-limits.routes);this.save();
  }
  forget(over){const left=this.routes.filter(r=>!over(r));if(left.length!==this.routes.length){this.routes=left;this.save()}}
  write(x,z,text,sign){
    text=text.trim().slice(0,limits.letters);if(!text||this.notes.length>=limits.notes)return null;
    const n={x:Math.round(x*10)/10,z:Math.round(z*10)/10,text,...(signs[sign]?{sign}:{})};this.notes.push(n);this.save();return n;
  }
  strike(n){const i=this.notes.indexOf(n);if(i>=0){this.notes.splice(i,1);this.save()}}

  /** Leaves of a picture only what lies on ground he has walked, or at places he has found. */
  mask(k,o){for(const _ of this.masking(k,o));}
  *masking(k,{X,Y,s,W,H,r,found=[]}){
    const c=this.sheet??=document.createElement('canvas');if(c.width!==Math.round(W*r)||c.height!==Math.round(H*r)){c.width=Math.round(W*r);c.height=Math.round(H*r)}
    const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,W,H);
    if(!this.hole){const o=this.hole=document.createElement('canvas');o.width=o.height=64;const q=o.getContext('2d'),f=q.createRadialGradient(32,32,15,32,32,32);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');q.fillStyle=f;q.fillRect(0,0,64,64)}
    const hole=(x,z,m)=>{const u=X(x),v=Y(z),d=Math.max(5,m*s);if(u>-d&&v>-d&&u<W+d&&v<H+d)g.drawImage(this.hole,u-d,v-d,d*2,d*2)};
    let n=0;for(const t of this.trod){if(++n%300===0)yield;const i=t.indexOf(',');hole(+t.slice(0,i)*cell,+t.slice(i+1)*cell,reach*1.3)}
    for(const p of found)hole(p.at[0],p.at[1],(p.r||40)+90);
    k.save();k.globalCompositeOperation='destination-in';k.drawImage(c,0,0,W,H);k.restore();
  }
}
