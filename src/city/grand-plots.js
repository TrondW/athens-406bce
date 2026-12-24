// The larger houses in Melite, as plain data. Every plan here is OUR CONJECTURE,
// after what is known of large Classical houses: a court with walks on two or
// three sides, a square dining room with its anteroom, one street door.
//
// `at` is the middle of the plot, `yaw` the way its front looks, `w` along the
// street, `d` away from it. Within a house x runs to the right and z towards the
// street, for one who stands in the street before it. Rectangles are
// [x0,z0,x1,z1] between the middles of the walls. Heights count from the floor.
// Only plots with `built` take the place of the planned houses under them.
//
// rank of a room's walls (briefs/GRAND-HOUSES.md): 1 bare, 2 plain with a dark
// foot, 3 dado and fields, 4 the best, with one patterned band, 5 painter's work.

// House B, after Plato, Protagoras 314c-316a: a porter by the door, two walks
// that face each other, a store cleared out for guests. That Kallias lived in
// Melite is said by a scholiast on Aristophanes, Frogs 501, who explains a joke;
// other ancient readers took the line for Herakles of Melite.
import {pictureLevel} from './picture-rooms.js';
const laid=[{top:.012}];

const kallias={
  id:'melite-kallias',letter:'B',at:[-555.6,-437.3],yaw:-.48,w:30,d:28,built:true,enter:true,
  name:'House of Kallias; in Melite, exact spot and plan unknown',
  outer:.50,inner:.36,court:-.16,sill:.02,
  eave:3.74,pitch:.27,
  // name: [rectangle, height of the ceiling, floor, rank]
  rooms:{
    way:     {rect:[-.4,6,3,14],high:3.4,floor:'pebbles',rank:2,colour:'cream'},
    porter:  {rect:[-3,6,-.4,14],high:3.0,floor:'lime',rank:1},
    ante:    {rect:[3,6,8,14],high:3.5,floor:'pebbles',rank:4,colour:'ochre'},
    dining:  {rect:[8,6,15,14],high:4.4,floor:'pebbles',rank:4,colour:'red'},
    small:   {rect:[9,-6,15,0],high:3.4,floor:'pebbles',rank:3,colour:'blue'},
    exedra:  {rect:[9,0,15,6],high:3.6,floor:'pebbles',rank:5,colour:'red'},
    walks:   {rect:[-10,-8.2,9,8],high:3.4,floor:'pebbles',rank:3,colour:'red',less:[[-6.5,-6,5.5,6],[-3,6,9,8]]},
    court:   {rect:[-6.5,-6,5.5,6],floor:'paving',rank:4,open:true},
    guest:   {rect:[-15,1,-10,8],high:3.2,floor:'clay',rank:1},
    store:   {rect:[-15,-6,-10,1],high:3.0,floor:'clay',rank:1},
    cellar:  {rect:[-15,8,-8,14],high:3.0,floor:'clay',rank:1},
    side:    {rect:[-8,8,-3,14],high:3.2,floor:'lime',rank:2,colour:'ochre'},
    bath:    {rect:[-15,-14,-10,-6],high:3.0,floor:'sealed',rank:2,colour:'sealed'},
    kitchen: {rect:[-10,-14,-4,-8.2],high:3.3,floor:'flags',rank:1},
    loom:    {rect:[-4,-14,4,-8.2],high:3.4,floor:'lime',rank:3,colour:'blue'},
    women:   {rect:[4,-14,9,-8.2],high:3.3,floor:'lime',rank:3,colour:'cream'},
    stair:   {rect:[9,-14,15,-6],high:3.3,floor:'clay',rank:1,well:[13.5,-11.6,14.71,-8.44]},
  },
  // Walls by their middle line. The outer four come first.
  walls:[
    [-15,14,15,14],[15,14,15,-14],[15,-14,-15,-14],[-15,-14,-15,14],
    [-10,-14,-10,8],[-15,8,-3,8],[-15,1,-10,1],[-15,-6,-10,-6],[-8,8,-8,14],
    [-3,6,-3,14],[-.4,6,-.4,14],[3,6,3,14],[-3,6,15,6],[8,6,8,14],
    [9,-14,9,6],[9,0,15,0],[9,-6,15,-6],[-10,-8.2,9,-8.2],[-4,-14,-4,-8.2],[4,-14,4,-8.2],
  ],
  // [x, z, width, height of the opening, make]. turn: the way a leaf opens.
  doors:[
    {at:[1.3,14],w:1.90,h:2.65,make:'street'},
    {at:[1.3,6],w:1.90,h:2.60,make:'open'},
    {at:[-.4,11.6],w:.92,h:2.05,make:'leaf',into:'porter'},
    {at:[6.8,6],w:1.24,h:2.30,make:'curtain',into:'ante'},
    {at:[8,9],w:1.34,h:2.40,make:'double',into:'dining'},
    {at:[9,-2.2],w:1.20,h:2.25,make:'double',into:'small'},
    {at:[9,3],w:5.64,h:3.12,make:'columns',into:'exedra',columns:[-.98,.98]},
    {at:[-10,4.6],w:1.10,h:2.15,make:'leaf',into:'guest'},
    {at:[-10,-2.5],w:1.00,h:2.05,make:'leaf',into:'store'},
    {at:[-9,8],w:1.00,h:2.05,make:'leaf',into:'cellar'},
    {at:[-5.5,8],w:1.00,h:2.10,make:'leaf',into:'side'},
    {at:[-10,-10],w:.92,h:2.05,make:'leaf',into:'bath'},
    {at:[-7,-8.2],w:1.10,h:2.15,make:'leaf',into:'kitchen'},
    {at:[0,-8.2],w:1.50,h:2.30,make:'double',into:'loom'},
    {at:[6.5,-8.2],w:1.00,h:2.15,make:'curtain',into:'women'},
    {at:[9,-7.1],w:1.00,h:2.10,make:'shut',into:'stair'},
  ],
  // Windows high under the eaves: [x, z, width, sill, height].
  windows:[
    [-11.6,14,.62,2.12,.62],[-5.5,14,.62,2.12,.62],[5.5,14,.70,2.20,.66],[10.2,14,.74,2.60,.76],[12.8,14,.74,2.60,.76],
    [15,10,.74,2.60,.76],[15,3,.80,2.10,.70],[15,-3,.70,2.10,.70],[15,-10,.60,2.0,.60],
    [-7,-14,.74,2.10,.62],[-2,-14,.80,1.95,.80],[2,-14,.80,1.95,.80],[6.5,-14,.70,1.95,.70],[-12.5,-14,.46,2.2,.46],
    [-15,4.5,.60,2.2,.56],[-15,-2.5,.46,2.3,.42],[-15,11,.46,2.3,.42],
  ],
  // Rows of columns round the court, by the edge of the walk.
  rows:[{from:[-6.5,6],to:[-6.5,-6],n:5},{from:[-6.5,-6],to:[5.5,-6],n:5},{from:[5.5,-6],to:[5.5,6],n:5,close:true},{from:[-6.5,6],to:[-3,6],n:1,close:true}],
  column:{height:2.86,diameter:.36},
  // The dining room stands higher; an upper storey lies over the back.
  raised:[{rect:[8,6,15,14],top:5.30,eave:5.28}],
  upper:{rect:[4,-14,15,-8.2],floor:3.62,top:6.36,eave:6.34,
    windows:[[5.6,-8.2,.78,4.75,1.0],[7.9,-8.2,.78,4.75,1.0],[11,-8.2,.78,4.75,1.0],[13.4,-8.2,.78,4.75,1.0],[4,-11.1,.72,5.05,.8],[15,-11.1,.72,5.05,.8],[7,-14,.62,5.05,.75],[12,-14,.62,5.05,.75]]},
  altar:[-2.6,1.5],well:[3.55,-3.7,.47],
  // Inner edge of the kerb before the house: z at x=0, and its slant.
  kerb:[15.66,-.1148],
};

