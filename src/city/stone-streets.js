// Stone on the ways that carry carts. The surface is fitted cobble between
// two straight kerbs, with an open gutter of cut poros along the lower side,
// after the street excavated beside the Painted Stoa (Shear 1984, in use
// from the mid fifth century). Side lanes keep packed gravel inside the same
// kerbs. No street paved in large slabs is known by 406 (see decision D19).
// Every edge is a cut stone, so no cobble ever ends in the open.
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {BufferAttribute,BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {area,cityPlan,contains,grain} from './city-plan.js';
import {heightAt} from '../world/athens_heightfield.js';
import {placeAt} from './place-index.js';
import {queryNearestRoad} from './athens_master_plan.js';
import {spanned} from './street-footbridges.js';

const KERB=.26,GUTTER=.34,LIFT=.105,COBBLE=.36,STONE=[.41,.352,.272];
// A street of the plan ends a little short of the old roads. Its stones go on to their
// kerb, unless something stands in the gap. Returns how far to go on, or less than 0.
const GAP=5;
function toRoad([x,z],[u,v],half){
  const near=t=>Math.min(...[-half,0,half].map(q=>queryNearestRoad(x+u*t-v*q,z+v*t+u*q).clearance));
  // One that was drawn to the middle of the road stops at its edge instead.
  if(queryNearestRoad(x,z).clearance<-.5)for(let t=.2;t<8;t+=.2)if(queryNearestRoad(x-u*t,z-v*t).clearance>.1)return -t;
  if(near(0)<=.12||near(GAP)>GAP)return 0;
  for(let t=.2;t<=GAP;t+=.2){
    if(cityPlan().lots.some(l=>Math.hypot(l.x-x-u*t,l.z-z-v*t)<Math.min(l.w,l.d)+half))return 0;
    if(near(t)<=.12)return t;
  }
  return 0;
}
// Trim each street where it enters the one it joins.
export function runs(streets=cityPlan().streets){
  return streets.flatMap(s=>{
    const [a,b]=s.pts,l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];
    const trim=p=>{
      let t=0;
      for(const o of streets)if(o!==s){
        const [c,d]=o.pts,m=Math.hypot(d[0]-c[0],d[1]-c[1]),v=[(d[0]-c[0])/m,(d[1]-c[1])/m];
        const along=(p[0]-c[0])*v[0]+(p[1]-c[1])*v[1],off=Math.abs((p[0]-c[0])*-v[1]+(p[1]-c[1])*v[0]);
        if(off<.6&&along>1&&along<m-1){
          const sine=Math.max(.5,Math.abs(u[0]*v[1]-u[1]*v[0]));
          t=Math.max(t,(o.width/2+s.width/2*Math.sqrt(1-sine*sine))/sine);
        }
      }
      return t;
    };
    const ends=[[a,-1],[b,1]].map(([p,e])=>trim(p)||-toRoad(p,[u[0]*e,u[1]*e],s.width/2));
    const [start,end]=ends,ragged=[[a,0],[b,1]].map(([q,k])=>!trim(q)&&(ends[k]>0||queryNearestRoad(...q).clearance>GAP)),p=[a[0]+u[0]*start,a[1]+u[1]*start];
    const run={...s,origin:p,u,free:[start<=0,end<=0],ragged,length:l-start-end,paved:s.width>=3.4,carts:s.width>=4.3};
    // The stones stop at the ramps of a bridge and go on behind it.
    const gaps=spanned(s.id);if(!gaps.length)return run;
    const out=[];let from=0;
    for(const [g,h] of [...gaps,[l-end,l-end]]){
      if(g-start-from>1)out.push({...run,id:s.id+(from?'~'+out.length:''),origin:[p[0]+u[0]*from,p[1]+u[1]*from],length:g-start-from,free:[!from&&run.free[0],g===l-end&&run.free[1]],ragged:[!from&&run.ragged[0],g===l-end&&run.ragged[1]]});
      from=h-start;
    }
    return out;
  }).filter(r=>r.length>1);
}

// Where another street opens on this side, the kerb leaves a gap for it.
const opens=new WeakMap();
function mouths(run,all,side){
  // Asked for every section of the street, over all streets.
  let known=opens.get(run);
  if(known?.all!==all)opens.set(run,known={all});
  return known[side]??=openings(run,all,side);
}
function openings(run,all,side){
  const out=[],{origin:o,u}=run;
  for(const r of all)if(r!==run)for(const p of [r.origin,[r.origin[0]+r.u[0]*r.length,r.origin[1]+r.u[1]*r.length]]){
    const s=(p[0]-o[0])*u[0]+(p[1]-o[1])*u[1],t=(p[0]-o[0])*-u[1]+(p[1]-o[1])*u[0];
    if(Math.sign(t)===side&&Math.abs(Math.abs(t)-run.width/2)<1.1&&s>-1&&s<run.length+1){
      const sine=Math.max(.5,Math.abs(u[0]*r.u[1]-u[1]*r.u[0]));
      out.push([s-r.width/2/sine,s+r.width/2/sine]);
    }
  }
  return out;
}

