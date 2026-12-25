// The town of Piraeus inside its walls, laid out on the grid that Hippodamos
// of Miletos planned (Arist. Pol. 2.1267b). Excavated blocks measure about
// 40 by 47 m with two rows of four houses, and streets of about 5, 8 and 15 m
// (Hoepfner and Schwandner, Haus und Stadt, 2nd ed.). The bearing comes from
// the two land gates. Which plots were built on, the houses that stand on them
// and the line of the sea walls are conjectural.
//
// Pure geometry, worked out on first use.
import {ATTIC_SHORE,PORT_WALL_ENDS,ATTIC_MOLES,coastDistance} from './attic-coast.js';
import {PORT_FEATURES,PORT_STREETS,grid,layTownStreets,layTownSteps} from './port-layout.js';
import {inFort,placeObstacles,placeTrees} from './port-places.js';

const lines=(list)=>list.map(([at,width,...old])=>({at,width,old}));
// Position, width, and the stretch already laid as a main street.
const inward=lines([[-376,5.2],[-330.6,5.2],[-285,5.2],[-239.4,5.2],[-193.8,5.2],[-148.2,5.2],[-102.6,5.2],[-57,5.2],[-11.4,5.2],
  [34,5.2],[82,8.2],[130,5,0,100],[175,5.2],[220,8.2],[265,5.2],[310,5,0,100],[355,5.2],[400,8.2],[445,5.2],[490,15,-150,635],
  [535.4,5.2],[579.7,5.2],[625,8.29,0,635],[670.6,5.2],[716.2,5.2],[761.8,8.2],[807.4,5.2],[853,5.2],[898.6,5.2],[944.2,8.2],[989.8,5.2],[1035.4,5.2],
  [1081,5.2],[1126.6,5.2],[1172.2,8.2],[1217.8,5.2],[1263.4,5.2],[1309,5.2],[1354.6,5.2],[1400,5.2]]);
const south=lines([[-410,5.2],[-358,5.2],[-306,8.2],[-254,5.2],[-202,5.2],[-150,5,490,663],[-100,5.2],[-50,5.2],[0,15,34,680],[50,5.2],[100.6,15,34,785],
  [153.5,5.2],[207,8.2],[260.5,5.2],[314,5.2],[367.5,8.2],[421,5.2],[474.5,5.2],[528,8.2],[581.5,5.2],[635,5,490,661],
  [688,5.2],[741,8.2],[794,5.2],[847,5.2],[900,8.2],[953,5.2],[1006,5.2],[1059,5.2],[1112,8.2],[1165,5.2],[1218,5.2],[1271,5.2],[1324,5.2],[1377,5.2],[1430,5.2]]);

const O=grid(0,0),I=grid(1,0).map((v,i)=>v-O[i]),S=grid(0,1).map((v,i)=>v-O[i]);
export const toGrid=(x,z)=>[(x-O[0])*I[0]+(z-O[1])*I[1],(x-O[0])*S[0]+(z-O[1])*S[1]];
export const gridDir={inward:I,south:S};

// The walls. Themistocles had them built of squared blocks to half the height
// he wanted (Thuc. 1.93). Only the gates, the towers of Eetioneia and parts of
// the coast are known on the ground, so the line between them is a guess.
const asty=PORT_FEATURES.find(f=>f.id==='asty-gate');
export const PORT_CIRCUIT=[
  {id:'circuit-north',pts:[asty.pts[0],[-6712,2596],[-6950,2505],[-7230,2425],[-7580,2425],[-7850,2392],[-8040,2470],[-8120,2720],[-8235,2985],[-8400,3110],ATTIC_MOLES.kantharos[0][0]]},
  {id:'circuit-east',pts:[PORT_WALL_ENDS.south,[-6410,2985],[-6235,3085],[-6000,3150],[-5790,3290],[-5665,3520],ATTIC_MOLES.mounichia[0][0]]},
  {id:'circuit-south',pts:[ATTIC_MOLES.mounichia[1][0],[-5905,4022],[-5985,4022],[-6090,3974],[-6212,4004],[-6300,3960],[-6382,3984],[-6440,3934],[-6562,3992],[-6640,4108],ATTIC_MOLES.zea[1][0]]},
  {id:'circuit-akte',pts:[ATTIC_MOLES.zea[0][0],[-7010,4190],[-7160,4128],[-7420,3960],[-7700,3790],[-7950,3640],[-8130,3595],[-8230,3585],ATTIC_MOLES.kantharos[1][0]]},
];
const shoreFrom=(a,b)=>{
  const near=p=>ATTIC_SHORE.reduce((k,q,i)=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.hypot(ATTIC_SHORE[k][0]-p[0],ATTIC_SHORE[k][1]-p[1])?i:k,0);
  const i=near(a),j=near(b);return ATTIC_SHORE.slice(Math.min(i,j),Math.max(i,j)+1);
};
// Everything within the walls, harbours included.
const [north,east,southWall,akte]=PORT_CIRCUIT.map(w=>w.pts);
export const TOWN_LIMIT=[...north.slice().reverse(),...east,...southWall,...akte];
function within(p,x,z){
  let odd=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd;
  }
  return odd;
}
const toLine=(pts,x,z)=>{
  let best=1e9;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],u=pts[i][0]-a,v=pts[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    best=Math.min(best,Math.hypot(x-a-t*u,z-b-t*v));
  }
  return best;
};
export const wallDistance=(x,z)=>Math.min(...PORT_CIRCUIT.map(w=>toLine(w.pts,x,z)));

