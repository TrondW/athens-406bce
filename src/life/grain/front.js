// How far up the road the news has come. All lengths are metres along the road
// from the harbour gate. It never waits for the player for long, and it never
// leaves him behind for good: he may outrun it, and he may stand still and let
// it go over him, and either way it reaches the city.
export function line(points){const p=points.map(a=>a.slice()),s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return {p,s,total:s.at(-1)}}
/** out: x, z, and the direction in which the road goes there. */
export function at(l,u,out=[]){let i=1;while(i<l.s.length-1&&l.s[i]<u)i++;const a=l.p[i-1],b=l.p[i],d=l.s[i]-l.s[i-1]||1,k=Math.max(0,Math.min(1,(u-l.s[i-1])/d));out[0]=a[0]+(b[0]-a[0])*k;out[1]=a[1]+(b[1]-a[1])*k;out[2]=(b[0]-a[0])/d;out[3]=(b[1]-a[1])/d;return out}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),up=['old','well','gate'];
export class Front{
  constructor(total){this.total=total;this.at=-1;this.t=0;this.id='';this.heard=0}
  phase(id,me){
    if(id===this.id)return;this.id=id;this.t=0;
    // Taken up again in the middle of the night, it is where it must be by now.
    if(this.at<0)this.at={road:0,still:Math.max(0,me-1500),what:me-900,ran:me-500}[id]??me-160;
    if(id==='still')this.at=Math.max(this.at,me-1500);if(id==='old'||id==='child')this.at=Math.max(this.at,me-420);if(id==='boy')this.at=this.total;if(id==='myrto'||id.startsWith('dawn'))this.at=Math.max(this.at,this.total);
    this.at=Math.max(0,this.at);
  }
  /** Metres between it and him; below nothing it has gone over him. */
  gap(me){return me-this.at}
  update(dt,me){
    // Until it is known where he is in the night, it is nowhere.
    if(!this.id)return;
    this.t+=dt;const g=this.gap(me),id=this.id;let v=0;
    if(id==='still')v=48;else if(id==='what')v=g>330?14:.6;else if(id==='ran')v=g>210?8:.5;
    // Ahead of it: it comes on like a man walking fast, faster if he has got far away.
    else if(up.includes(id))v=g>260?6:g>40?2.3:3;else if(id!=='road'&&id!=='')v=7;
    this.at=clamp(this.at+v*dt,0,this.total);
    const want=id==='road'||id===''?0:this.now(me);this.heard+=(want-this.heard)*(1-Math.exp(-.7*dt));
  }
  now(me){const g=this.gap(me);return g>0?.95*Math.exp(-g/420):Math.max(.5,.95+g/900)}
  level(){return this.heard}
  near(me){const g=this.gap(me);return g>0?Math.exp(-g/260):.85}
  /** On which side of his head it is: down the road while it comes, all round once it is there. */
  side(me,yaw,road){const g=this.gap(me);if(g<30)return 0;at(road,me,tmp);return (tmp[3]*Math.sin(yaw)-tmp[2]*Math.cos(yaw))*Math.min(1,g/120)}
}
const tmp=[0,0,0,0];

// The lens goes round to what is behind him, slowly, stays, and comes back. It
// is only lent: the first touch of the player's own hand ends it.
const ease=x=>{x=clamp(x,0,1);return x*x*x*(x*(6*x-15)+10)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class Turn{
  /** yaw: where he looks now; by: how far it goes round. Seconds there, staying, back. */
  constructor(yaw,goal,{there=5.5,stay=4.5,back=4.5}={}){this.by=wrap(goal-yaw);this.there=there;this.stay=stay;this.back=back;this.t=0;this.gone=0;this.held=yaw;this.over=false}
  /** The view as it is now; gives the view as it is to be. */
  step(dt,yaw){
    if(this.over||Math.abs(wrap(yaw-this.held))>.004){this.over=true;return yaw}
    this.t+=dt;const k=ease(this.t/this.there)-ease((this.t-this.there-this.stay)/this.back),to=this.by*k;
    this.held=yaw+to-this.gone;this.gone=to;this.over=this.t>=this.there+this.stay+this.back;return this.held;
  }
}