const clip=(poly,a,b,c)=>{ // keep a*x+b*y<=c
  const out=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],s=a*p[0]+b*p[1]-c,t=a*q[0]+b*q[1]-c;
    if(s<=0)out.push(p);
    if(s*t<0){const k=s/(s-t);out.push([p[0]+k*(q[0]-p[0]),p[1]+k*(q[1]-p[1])])}
  }
  return out;
};
// Cells of a jittered lattice inside a rectangle: fitted, many-sided slabs.
function cells(x0,x1,y0,y1,size,rng){
  const nx=Math.max(1,Math.round((x1-x0)/size)),ny=Math.max(1,Math.round((y1-y0)/size/.86)),w=(x1-x0)/nx,h=(y1-y0)/ny,seed=[];
  for(let i=-1;i<=nx;i++)for(let j=-1;j<=ny;j++)
    seed.push([x0+(i+.5+(j&1?.25:-.25)+rng.range(-.27,.27))*w,y0+(j+.5+rng.range(-.25,.25))*h]);
  const row=ny+2,out=[];
  for(let i=0;i<seed.length;i++){
    let poly=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];const [x,y]=seed[i],a=Math.floor(i/row),b=i%row;
    for(let p=a-2;p<=a+2&&poly.length;p++)for(let q=b-2;q<=b+2&&poly.length;q++){
      const o=seed[p*row+q];
      if(p<0||q<0||q>=row||!o||p===a&&q===b)continue;
      poly=clip(poly,o[0]-x,o[1]-y,(o[0]**2+o[1]**2-x*x-y*y)/2);
    }
    if(poly.length>2)out.push(poly);
  }
  return out;
}

// The steps of the house doors stand on the street, and the paving is cut to them: no stone lies over a
// step or comes out through it. `keepSteps` gets the boxes of all flights, or a function that returns them.
let steps=null,stepsAt=null;
export function keepSteps(boxes){steps=boxes;stepsAt=null}
export function besideSteps(poly,place){
  if(!steps)return poly;
  stepsAt??=placeAt((typeof steps==='function'?steps():steps).map(b=>({x:b.cx,z:b.cz,yaw:b.rotY,w:b.halfW+.015,d:b.halfD+.015})));
  const seen=new Set();
  for(const q of [...poly,[poly.reduce((s,p)=>s+p[0],0)/poly.length,poly.reduce((s,p)=>s+p[1],0)/poly.length]])for(const b of stepsAt(...place(...q)))seen.add(b);
  for(const b of seen){
    if(poly.length<3)break;
    // Each side of the box as a line in the measure of the stone; the stone keeps the side it mostly lies on.
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw),mid=[0,1].map(k=>poly.reduce((n,p)=>n+p[k],0)/poly.length);
    const sides=[[c,-s,b.w],[-c,s,b.w],[s,c,b.d],[-s,-c,b.d]].map(([X,Z,r])=>{
      const f=(u,v)=>{const [x,z]=place(u,v);return X*(x-b.x)+Z*(z-b.z)-r},o=f(0,0),a=f(1,0)-o,d=f(0,1)-o;return {a,d,o,out:o+a*mid[0]+d*mid[1]};
    }).sort((p,q)=>q.out-p.out)[0];
    if(sides.out<=0)return null;
    poly=clip(poly,-sides.a,-sides.d,sides.o);
  }
  return poly.length>2&&Math.abs(area(poly))>.004?poly:null;
}