// Awaiting their turn. Room plans are in reports/houses.md.
export const grandPlots=[kallias,
  {id:'melite-themistokles',letter:'A',at:[-674.2,-408.7],yaw:-2.01,w:22,d:20,name:'House of Themistokles, by tradition'},
  {id:'melite-planted-court',letter:'C',at:[-662.2,-432.7],yaw:1.13,w:26,d:24,enter:true},
  {id:'melite-long-view',letter:'D',at:[-628.8,-425.9],yaw:-1.92,w:20,d:30},
  {id:'melite-horses',letter:'E',at:[-633.5,-462.3],yaw:-.45,w:26,d:22},
  {id:'melite-shops',letter:'F',at:[-708,-460],yaw:2.72,w:22,d:20,enter:true},
  {id:'melite-two-courts',letter:'G',at:[-602.1,-399.1],yaw:-1.87,w:24,d:20},
];
export const standingPlots=grandPlots.filter(p=>p.built);

export const grandPoint=(p,x,z)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [p.at[0]+x*c+z*s,p.at[1]-x*s+z*c]};
export const grandLocal=(p,x,z)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw),a=x-p.at[0],b=z-p.at[1];return [a*c-b*s,a*s+b*c]};
const within=([l,t,r,b],x,z)=>x>=l&&x<=r&&z>=t&&z<=b;
// The room a point lies in. Walks yield the ground that belongs to others.
export function grandRoom(p,x,z){
  for(const [name,r] of Object.entries(p.rooms))if(within(r.rect,x,z)&&!r.less?.some(q=>within(q,x,z)))return name;
  return null;
}
// The floor of the house stands a step above the highest ground at its door.
const levels=new WeakMap();
export function grandLevel(p,ground){
  if(!levels.has(ground))levels.set(ground,new Map());
  const known=levels.get(ground);
  if(!known.has(p)){
    const [x,z]=p.doors[0].at;
    known.set(p,Math.max(...[-1,0,1].map(k=>ground(...grandPoint(p,x+k,z+.7))))+.19);
  }
  return known.get(p);
}
// The strip of street that belongs to the front, up to the kerb.
export const forecourt=p=>{const a=p.w/2+.3,z=x=>Math.max(p.d/2+.3,p.kerb[0]+p.kerb[1]*x+.25);return [[-a,p.d/2],[a,p.d/2],[a,z(a)],[-a,z(-a)]].map(q=>grandPoint(p,...q))};
export const outline=(p,pad=0)=>{const a=p.w/2+pad,b=p.d/2+pad;return [[-a,-b],[a,-b],[a,b],[-a,b]].map(q=>grandPoint(p,...q))};
// For the city plan: half sizes, as for the lots of the planner.
export const grandBoxes=standingPlots.map(p=>({x:p.at[0],z:p.at[1],yaw:p.yaw,w:p.w/2+.25,d:p.d/2+.25,id:p.id}));