// Ground held for the public places of lost-sites.js, with room around them.
const box=(x,z,yaw,w,d)=>({x,z,c:Math.cos(yaw),s:Math.sin(yaw),w,d});
const places=[
  box(-6964,3281,.4645,40,32),      // the square of Hippodamos
  box(-6450,3500,-Math.PI/2,30,26), // the theatre
  box(-6300,3550,Math.PI/2,20,16),  // Bendis
  box(-6620,3930,-1.9,14,12),       // Asklepios
  box(-5930,3985,Math.PI,24,20),    // Artemis Mounichia
];
const inBox=(b,x,z,r=0)=>{const u=x-b.x,v=z-b.z;return Math.abs(u*b.c-v*b.s)<b.w+r&&Math.abs(u*b.s+v*b.c)<b.d+r};
let works;
function reserved(x,z,r){
  if(!works)works=[
    ...PORT_FEATURES.filter(f=>f.shore&&f.kind!=='curtain').map(f=>{
      const [near,far]=f.kind==='shipsheds'?[14,-49]:f.kind==='quay'?[8,-34]:f.kind==='gate'?[21,-24]:[0,0],v=(near+far)/2,s=Math.sin(f.yaw),c=Math.cos(f.yaw);
      return box(f.shore[0]+s*v,f.shore[1]+c*v,f.yaw,f.span/2+2,(near-far)/2);
    })];
  return places.some(b=>inBox(b,x,z,r))||works.some(b=>inBox(b,x,z,r));
}
// The steep crown of Mounichia stayed open: rock, pines and the shrines.
const crown=(x,z)=>((x+6222)/490)**2+((z-3424)/515)**2;
export const HILL_ROAD={width:8,pts:[grid(82,741),grid(82,900),[-6262,3575],[-6205,3700],[-6110,3830],[-5985,3925],[-5934,3962]]};
export function openGround(x,z,r=0){
  return x<-5500&&x>-8500&&within(TOWN_LIMIT,x,z)&&coastDistance(x,z)>30+r&&crown(x,z)>.40&&
    wallDistance(x,z)>9+r&&!reserved(x,z,r);
}

// House types of the city that suit a plot of eleven metres, with the width
// and depth of their walls. Open shop fronts line the wide streets.
export const HOUSES=[[0,10.6,11.4],[1,10.2,12.2],[2,9.6,10.8,1],[4,10.2,11.6],[5,9.2,10.4],[8,10.2,9.8,1],[10,9.6,10.4,1],
  [12,10,12.6],[13,8.6,9.4,1],[14,12.6,12.4],[15,11.2,11.6],[16,9.6,10.4],[17,11,11.6]];
const shops=HOUSES.filter(h=>h[3]),homes=HOUSES.filter(h=>!h[3]);
export const FRONT=1.0;