// Shared, compact buffers. A cobble costs twelve corners and sixteen faces.
function layer(){
  let position=[],normal=[],color=[],uv=[];const index=[];
  // The chart carries wear by feet and wheels, and height above the joint.
  const vertex=([x,y,z],[a,b,c],k,wear=.35,crown=1)=>{uv.push(wear,crown);position.push(x,y,z);normal.push(a*127,b*127,c*127);color.push(...k.map(v=>Math.min(255,v*255)));return position.length/3-1};
  // One stone: a worn top with its arris rounded down into the bed.
  function slab(poly,place,height,rng,{gap=.012,round=.034,tone=1,flat=false,sink=0,yellow=0,skirt=0,wear=.35}={}){
    if(!skirt&&!(poly=besideSteps(poly,place)))return;
    let cx=0,cy=0;for(const [x,y] of poly){cx+=x/poly.length;cy+=y/poly.length}
    const shrink=d=>poly.map(([x,y])=>{const l=Math.hypot(x-cx,y-cy)||1,k=Math.max(.3,1-d*1.35/l);return [cx+(x-cx)*k,cy+(y-cy)*k]});
    const tilt=()=>flat?0:rng.range(-.03,.03),rise=rng.range(-.008,.008)-sink,tx=tilt(),ty=tilt();
    const v=tone*rng.range(flat?.90:.72,flat?1.08:1.20),warm=rng.range(-.03,.03);
    const k=[STONE[0]*v*(1+warm+.10*yellow),STONE[1]*v,STONE[2]*v*(1-warm-.16*yellow)],dark=k.map(c=>c*.5);
    const at=(p,d)=>{const [x,z]=place(...p);return [x,height(x,z)+LIFT+rise+(p[0]-cx)*tx+(p[1]-cy)*ty-d,z]};
    const T=shrink(gap+round).map(p=>at(p,0)),R=shrink(gap).map(p=>at(p,flat?.03:.052)),n=poly.length,mid=at([cx,cy],0);
    const out=q=>{const x=q[0]-mid[0],z=q[2]-mid[2],l=Math.hypot(x,z)||1;return [x/l*.62,.78,z/l*.62]};
    const lean=q=>{const o=out(q),b=flat?.1:.3;return [o[0]*b,.98,o[2]*b]};
    const t=T.map(q=>vertex(q,lean(q),k,wear,1)),r=R.map(q=>vertex(q,out(q),skirt?k.map(c=>c*.9):dark,wear,skirt?.8:0));
    let turn=0;for(let i=0;i<n;i++){const p=T[i],q=T[(i+1)%n];turn+=p[2]*q[0]-p[0]*q[2]}
    const face=(a,b,c)=>turn>0?index.push(a,b,c):index.push(a,c,b);
    for(let i=1;i<n-1;i++)face(t[0],t[i],t[i+1]);
    for(let i=0;i<n;i++){const j=(i+1)%n;face(t[i],r[i],r[j]);face(t[i],r[j],t[j])}
    if(skirt){
      // An upright is dressed stone like the tread. Only its foot is stained by earth.
      const d=k.map(c=>c*.94),side=q=>{const o=out(q),l=Math.hypot(o[0],o[2])||1;return [o[0]/l,0,o[2]/l]};
      // Each side is one flat hewn face, so a row of blocks reads as one riser.
      for(let i=0;i<n;i++){
        const p=R[i],q=R[(i+1)%n],l=Math.hypot(q[2]-p[2],q[0]-p[0])||1,o=[(q[2]-p[2])/l,0,(p[0]-q[0])/l],e=side(p);
        if(o[0]*e[0]+o[2]*e[2]<0){o[0]*=-1;o[2]*=-1}
        const foot=d.map(c=>c*.72),low=v=>[v[0],v[1]-skirt,v[2]];
        const a=vertex(p,o,d,0,2.97),b=vertex(low(p),o,foot,0,2.97-skirt),u=vertex(low(q),o,foot,1,2.97-skirt),v=vertex(q,o,d,1,2.97); // read as a hewn front (street-surface.js)
        face(a,b,u);face(a,u,v);
      }
    }
  }
  return {slab,vertex,index,done(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(position,3));
    g.setAttribute('normal',new BufferAttribute(new Int8Array(normal),3,true));
    g.setAttribute('color',new BufferAttribute(new Uint8Array(color),3,true));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(index);
    // The function that reads the heights of streets keeps this layer alive.
    position=normal=color=uv=null;index.length=0;
    return g;
  }};
}

const SECTION=24,NEAR=78,FAR=96;
export function sections(all=runs()){
  return all.flatMap(run=>{
    const n=Math.ceil(run.length/SECTION);
    return Array.from({length:n},(_,i)=>{
      const from=run.length*i/n,to=run.length*(i+1)/n,m=(from+to)/2;
      return {run,from,to,id:run.id+'/'+i,x:run.origin[0]+run.u[0]*m,z:run.origin[1]+run.u[1]*m};
    });
  });
}
const placer=({origin:[x,z],u})=>(s,t)=>[x+u[0]*s-u[1]*t,z+u[1]*s+u[0]*t];