// The stretches of a wall between its openings, with what stands over a door.
// Each: {a,b,wall,outer} along the middle line, and the openings in order.
export function wallRuns(p){
  return p.walls.map(([x,z,u,v],i)=>{
    const L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L,on=(q)=>Math.abs((q[0]-x)*dz-(q[1]-z)*dx)<.02&&(q[0]-x)*dx+(q[1]-z)*dz>0&&(q[0]-x)*dx+(q[1]-z)*dz<L;
    const along=q=>(q[0]-x)*dx+(q[1]-z)*dz;
    return {i,a:[x,z],b:[u,v],L,dx,dz,outer:i<4,T:i<4?p.outer:p.inner,
      doors:p.doors.filter(d=>on(d.at)).map(d=>({...d,s:along(d.at)})).sort((m,n)=>m.s-n.s),
      windows:p.windows.filter(w=>on(w)).map(([wx,wz,w,sill,h])=>({s:along([wx,wz]),w,sill,h})).sort((m,n)=>m.s-n.s)};
  });
}
// Every wall face a visitor sees indoors, room by room: for the painters.
// {room, rank, colour, high, a, b, n (towards the room), openings: [from the left end a, width, foot, head]}
export function roomFaces(p){
  const out=[];
  for(const run of wallRuns(p)){
    const {a,L,dx,dz,T}=run;
    for(const side of [1,-1]){
      const n=[-dz*side,dx*side],probe=s=>grandRoom(p,a[0]+dx*s+n[0]*(T/2+.12),a[1]+dz*s+n[1]*(T/2+.12));
      // Break where another wall meets this one or the room changes.
      const cuts=[0,L];
      for(const q of p.walls)for(const e of [[q[0],q[1]],[q[2],q[3]]]){const s=(e[0]-a[0])*dx+(e[1]-a[1])*dz;if(Math.abs((e[0]-a[0])*dz-(e[1]-a[1])*dx)<.02&&s>.01&&s<L-.01)cuts.push(s)}
      for(const q of p.walls){const h=q[0]===q[2],mine=Math.abs(dx)<.5;if(h===mine)continue;
        const e=h?[q[0],a[1]]:[a[0],q[1]],s=(e[0]-a[0])*dx+(e[1]-a[1])*dz,lo=h?Math.min(q[1],q[3]):Math.min(q[0],q[2]),hi=h?Math.max(q[1],q[3]):Math.max(q[0],q[2]),t=h?a[1]:a[0];
        if(t>=lo-.01&&t<=hi+.01&&s>.01&&s<L-.01)cuts.push(s)}
      for(const r of Object.values(p.rooms))for(const q of [r.rect,...r.less??[]])for(const e of [[q[0],q[1]],[q[2],q[3]]]){const s=Math.abs(dx)>.5?(e[0]-a[0])*dx:(e[1]-a[1])*dz;if(s>.01&&s<L-.01)cuts.push(s)}
      const at=[...new Set(cuts.map(v=>+v.toFixed(3)))].sort((x,y)=>x-y),spans=[];
      for(let k=0;k+1<at.length;k++){
        const room=probe((at[k]+at[k+1])/2),last=spans.at(-1),meets=s=>p.walls.some((q,j)=>j!==run.i&&crosses(q,a[0]+dx*s+n[0]*(T/2+.05),a[1]+dz*s+n[1]*(T/2+.05),p));
        if(last&&last.room===room&&!meets(at[k]))last.to=at[k+1];else spans.push({room,from:at[k],to:at[k+1]});
      }
      for(const {room,from,to} of spans){
        if(!room)continue;
        const r=p.rooms[room],half=(s,end)=>p.walls.some((q,j)=>j!==run.i&&crosses(q,a[0]+dx*s+n[0]*(T/2+.05),a[1]+dz*s+n[1]*(T/2+.05),p))?(p.walls.findIndex((q,j)=>j!==run.i&&crosses(q,a[0]+dx*s+n[0]*(T/2+.05),a[1]+dz*s+n[1]*(T/2+.05),p))<4?p.outer:p.inner)/2:end;
        const s0=from+half(from,0),s1=to-half(to,0);if(s1-s0<.05)continue;
        const foot=r.open?p.court:0,P=s=>[a[0]+dx*s+n[0]*T/2,a[1]+dz*s+n[1]*T/2];
        const holes=[...run.doors.map(d=>[d.s,d.w,0,d.h]),...run.windows.map(w=>[w.s,w.w,w.sill,w.sill+w.h])].filter(([s])=>s>s0&&s<s1).map(([s,...o])=>[s-s0,...o]);
        const e=[P(s0),P(s1)];
        // Seen from the room, the left end comes first.
        const flip=(e[1][0]-e[0][0])*n[1]-(e[1][1]-e[0][1])*n[0]<0;
        out.push({room,rank:r.rank,colour:r.colour,high:r.high??p.eave,foot,n,length:s1-s0,
          a:flip?e[1]:e[0],b:flip?e[0]:e[1],openings:holes.map(([s,w,lo,hi])=>[flip?s1-s0-s:s,w,lo,hi]).sort((x,y)=>x[0]-y[0])});
      }
    }
  }
  return out;
}
function crosses([x,z,u,v],a,b,p){
  const t=p.outer/2+.01;
  return x===u?Math.abs(a-x)<t&&b>Math.min(z,v)-.02&&b<Math.max(z,v)+.02:Math.abs(b-z)<t&&a>Math.min(x,u)-.02&&a<Math.max(x,u)+.02;
}