let plan;
export function portTown(){
  if(plan)return plan;
  const own=[];
  const byRoad=(x,z,r)=>PORT_STREETS.some(f=>/link|mouth/.test(f.id)&&toLine(f.pts,x,z)<f.width/2+r)||toLine(HILL_ROAD.pts,x,z)<HILL_ROAD.width/2+r;
  const ok=([i,s],r)=>{const p=grid(i,s);return openGround(...p,r)&&!byRoad(...p,r)};
  const plots=[],lots=[],taken=new Set(),hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
  for(let a=1;a<inward.length;a++)for(let b=1;b<south.length;b++){
    const i0=inward[a-1].at+inward[a-1].width/2,i1=inward[a].at-inward[a].width/2;
    const s0=south[b-1].at+south[b-1].width/2,s1=south[b].at-south[b].width/2;
    const n=Math.max(1,Math.round((s1-s0)/11.6)),w=(s1-s0)/n,mid=(i0+i1)/2;
    for(const side of [-1,1])for(let k=0;k<n;k++){
      const u=s0+k*w,v=u+w,street=side<0?i0:i1,line=side<0?inward[a-1]:inward[a];
      if(![[street,u],[street,v],[mid,u],[mid,v],[mid,(u+v)/2],[street,(u+v)/2]].every(p=>ok(p,1.5)))continue;
      // The outskirts were never filled: gardens, yards and open lots.
      const far=i0>800||s0>980||s0<-180||i1<-60;
      if(hash(a*7.3+k+side*.5,b*3.1+k)<(far?.30:.05)){lots.push({side,s0:u,s1:v,street,mid,far});continue}
      taken.add([a,b,side,k].join());
      plots.push({a,b,side,k,n,s0:u,s1:v,street,mid,key:hash(a*41+k*3+side,b*17),main:line.width>8.1||street===i0&&a===1,corner:k===0||k===n-1,
        toCoast:coastDistance(...grid(street,(u+v)/2))});
    }
  }
  const has=(p,k,side)=>taken.has([p.a,p.b,side??p.side,k].join());
  for(const p of plots){p.left=has(p,p.k-1);p.right=has(p,p.k+1);p.back=has(p,p.k,-p.side)}
  const walls=[];
  for(const p of plots){
    const list=hash(p.key*91,p.k)<(p.main?.8:.12)?shops:homes,room=p.s1-p.s0;
    const [arch,w,d]=list[Math.floor(hash(p.key*37,p.a)*list.length)];
    const sx=Math.min(1.12,(room-.04)/w),width=w*sx,inwards=-p.side;
    // The front stands back a pace for its doorstep.
    const at=t=>p.street+inwards*t,centre=(p.s0+p.s1)/2;
    Object.assign(p,{arch,width,depth:d,at:grid(at(FRONT+d/2),centre),
      yaw:Math.atan2(I[0]*p.side,I[1]*p.side)});
    const wall=(i0,t0,i1,t1)=>walls.push([grid(i0,t0),grid(i1,t1)]);
    const rear=at(FRONT+d-.3);
    wall(rear,p.s0+.5,p.mid,p.s0+.5);
    if(!p.right)wall(rear,p.s1-.5,p.mid,p.s1-.5);
    if(p.side<0||!p.back)wall(p.mid,p.s0+.3,p.mid,p.s1-.3);
    if(room-width>.3)for(const [from,to] of [[p.s0+.15,centre-width/2+.05],[centre+width/2-.05,p.s1-.15]])wall(at(FRONT+.5),from,at(FRONT+.5),to);
  }
  // An open lot is a walled garden, shut off from the street by day and night.
  for(const p of lots){
    const line=p.street-p.side*(FRONT+.5),wall=(a,b,c,d)=>walls.push([grid(a,b),grid(c,d)]);
    wall(line,p.s0+.3,line,p.s1-.3);wall(line,p.s0+.5,p.mid,p.s0+.5);wall(line,p.s1-.5,p.mid,p.s1-.5);
  }
  // Paving from the street to the house fronts, so that doors open onto it.
  const fronts=[...plots,...lots].map(p=>{
    const to=p.street-p.side*(FRONT+.62);
    return {i0:Math.min(p.street,to),i1:Math.max(p.street,to),s0:p.s0,s1:p.s1,side:p.side};
  });
  // The lane that runs past a corner house is paved up to its side wall.
  const flanks=[];
  for(const p of plots)for(const [end,s,q] of [[p.k===0,p.s0,1],[p.k===p.n-1,p.s1,-1]])if(end){
    const gap=(p.s1-p.s0-p.width)/2+.04,i=p.street-p.side*(FRONT+.62),j=p.street-p.side*(FRONT+p.depth);
    if(gap>.12)flanks.push({i0:Math.min(i,j),i1:Math.max(i,j),s0:Math.min(s,s+q*gap),s1:Math.max(s,s+q*gap)});
  }
  // A street is laid where at least one side of it is built up.
  const built=(a,b)=>[-1,1].some(side=>Array.from({length:5},(_,k)=>k).some(k=>taken.has([a,b,side,k].join())));
  const streets=[];
  const lay=(line,at0,at1,point,along)=>{
    if(line.old.length&&at0>=line.old[0]-3&&at1<=line.old[1]+3)return;
    const m=(at0+at1)/2;
    if(![at0,(at0+m)/2,m,(at1+m)/2,at1].every(t=>ok(point(t),line.width/2)))return;
    streets.push({from:point(at0),to:point(at1),width:line.width,along});
  };
  for(const [a,line] of inward.entries())for(let b=1;b<south.length;b++)
    if(built(a,b)||built(a+1,b))lay(line,south[b-1].at-south[b-1].width/2,south[b].at+south[b].width/2,t=>[line.at,t],'south');
  for(const [b,line] of south.entries())for(let a=1;a<inward.length;a++)
    if(built(a,b)||built(a,b+1))lay(line,inward[a-1].at+inward[a-1].width/2,inward[a].at-inward[a].width/2,t=>[t,line.at],'inward');
  const lookup=new Map();
  for(const s of streets){
    const [i,t]=s.from,[j,u]=s.to,h=s.width/2;
    const [i0,i1,s0,s1]=s.along==='south'?[i-h,i+h,Math.min(t,u),Math.max(t,u)]:[Math.min(i,j),Math.max(i,j),t-h,t+h];
    Object.assign(s,{i0,i1,s0,s1});
  }
  for(const r of [...streets,...fronts,...flanks])
    for(let p=Math.floor(r.i0/8);p<=r.i1/8;p++)for(let q=Math.floor(r.s0/8);q<=r.s1/8;q++){
      const key=p*4096+q;
      if(lookup.has(key))lookup.get(key).push(r);else lookup.set(key,[r]);
    }
  // Trees of the yards and the town's open edges, and a grove on the hill.
  const trees=[];
  for(const p of plots)if(hash(p.a*7+p.k,p.b*13+p.side)<.13){
    const depth=p.mid+p.side*(1.8+3*hash(p.k,p.a+p.b)),at=p.s0+3+(p.s1-p.s0-6)*hash(p.b,p.a+p.k);
    trees.push({at:grid(depth,at),kind:hash(p.a,p.k+p.b)<.2?'plane':hash(p.b,p.k)<.5?'oliveA':'oliveB',small:true});
  }
  for(const p of lots)for(let n=0;n<(p.far?2:3);n++){
    const k=hash(p.s0+n,p.street);
    trees.push({at:grid(p.street-p.side*(4.6+(Math.abs(p.mid-p.street)-7)*hash(p.street+n,p.s0)),p.s0+2.6+(p.s1-p.s0-5.2)*(n+.5)/(p.far?2:3)),kind:k<.3?'plane':k<.6?'oliveA':'oliveB',small:true});
  }
  for(let n=0;n<1300;n++){
    const x=-6640+860*hash(n,3),z=3130+820*hash(n,8),c=crown(x,z);
    if(c>.62||inFort(x,z,3)||places.some(b=>inBox(b,x,z,3))||toLine(HILL_ROAD.pts,x,z)<8||coastDistance(x,z)<66)continue;
    if(trees.some(t=>Math.hypot(t.at[0]-x,t.at[1]-z)<9))continue;
    trees.push({at:[x,z],kind:hash(n,5)<.5?'oliveA':'oliveB'});
  }
  return plan={plots,lots,fronts,flanks,walls,streets,lookup,trees};
}
// The cobbles stand this far above the ground, their bed a little lower.
export const STREET_LIFT=.095;
// Open crown, clear of the shrines on its slopes.
export const onHill=(x,z)=>crown(x,z)<.42&&!inFort(x,z,2)&&!places.some(b=>inBox(b,x,z,4));
export const insideTown=(x,z)=>x<-5500&&x>-8450&&z>2390&&z<4260&&crown(x,z)>.4&&within(TOWN_LIMIT,x,z);
// Streets as the city's stone-cutters read them (city/stone-streets.js): the
// lines toward the harbour run through, the others are cut to fit between.
export function townRuns(){
  const out=[],put=(i0,s0,i1,s1,width,id)=>{
    const a=grid(i0,s0),b=grid(i1,s1),length=Math.hypot(b[0]-a[0],b[1]-a[1]),w=Math.min(width,7);
    if(length>3)out.push({id,origin:a,u:[(b[0]-a[0])/length,(b[1]-a[1])/length],length,width:w,paved:true,carts:true});
  };
  const list=[...portTown().streets];
  for(const f of PORT_STREETS)if(/avenue|cross/.test(f.id)){
    const [a,b]=f.pts.map(p=>toGrid(...p)),h=f.width/2;
    list.push(f.id.endsWith('avenue')?{along:'inward',i0:a[0],i1:b[0],s0:a[1]-h,s1:a[1]+h,width:f.width}:{along:'south',i0:a[0]-h,i1:a[0]+h,s0:a[1],s1:b[1],width:f.width});
  }
  const rows=new Map();
  for(const s of list.filter(s=>s.along==='inward')){
    const key=((s.s0+s.s1)/2).toFixed(1);if(!rows.has(key))rows.set(key,[]);rows.get(key).push(s);
  }
  const through=[];
  for(const [key,row] of rows){
    row.sort((a,b)=>a.i0-b.i0);
    let run=null;
    for(const s of row){if(run&&s.i0<=run.i1+.5)run.i1=Math.max(run.i1,s.i1);else through.push(run={i0:s.i0,i1:s.i1,at:+key,width:s.width})}
  }
  for(const r of through)put(r.i0,r.at,r.i1,r.at,r.width,`port/${r.at}/${r.i0.toFixed()}`);
  for(const s of list.filter(s=>s.along==='south')){
    const at=(s.i0+s.i1)/2,cuts=through.filter(r=>r.i0<at&&r.i1>at&&r.at>s.s0-1&&r.at<s.s1+1).map(r=>[r.at-Math.min(r.width,7)/2,r.at+Math.min(r.width,7)/2]).sort((a,b)=>a[0]-b[0]);
    let from=s.s0;
    for(const [a,b] of [...cuts,[s.s1,s.s1]]){if(a-from>3)put(at,from,at,a,s.width,`port/x${at.toFixed()}/${from.toFixed()}`);from=Math.max(from,b)}
  }
  // The lanes that lead off the grid to the wharves and the sheds.
  for(const f of PORT_STREETS)if(f.id.endsWith('link'))for(let k=1;k<f.pts.length-(f.apron?1:0);k++){
    const a=toGrid(...f.pts[k-1]),b=toGrid(...f.pts[k]);
    // Leave out what the main streets already cover.
    if(list.some(s=>[a,b].every(p=>p[0]>s.i0-.5&&p[0]<s.i1+.5&&p[1]>s.s0-.5&&p[1]<s.s1+.5)))continue;
    const trim=t=>list.some(s=>{const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return p[0]>s.i0&&p[0]<s.i1&&p[1]>s.s0&&p[1]<s.s1});
    let t0=0,t1=1;while(t0<.9&&trim(t0))t0+=.02;while(t1>t0&&trim(t1))t1-=.02;
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    put(...at(t0),...at(t1),f.width,'port/'+f.id+k);
  }
  return out;
}
export const townTrees=()=>portTown().trees.map(({at:[x,z],kind,small})=>({x,z,kind,small,site:'piraeus'})).concat(placeTrees());
// Lift of the paving above the ground, or 0 off the town's streets.
export function townStreet(x,z){
  if(x>-5560||x<-8400||z<2440||z>4200)return 0;
  const [i,s]=toGrid(x,z),here=portTown().lookup.get(Math.floor(i/8)*4096+Math.floor(s/8));
  if(!here)return toLine(HILL_ROAD.pts,x,z)<HILL_ROAD.width/2?STREET_LIFT:0;
  return here.some(r=>i>=r.i0&&i<=r.i1&&s>=r.s0&&s<=r.s1)?STREET_LIFT:0;
}
// The paving itself reaches farther than the grid: across the corners, and down the lanes that lead to the wharves and the sheds.
let runs;
function onPaving(x,z){
  const GRID=16,key=(a,b)=>(a+4096)*8192+b+4096;
  if(!runs){
    runs=new Map();
    for(const r of townRuns()){
      const v=[-r.u[1],r.u[0]],h=r.width/2,xs=[],zs=[];
      for(const s of [0,r.length])for(const q of [-h,h]){xs.push(r.origin[0]+r.u[0]*s+v[0]*q);zs.push(r.origin[1]+r.u[1]*s+v[1]*q)}
      for(let i=Math.floor(Math.min(...xs)/GRID);i<=Math.floor(Math.max(...xs)/GRID);i++)for(let j=Math.floor(Math.min(...zs)/GRID);j<=Math.floor(Math.max(...zs)/GRID);j++){const k=key(i,j);if(!runs.has(k))runs.set(k,[]);runs.get(k).push(r)}
    }
  }
  return (runs.get(key(Math.floor(x/GRID),Math.floor(z/GRID)))??[]).some(r=>{const dx=x-r.origin[0],dz=z-r.origin[1],s=dx*r.u[0]+dz*r.u[1];return s>=0&&s<=r.length&&Math.abs(dz*r.u[0]-dx*r.u[1])<=r.width/2});
}
layTownStreets((x,z)=>townStreet(x,z)||(onPaving(x,z)?STREET_LIFT:0));
// Land that no street, house, garden, wharf or public place has a claim to.
let claims;
export function unclaimed(x,z,r=0){
  if(!claims){
    claims=new Map();
    const {plots,lots}=portTown();
    for(const p of [...plots,...lots]){
      const o={i0:Math.min(p.street,p.mid),i1:Math.max(p.street,p.mid),s0:p.s0,s1:p.s1};
      for(let a=Math.floor((o.i0-1)/16);a<=(o.i1+1)/16;a++)for(let b=Math.floor((o.s0-1)/16);b<=(o.s1+1)/16;b++){const k=a*4096+b;if(!claims.has(k))claims.set(k,[]);claims.get(k).push(o)}
    }
  }
  // The cheap questions first: most land in reach is a plot or a street.
  const [i,s]=toGrid(x,z);
  if((claims.get(Math.floor(i/16)*4096+Math.floor(s/16))??[]).some(o=>i>o.i0-r&&i<o.i1+r&&s>o.s0-r&&s<o.s1+r))return false;
  return !townStreet(x,z)&&!PORT_STREETS.some(f=>toLine(f.pts,x,z)<f.width/2+r)&&!reserved(x,z,r)&&coastDistance(x,z)>7&&within(TOWN_LIMIT,x,z);
}