// Where the paving of a street meets bare earth it runs out: the stones sink into the soil over three
// metres, more and more of them missing. How deep they lie there, `s` metres along the street.
const RUNOUT=3;
export const sunken=(r,s)=>{
  let d=Infinity;if(r.ragged?.[0])d=s;if(r.ragged?.[1])d=Math.min(d,r.length-s);
  return d<RUNOUT?.1*(1-Math.max(0,d/RUNOUT)**3):0;
};
export function cutStones(part,all,ground){
  const work=part.slices?part.slices():cutting(part,all,ground);
  for(let s;;)if((s=work.next()).done)return s.value;
}
// The same work in short steps, so that it can be spread over frames.
function* cutting({run:r,from,to,id},all,ground){
  const out=layer(),rng=new RNG('street/'+id),place=placer(r),h=r.width/2,lost=new RNG('street/out/'+id),lay=(p,o)=>{
    const deep=sunken(r,p.reduce((s,q)=>s+q[0],0)/p.length);
    // Kerb and gutter break off first, a stone sooner or later.
    if(deep&&lost.range(o?.flat?.03:.045,o?.flat?.075:.12)<deep)return;
    // Feet keep to the middle and wheels to two lines either side of it.
    const t=Math.abs(p.reduce((s,q)=>s+q[1],0)/p.length),track=r.carts?.8*Math.max(0,1-Math.abs(t-.88)/.3):0;
    out.slab(p,place,ground,rng,{wear:Math.min(1,Math.max(track,.95-1.05*(t/h)**2)),...o,sink:(o?.sink??0)+deep});
  };
  const climbs=flights(r,all,ground),low=lower(r,ground);
  const clear=(a,b,all=true)=>{let at=a;const got=[];for(const f of all||!r.carts?climbs:[]){if(f.to<=at||f.from>=b)continue;if(f.from-at>.05)got.push([at,f.from]);at=f.to}if(b-at>.05)got.push([at,b]);return got};
  const open=side=>mouths(r,all,side).map(([a,b])=>[Math.max(from,a),Math.min(to,b)]).filter(([a,b])=>b-a>.05).sort((a,b)=>a[0]-b[0]);
  // Kerbs: long dressed blocks, cut to meet the corner of each opening.
  for(const side of [-1,1]){
    let at=from;
    for(const [a,b] of [...open(side),[to,to]]){
      if(a-at>.15)for(const [c,d] of clear(at,a,r.carts&&side!==low))for(let n=Math.max(1,Math.round((d-c)/1.05)),i=0;i<n;i++){
        const p=c+(d-c)*i/n,q=c+(d-c)*(i+1)/n,t0=side*(h-KERB),t1=side*h;
        lay([[p,t0],[q,t0],[q,t1],[p,t1]],{gap:.005,round:.014,tone:1.12,flat:true});
      }
      at=Math.max(at,b);
    }
  }
  // Steps: long dressed blocks at the nose and up both sides, fitted stones
  // between, each tread level at the height of the street above it.
  const [w0,w1]=stepped(r,low);
  for(const f of climbs)for(const t of f.treads){
    const mid=(t.from+t.to)/2;if(mid<from||mid>=to)continue;
    const flat=()=>t.y,put=(p,o)=>out.slab(p,place,flat,rng,o),deep=Math.min(.34,(t.to-t.from)*.55),n=Math.max(1,Math.round((w1-w0)/.95));
    const a=t.nose-t.up*.03,b=t.nose+t.up*deep,e=t.nose===t.from?t.to:t.from,box=(s0,s1,t0,t1)=>[[Math.min(s0,s1),t0],[Math.max(s0,s1),t0],[Math.max(s0,s1),t1],[Math.min(s0,s1),t1]];
    for(let i=0;i<n;i++)put(box(a,b,w0+(w1-w0)*i/n,w0+(w1-w0)*(i+1)/n),{gap:.004,round:.018,tone:1.13,flat:true,skirt:t.rise+.22});
    if(Math.abs(e-b)<.1)continue;
    for(const [p,q] of [[w0,w0+KERB],[w1-KERB,w1]])put(box(b,e,p,q),{gap:.004,round:.014,tone:1.1,flat:true,skirt:t.rise+.22});
    for(const poly of cells(Math.min(b,e),Math.max(b,e),w0+KERB,w1-KERB,COBBLE,rng))put(poly,{flat:true,round:.022,tone:1.04});
    yield;
  }
  for(const f of climbs)for(const t of f.apron){
    const mid=(t.from+t.to)/2;if(mid<from&&from>0||mid>=to&&to<r.length-.01)continue;
    const n=Math.max(1,Math.round((w1-w0)/.95)),a=t.nose-t.up*.03,b=t.nose+t.up*.37;
    for(let i=0;i<n;i++){
      const p=w0+(w1-w0)*i/n,q=w0+(w1-w0)*(i+1)/n;
      if(Math.min(...[p,q].map(v=>ground(...place(t.nose,v))))+.03>t.y)continue;
      out.slab([[Math.min(a,b),p],[Math.max(a,b),p],[Math.max(a,b),q],[Math.min(a,b),q]],place,()=>t.y,rng,{gap:.004,round:.018,tone:1.13,flat:true,skirt:t.rise+.34});
    }
    yield;
  }
  if(!r.paved)return out.done();
  // The gutter follows whichever side of the street lies lower.
  const g0=low*(h-KERB-GUTTER),g1=low*(h-KERB),lo=low>0?-h+KERB:g0,hi=low>0?g0:h-KERB;
  for(const [first,end] of clear(from,to,false))for(let s=first;s<end-.05;){
    const e=end-s<1.5?end:s+rng.range(.8,1.25),third=(g1-g0)/3;
    for(const [i,sink] of [[0,.004],[1,.05],[2,.004]])
      lay([[s,g0+third*i],[e,g0+third*i],[e,g0+third*(i+1)],[s,g0+third*(i+1)]],{gap:.003,round:.012,tone:1.02,flat:true,sink,yellow:1});
    s=e;
  }
  // Work in short lengths so that the lattice stays local.
  const fill=function*(a,b,lo,hi){
    const n=Math.ceil((b-a)/4),step=(b-a)/n;
    for(let i=0;i<n;i++){for(const poly of cells(a+step*i,a+step*(i+1),lo,hi,COBBLE,rng))lay(poly);yield}
  };
  for(const [a,b] of clear(from,to))yield* fill(a,b,lo,hi);
  // The cart ramp beside a flight.
  if(r.carts)for(const f of climbs){
    const a=Math.max(from,f.from),b=Math.min(to,f.to);
    if(b-a>.05)yield* fill(a,b,...(low>0?[.02,hi]:[lo,-.02]));
  }
  // The cobbles carry across the opening of each side street.
  for(const side of [-1,1])for(const [a,b] of open(side))if(b-a>.4)
    for(const poly of cells(a,b,...(side<0?[-h,-h+KERB]:[h-KERB,h]),.32,rng))lay(poly);
  return out.done();
}