// Where feet stand, in the world; null outside the walls.
export function grandFloor(x,z,ground){
  for(const p of standingPlots){
    if(Math.abs(x-p.at[0])+Math.abs(z-p.at[1])>45)continue;
    const [u,v]=grandLocal(p,x,z),a=p.w/2+.25,b=p.d/2+.25,[dx,dz]=p.doors[0].at,half=p.doors[0].w/2;
    // One broad step in the street before the door.
    if(v>b&&v<b+.42&&Math.abs(u-dx)<half+.35)return Math.max(ground(x,z),grandLevel(p,ground)-.10);
    if(Math.abs(u)>a||Math.abs(v)>b)continue;
    const level=grandLevel(p,ground);
    for(const d of p.doors){
      const along=p.walls.some(q=>q[0]===q[2]&&Math.abs(q[0]-d.at[0])<.01&&(d.at[1]-q[1])*(d.at[1]-q[3])<0&&!p.walls.some(w=>w[1]===w[3]&&Math.abs(w[1]-d.at[1])<.01&&(d.at[0]-w[0])*(d.at[0]-w[2])<0));
      const [s,t]=along?[v-d.at[1],u-d.at[0]]:[u-d.at[0],v-d.at[1]];
      if(d.make!=='columns'&&Math.abs(s)<d.w/2&&Math.abs(t)<p.outer/2)return level+p.sill;
    }
    const name=grandRoom(p,u,v),r=p.rooms[name];
    // A picture floor lies a finger higher, and its border by the couches more.
    return level+(r?.floor==='pebbles'?pictureLevel(p.id+':'+name,laid,u,v)??0:r?.open?p.court:0);
  }
  return null;
}

// Where no tree may stand: so near that its crown would enter a room through
// the wall, or before the street door.
export const grandShade=(x,z)=>standingPlots.some(p=>{
  if(Math.abs(x-p.at[0])+Math.abs(z-p.at[1])>50)return false;
  const [u,v]=grandLocal(p,x,z),a=p.w/2+4.2,b=p.d/2+3;
  return Math.abs(u)<a&&Math.abs(v)<b||v>0&&v<b+4&&Math.abs(u-p.doors[0].at[0])<6.5;
});