// The circuit on the ground, as port-town-model.js draws it: curtains 3.7 m
// thick at the foot, and a tower 7.6 m square about every sixty metres.
export function circuitSolids(){
  const out=[];
  for(const {pts} of PORT_CIRCUIT)for(let k=1;k<pts.length;k++){
    const [x,z]=pts[k-1],[u,v]=pts[k],len=Math.hypot(u-x,v-z),rotY=Math.atan2(z-v,u-x),every=Math.max(1,Math.round(len/60));
    out.push({cx:(x+u)/2,cz:(z+v)/2,halfW:len/2,halfD:1.85,rotY,tag:'port:circuit'});
    for(let i=k===1?0:1;i<=every;i++)out.push({cx:x+(u-x)*i/every,cz:z+(v-z)*i/every,halfW:3.8,halfD:3.8,rotY,tag:'port:circuit-tower'});
  }
  return out;
}
// Where the door stands in each type of house, from the middle of its front.
// SECOND: the other door of a house with a shop beside its gate.
const DOOR={0:-2.12,1:-2.04,2:-1.92,4:-2.04,5:-1.84,12:-2,13:-1.89,14:2.1,16:-1.73,17:.8},SECOND={14:-4.1};
export const FLIGHT={tread:.31,width:1.72,landing:1.86,narrow:1.16};
const levels=new WeakMap();
/** Floor of every house over its ground, and the n steps up to its door. The
 *  model draws them and portSurface() lets people walk on them. */