// Where a street climbs hard it becomes a flight of broad shallow steps, the
// way hill towns in Greece still do it. Streets wide enough for carts keep a
// cobbled ramp beside the steps. Side streets open onto level landings.
const built=(x,z,h)=>cityPlan().lots.some(l=>Math.hypot(l.x-x,l.z-z)<Math.min(l.w,l.d)+h);
const flightsOf=new WeakMap();
export function flights(r,all,ground){
  if(flightsOf.has(r))return flightsOf.get(r);
  const place=placer(r),h=r.width/2-.2,D=.3,n=Math.ceil(r.length/D),ys=[],level=[],out=[];
  for(let i=0;i<=n;i++){const y=[-h,0,h].map(t=>ground(...place(r.length*i/n,t)));ys.push(Math.max(...y));level.push(Math.max(...y)-Math.min(...y)<.42)}
  const limit=r.carts?.15:.10,span=Math.round(2.1/D),shut=[-1,1].flatMap(s=>mouths(r,all,s));
  const steep=ys.map((_,i)=>{
    const a=Math.max(0,i-span),b=Math.min(n,i+span),s=r.length*i/n;
    return level[i]&&Math.abs(ys[b]-ys[a])/((b-a)*r.length/n)>limit&&!shut.some(([p,q])=>s>p-.2&&s<q+.2);
  });
  for(let i=0;i<=n;i++)if(steep[i]){
    let j=i;while(j<n&&steep[j+1])j++;
    const up=ys[j]>=ys[i]?1:-1,len=j-i,rise=Math.abs(ys[j]-ys[i]);
    if(len*D>2.4&&rise>.25){
      const steps=Math.max(2,Math.round(rise/.15)),lo=up>0?i:j,base=ys[lo],at=k=>r.length*k/n,marks=[at(lo)];
      let k=lo;
      for(let q=1;q<steps;q++){
        while(k!==(up>0?j:i)&&(ys[k]<base+rise*q/steps||Math.abs(at(k)-marks.at(-1))<.29))k+=up;
        marks.push(at(k));
      }
      marks.push(at(up>0?j:i));
      const treads=[];
      for(let q=0;q<steps;q++){
        const [a,b]=[marks[q],marks[q+1]];if(Math.abs(b-a)<.2)continue;
        treads.push({from:Math.min(a,b),to:Math.max(a,b),nose:a,up,y:base+rise*(q+1)/steps,rise:rise/steps});
      }
      // The street leans, and its low side lies up to a knee under the first
      // tread. Lower steps run out from the high side, square to the lane, as
      // far as the ground falls; the paving goes on beneath and beside them.
      const high=rise/steps,apron=[];
      for(let q=1;q<13;q++){
        const nose=at(lo)-up*.34*q,y=base+high*(1-q);
        // Where a lane ends in the open, its steps go on down to the ground it meets.
        const past=nose<.1?r.free?.[0]:nose>r.length-.1?r.free?.[1]:true;
        if(!past||(nose<.1||nose>r.length-.1)&&built(...place(nose,0),h)||shut.some(([p,q])=>nose>p-.1&&nose<q+.1))break;
        if(Math.min(...[-h,h].map(t=>ground(...place(nose,t))))+.04>y)break;
        apron.push({from:Math.min(nose,nose+up*.34),to:Math.max(nose,nose+up*.34),nose,up,y,rise:high});
      }
      out.push({from:at(i),to:at(j),treads,apron});
    }
    i=j;
  }
  // They end on the landing before the next flight begins.
  for(const f of out)f.apron=f.apron.filter(t=>!out.some(g=>g!==f&&t.from<g.to+.7&&t.to>g.from-.7));
  flightsOf.set(r,out);
  return out;
}
const lower=(r,ground)=>{
  const place=placer(r),h=r.width/2,fall=t=>ground(...place(r.length*.3,t))+ground(...place(r.length*.7,t));
  return fall(h)<fall(-h)?1:-1;
};
// Which part of the width the steps take: all of a lane, half of a cart road.
const stepped=(r,low)=>{const h=r.width/2;return !r.carts?[-h,h]:low>0?[-h,.02]:[-.02,h]};
let standing=null;
// Height of the stone underfoot, or nothing away from the planned streets.
export const streetSurface=(x,z)=>standing?standing(x,z):undefined;