export function townDoors(ground){
  let known=levels.get(ground);
  if(known)return known;
  levels.set(ground,known={plots:new Map(),near:new Map()});
  for(const p of portTown().plots){
    const [x,z]=p.at,c=Math.cos(p.yaw),s=Math.sin(p.yaw),w=p.width/2-.2,d=p.depth/2-.2;
    const h=(u,v)=>ground(x+c*u+s*v,z-s*u+c*v),corners=[h(-w,-d),h(w,-d),h(-w,d),h(w,d)];
    const wide=p.width/HOUSES.find(h=>h[0]===p.arch)[1],door=(DOOR[p.arch]??0)*wide,sill=h(door,d+.7);
    const floor=Math.max(sill+.3,Math.min(Math.max(...corners)+.1,sill+1.25)),flights=[];
    for(const at of [door,...(p.arch in SECOND?[SECOND[p.arch]*wide]:[])]){
      let sill=h(at,d+.7),rise=floor-sill,n=Math.max(1,Math.ceil(rise/.19)-1),side=0;if(rise<.2&&at!==door)continue; // the street climbs to it by itself
      // On a steep street the lower door has a landing, and its flight runs along the wall up the hill, to meet the ground sooner.
      if(at!==door&&n>6){
        side=Math.sign(door-at);const most=Math.floor((Math.abs(door-at)-FLIGHT.width/2-.2-FLIGHT.landing/2)/FLIGHT.tread)+1;
        for(n=2;n<most;n++){sill=h(at+side*(FLIGHT.landing/2+FLIGHT.tread*(n-.5)),d+.7);if((floor-sill)/(n+1)<.2)break}
        rise=floor-sill;
      }
      const o={x,z,c,s,door:at,sill,floor,low:Math.min(...corners),rise,n,front:p.depth/2,flights,side,drop:floor-h(at-side*FLIGHT.landing/2,d+.7)};flights.push(o);
      const long=FLIGHT.landing+FLIGHT.tread*(n-1),u=side?at+side*(long-FLIGHT.landing)/2:at,reach=o.front+(side?FLIGHT.narrow/2:FLIGHT.tread*n/2),a=x+c*u+s*reach,b=z-s*u+c*reach,r=side?long/2+.4:.9+FLIGHT.tread*n/2;
      for(let i=Math.floor((a-r)/4);i<=(a+r)/4;i++)for(let j=Math.floor((b-r)/4);j<=(b+r)/4;j++){
        const key=i*8192+j;if(known.near.has(key))known.near.get(key).push(o);else known.near.set(key,[o]);
      }
    }
    known.plots.set(p,flights[0]);
  }
  return known;
}
/** Top of step i of a flight, counted from the street. */
export const treadTop=({sill,rise,n},i)=>sill+rise*(n-i<1?1:(i+1)/(n+1));
function townStep(x,z,ground){
  const list=townDoors(ground).near.get(Math.floor(x/4)*8192+Math.floor(z/4));
  if(list)for(const o of list){
    const dx=x-o.x,dz=z-o.z,v=dx*o.s+dz*o.c-o.front;
    if(o.side){
      const along=(dx*o.c-dz*o.s-o.door)*o.side+FLIGHT.landing/2;if(v<0||v>=FLIGHT.narrow||along<0||along>=FLIGHT.landing+FLIGHT.tread*(o.n-1))continue;
      return treadTop(o,o.n-1-Math.max(0,1+Math.floor((along-FLIGHT.landing)/FLIGHT.tread)));
    }
    if(v<0||v>=FLIGHT.tread*o.n||Math.abs(dx*o.c-dz*o.s-o.door)>FLIGHT.width/2)continue;
    return treadTop(o,o.n-1-Math.floor(v/FLIGHT.tread));
  }
  return null;
}
layTownSteps(townStep);
export function townObstacles(world){
  placeObstacles(world);
  for(const o of circuitSolids())world.addOBB({...o,minY:-5,maxY:96});
  const {plots,walls}=portTown();
  for(const p of plots)world.addOBB({cx:p.at[0],cz:p.at[1],halfW:p.width/2-.05,halfD:p.depth/2,rotY:p.yaw,minY:-5,maxY:96,tag:'port:house'});
  for(const [[x,z],[u,v]] of walls)world.addOBB({cx:(x+u)/2,cz:(z+v)/2,halfW:Math.hypot(u-x,v-z)/2,halfD:.21,rotY:Math.atan2(z-v,u-x),minY:-5,maxY:96,tag:'port:yard'});
}