// The bed lies under every paved street, and stands for it in the distance.
// From where to where the cobbles run down the middle of a square, along its grain.
const STEP=.72; // landing and tread before a fountain house
export function strip(sq,g=grain(sq.polygon)){
  const house=cityPlan().lots.find(l=>l.id===sq.id+'-fountain');let first=-g.long/2+.6,last=g.long/2-.6;
  if(house){
    const at=(house.x-g.centre[0])*g.u[0]+(house.z-g.centre[1])*g.u[1];
    if(at>0)last=Math.min(last,at-house.d-STEP);else first=Math.max(first,at+house.d+STEP);
  }
  return [first,last];
}

export function buildStoneStreets(surface){
  // The sampler has no answer where the cliff sculpt has moved the rock.
  const ground=(x,z)=>{const y=surface(x,z);return Number.isFinite(y)?y:heightAt(x,z)};
  const lows=new Map(),lower2=r=>{if(!lows.has(r))lows.set(r,lower(r,ground));return lows.get(r)};
  const frame=r=>({x:r.origin[0]+r.u[0]*r.length/2,z:r.origin[1]+r.u[1]*r.length/2,yaw:Math.atan2(-r.u[1],r.u[0]),w:r.length/2,d:r.width/2});
  const root=new Group(),all=runs(),parts=sections(all),bed=layer(),built=new Map();
  root.name='stone streets';
  const material=declareFinish(new MeshStandardMaterial({name:'stone:street-limestone',vertexColors:true,roughness:.86}),{kind:'stone',variant:'streetStone',tinted:true});
  for(const r of all)if(r.paved){
    const place=placer(r),n=Math.ceil(r.length/2.4),row=[];
    for(let i=0;i<=n;i++)for(const t of [-1,0,1]){
      const [x,z]=place(r.length*i/n,t*(r.width/2-.04)),out=!i&&r.ragged?.[0]||i===n&&r.ragged?.[1];
      row.push(bed.vertex([x,ground(x,z)+(out?-.35:LIFT-.075),z],[0,1,0],STONE.map(c=>c*.84)));
    }
    for(let i=0;i<n;i++)for(const j of [0,1]){const a=row[i*3+j],b=row[i*3+j+1],c=row[i*3+j+3],d=row[i*3+j+4];bed.index.push(a,b,c,c,b,d)}
  }
  // Open blocks: a gravel floor within dressed kerbs, and a cobbled strip that
  // carries the overflow of the fountain down the middle.
  const floors=layer();
  function cover(p,rise){
    const ccw=area(p)>0?1:-1;
    // Follow the faces of the ground mesh exactly, whichever way each cell is
    // split, so that no earth shows through and the kerb is the only edge.
    const cell=2400/512,xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    for(let i=Math.floor((Math.min(...xs)+1200)/cell);i*cell-1200<Math.max(...xs);i++)
      for(let j=Math.floor((Math.min(...zs)+1200)/cell);j*cell-1200<Math.max(...zs);j++){
        const x0=i*cell-1200,z0=j*cell-1200,m=[x0+cell/2,z0+cell/2],box=[[x0,z0],[x0+cell,z0],[x0+cell,z0+cell],[x0,z0+cell]];
        for(let t=0;t<4;t++){
          let q=[m,box[t],box[(t+1)%4]];
          for(let e=0;e<p.length&&q.length;e++){
            const [x,z]=p[e],[c,d]=p[(e+1)%p.length],n=[(z-d)*ccw,(c-x)*ccw];
            q=clip(q,-n[0],-n[1],-(n[0]*x+n[1]*z));
          }
          if(q.length<3)continue;
          const y=q.map(([x,z])=>ground(x,z)+rise);
          if(!y.every(Number.isFinite))continue;
          const ids=q.map(([x,z],i)=>floors.vertex([x,y[i],z],[0,1,0],[.335,.285,.215]));
          for(let k=1;k<ids.length-1;k++)floors.index.push(ids[0],ids[k+1],ids[k]);
        }
      }
  }
  // The narrowest lanes have beaten gravel between their kerbs.
  for(const r of all)if(!r.paved){
    const place=placer(r),h=r.width/2-.05;
    cover([place(0,-h),place(r.length,-h),place(r.length,h),place(0,h)],.05);
  }
  // Where a flight stands above the ground beside it, earth is packed against its flank.
  const flank=(r,s,side)=>{ // height of the stone's edge above the ground there, for any place along the street
    const f=flights(r,all,ground).find(f=>s>=f.from-.01&&s<=f.to+.01);if(!f)return 0;
    const [a,b]=stepped(r,lower2(r)),edge=side<0?a:b;if(Math.abs(edge)<r.width/2-.01)return 0;
    const q=f.treads.find(q=>s>=q.from-.01&&s<=q.to+.01);if(!q)return 0;
    const k=(s-q.from)/(q.to-q.from),y=q.y+LIFT-.02-.4*q.rise*(q.up>0?1-k:k);
    return Math.max(0,y-ground(...placer(r)(s,edge)));
  };
  const spread=h=>.25+1.5*h,batter=(r,s,t)=>{
    const h=flank(r,s,Math.sign(t)),out=Math.abs(t)-r.width/2;
    return h>.04&&out<spread(h)?h*(1-out/spread(h)):0;
  };
  for(const r of all)for(const f of flights(r,all,ground))for(const side of [-1,1]){
    const place=placer(r),n=Math.max(2,Math.ceil((f.to-f.from)/.3));let last=null;
    for(let i=0;i<=n;i++){
      const s=f.from+(f.to-f.from)*i/n,h=flank(r,s,side),edge=side*(r.width/2-.02);
      const row=h>.04?[0,.35,1].map((k,j)=>{
        const [x,z]=place(s,edge+side*k*spread(h)*(1+(j?.12*Math.sin(s*2.7+j):0)));
        return floors.vertex([x,ground(x,z)+[h,h*.55,-.05][j],z],[0,1,0],[.335,.285,.215]);
      }):null;
      if(row&&last)for(let j=0;j<2;j++){const [a,b,c,d]=[last[j],last[j+1],row[j],row[j+1]];floors.index.push(...(side>0?[a,b,c,b,d,c]:[a,c,b,b,c,d]))}
      last=row;
    }
  }
  const under=placeAt(all.map(r=>({...frame(r),w:r.length/2+(r.free.some(Boolean)?4.5:0),d:r.width/2+1,r}))),squares=placeAt(cityPlan().squares.filter(s=>!['orchard','garden','precinct'].includes(s.use)).map(s=>{
    const g=grain(s.polygon);return {x:g.centre[0],z:g.centre[1],yaw:Math.atan2(-g.u[1],g.u[0]),w:g.long/2,d:g.short/2,s};
  }));
  standing=(x,z)=>{
    let best;
    for(const {r} of under(x,z)){
      const dx=x-r.origin[0],dz=z-r.origin[1],s=dx*r.u[0]+dz*r.u[1],t=dz*r.u[0]-dx*r.u[1],[a,b]=stepped(r,lower2(r));
      if(Math.abs(t)>r.width/2){const h=batter(r,s,t);if(h&&!(best>=ground(x,z)+h))best=ground(x,z)+h;continue}
      const f=t>=a&&t<=b&&flights(r,all,ground).find(f=>s>=f.from&&s<=f.to),step=f&&f.treads.find(q=>s>=q.from&&s<=q.to);
      const outside=s<0||s>r.length,low=!f&&t>=a&&t<=b&&flights(r,all,ground).flatMap(f=>f.apron).find(q=>s>=q.from&&s<=q.to);
      const y=step?step.y+LIFT-.006:Math.max(low?low.y+LIFT-.006:-Infinity,ground(x,z)+(r.paved?LIFT-.012-sunken(r,s):.05));
      if(!(best>=y)&&(low||!outside))best=y;
    }
    if(best===undefined&&squares(x,z).some(({s})=>contains(s.polygon,[x,z])))best=ground(x,z)+LIFT-.05;
    return Number.isFinite(best)?best:undefined;
  };
  for(const sq of cityPlan().squares){
    if(['orchard','garden','precinct'].includes(sq.use))continue;
    const p=sq.polygon,ccw=area(p)>0?1:-1,g=grain(p),[a,b]=g.u,at=(u,v)=>[g.centre[0]+a*u-b*v,g.centre[1]+b*u+a*v];
    cover(p,LIFT-.05);
    parts.push({id:'square/'+sq.id,x:g.centre[0],z:g.centre[1],*slices(){
      const out=layer(),rng=new RNG('square/'+sq.id);let n0=0;
      for(const [i,s] of p.entries()){
        const e=p[(i+1)%p.length],l=Math.hypot(e[0]-s[0],e[1]-s[1]),u=[(e[0]-s[0])/l,(e[1]-s[1])/l],m=[-u[1]*ccw,u[0]*ccw],n=Math.max(1,Math.round(l/1.05));
        const place=(s0,t)=>[s[0]+u[0]*s0+m[0]*t,s[1]+u[1]*s0+m[1]*t];
        for(let k=0;k<n;k++)out.slab([[l*k/n,0],[l*(k+1)/n,0],[l*(k+1)/n,KERB],[l*k/n,KERB]],place,ground,rng,{gap:.005,round:.014,tone:1.12,flat:true});
        yield;
      }
      // A cobbled walk round the edge, held by a second line of cut stone.
      const WALK=g.short>22?2.3:1.7,back=(i,d)=>{
        const e=j=>{const a=p[(j+p.length)%p.length],b=p[(j+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/l*ccw,(b[0]-a[0])/l*ccw]};
        const [a,b]=[e(i-1),e(i)],k=d/Math.max(.35,1+a[0]*b[0]+a[1]*b[1]);
        return [p[i][0]+(a[0]+b[0])*k,p[i][1]+(a[1]+b[1])*k];
      };
      if(sq.use!=='stable'&&sq.use!=='palaistra')for(const [i,s] of p.entries()){
        const j=(i+1)%p.length,e=p[j],l=Math.hypot(e[0]-s[0],e[1]-s[1]);if(l<1.5)continue;
        const u=[(e[0]-s[0])/l,(e[1]-s[1])/l],m=[-u[1]*ccw,u[0]*ccw],place=(s0,t)=>[s[0]+u[0]*s0+m[0]*t,s[1]+u[1]*s0+m[1]*t];
        const local=q=>[(q[0]-s[0])*u[0]+(q[1]-s[1])*u[1],(q[0]-s[0])*m[0]+(q[1]-s[1])*m[1]];
        const [a0,b0,b1,a1,a2,b2]=[back(i,KERB),back(j,KERB),back(j,WALK),back(i,WALK),back(i,WALK+.24),back(j,WALK+.24)].map(local);
        const inside=(poly,A,B,D,C)=>{ // between the mitred ends A-C and B-D
          for(const [f,g,w] of [[A,C,1],[B,D,-1]]){const n=[(g[1]-f[1])*w,-(g[0]-f[0])*w];poly=clip(poly,-n[0],-n[1],-(n[0]*f[0]+n[1]*f[1]));}
          return poly;
        };
        const x0=Math.min(a0[0],a1[0]),x1=Math.max(b0[0],b1[0]);
        if(b1[0]-a1[0]>.6)for(let q=x0;q<x1-.05;q+=4)for(const poly of cells(q,Math.min(q+4,x1),KERB,WALK,COBBLE,rng)){
          const cut=inside(poly,a0,b0,b1,a1);if(cut.length>2&&Math.abs(area(cut))>.012)out.slab(cut,place,ground,rng);
          if((++n0&7)===0)yield;
        }
        const n=Math.max(1,Math.round((b1[0]-a1[0])/1.05)),mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
        if(b1[0]-a1[0]>.6)for(let k=0;k<n;k++)out.slab([mix(a1,b1,k/n),mix(a1,b1,(k+1)/n),mix(a2,b2,(k+1)/n),mix(a2,b2,k/n)],place,ground,rng,{gap:.005,round:.014,tone:1.1,flat:true});
        yield;
      }
      // The strip ends before the step of the fountain house (B192).
      const [first,last]=strip(sq,g);
      if(sq.use==='well'||sq.use==='market')for(let u=first;u<last-.4;u+=4)
        for(const poly of cells(u,Math.min(u+4,last),-1.2,1.2,COBBLE,rng)){
          if(poly.every(q=>contains(p,at(...q))))out.slab(poly,at,ground,rng);
          if((++n0&7)===0)yield;
        }
      // A second path crosses it, from the street on one side to the other.
      if((sq.use==='well'||sq.use==='market')&&g.short>18)for(const e of [-1,1])for(let v=1.2;v<g.short/2-WALK-.3;v+=4)
        for(const poly of cells(-.95,.95,v,Math.min(v+4,g.short/2-WALK-.3),COBBLE,rng)){
          const q=poly.map(([a,b])=>[a,b*e]);if(q.every(o=>contains(p,at(...o))))out.slab(q,at,ground,rng);
          if((++n0&7)===0)yield;
        }
      return out.done();
    }});
  }
  const add=(geometry,id,look)=>{
    const mesh=new Mesh(geometry,material);
    mesh.name='stone-street:'+id;declareRole(mesh,look?{look}:{});mesh.receiveShadow=true;mesh.castShadow=false;mesh.userData.castShadow=false;
    root.add(mesh);return mesh;
  };
  add(bed.done(),'bed','bed');
  add(floors.done(),'squares','squares');
  // Cut one section a frame, nearest first, and drop those left behind.
  // `ms` limits the time spent, and a section may then take several frames.
  let partly=null;
  // One hidden piece, so that the shader of the stones is ready before the first is laid.
  root.userData.sample=()=>{const p=parts.find(p=>p.cut);if(!p)return null;const mesh=add(p.cut(),'sample');mesh.visible=false;return mesh};
  root.userData.update=(x,z,limit=1,ms=Infinity)=>{
    const near=[];
    for(const p of parts){
      const dx=p.x-x,dz=p.z-z,d=Math.sqrt(dx*dx+dz*dz),mesh=built.get(p.id);
      if(mesh&&d>(p.run&&!p.run.carts?FAR-24:FAR)){root.remove(mesh);mesh.geometry.dispose();built.delete(p.id)}
      else if(!mesh&&d<(p.run&&!p.run.carts?NEAR-24:NEAR))near.push([d,p]);
    }
    near.sort((a,b)=>a[0]-b[0]);
    if(ms===Infinity){
      partly=null;
      for(const [,p] of near.slice(0,limit))built.set(p.id,add(p.cut?p.cut():cutStones(p,all,ground),p.id));
      return near.length;
    }
    const end=performance.now()+ms;
    if(partly&&!near.some(n=>n[1]===partly.p))partly=null;
    if(!partly&&near.length){const p=near[0][1];partly={p,work:p.cut?null:p.slices?p.slices():cutting(p,all,ground)}}
    while(partly){
      const s=partly.work?partly.work.next():{done:true,value:partly.p.cut()};
      if(s.done){built.set(partly.p.id,add(s.value,partly.p.id));partly=null}
      if(performance.now()>=end)break;
    }
    return near.length;
  };
  return root;
}
