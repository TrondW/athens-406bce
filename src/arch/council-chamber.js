// Inside the newer council house, the chamber of the Five Hundred.
// H. A. Thompson, Hesperia 6 (1937), pp. 142-151 and pls. VI-VIII; Agora XIV
// (1972), pp. 31-34. Page notes: docs/coordination/COUNCIL-EVIDENCE-20261222.md.
// Recorded: beddings for four columns, a rock floor that drains to a point in
// the middle of the east side, and foundations inside the east wall (pp. 145-146),
// which Thompson reads as a passage and the ends of the seating (p. 148). Pl. VIII
// dimensions the columns: 6.04 m apart, 7.04 m from the end walls and 2.30 m
// from the east and west walls. The curved marble seats on that plate are later.
// Inferred by Thompson: timber seats in straight or angled rows facing east.
// CONJECTURE: ten rows and their rise, aisles, column order and height, beams,
// platform, rail, altar and table. A platform, a rail and an altar of the Council
// are named by Antiphon 6.40, Aristophanes, Knights 640 and Xenophon, Hell.
// 2.3.52, without saying which hall they stood in.
// Frame: +x east, +z south, y = 0 at the floor.
import {MeshBuilder,boxC,cylinder,lathe} from './geom.js';
import {ionicCapital} from './orders.js';
import {mulberry32} from '../core/rng.js';

export const chamber={
  inner:{x:7.80,z:10.10},          // faces of the walls
  columns:[[-5.51,-3.02],[-5.51,3.02],[5.51,-3.02],[5.51,3.02]],
  shaft:.312,neck:.262,            // pp. 147: shaft pieces 0.624 m across
  rows:10,pitch:.74,rise:.22,seat:.42,bench:.30,
  front:{x:-.40,z:2.62},wing:5.12, // speaking floor and the ends of the wings
  aisle:1.02,
  rail:{x:5.51,z:2.66,gate:.72,h:.94},
  platform:{x:3.95,z:0,w:1.1,d:1.6,h:.32},
  altar:{x:1.15,z:0,r:.40,h:.80},
  table:{x:3.0,z:-1.55,w:.62,d:1.15,h:.72},
};
const c=chamber;

// Straight benches in each row: one along the west, two along the wings. They
// stop short of the corners, where the bare treads serve as stairs.
export const councilBenches=(()=>{
  const out=[];
  for(let k=0;k<c.rows;k++){
    const d=c.pitch*(k+1)-c.bench/2,y=k*c.rise,x=c.front.x-d,z=c.front.z+d,half=z-c.aisle;
    let spans=[[-half,half]];
    // Leave room for a column that stands in the row.
    for(const [cx,cz] of c.columns)if(Math.abs(cx-x)<c.shaft+c.bench/2)
      spans=spans.flatMap(([a,b])=>cz>a&&cz<b?[[a,cz-.4],[cz+.4,b]]:[[a,b]]);
    for(const [a,b] of spans)if(b-a>.45)out.push({row:k,x,z:(a+b)/2,y,len:b-a,along:'z'});
    const from=x+c.aisle,to=c.wing-.06;
    for(const s of [-1,1])out.push({row:k,x:(from+to)/2,z:s*z,y,len:to-from,along:'x',side:s});
  }
  return out;
})();
export const councilSeats=councilBenches.reduce((n,b)=>n+Math.floor(b.len/.5+1e-6),0);

const wingWalls=[-1,1].flatMap(s=>Array.from({length:c.rows-1},(_,i)=>{
  const k=i+1,z0=c.front.z+k*c.pitch,z1=k===c.rows-1?c.inner.z:z0+c.pitch;
  return {x:c.wing+.17,z:s*(z0+z1)/2,w:.34,d:z1-z0,h:k*c.rise+.10};
}));
const rails=[-1,1].map(s=>({x:c.rail.x,z:s*(c.rail.gate+c.rail.z)/2,d:c.rail.z-c.rail.gate}));

// What a walker cannot enter, in the frame of the hall.
export function chamberColliders(){
  const out=[];
  for(const b of councilBenches){
    const [w,d]=b.along==='z'?[c.bench,b.len]:[b.len,c.bench];
    // Kept under step height as seen from the next row up, so rows can be walked.
    out.push({x:b.x,z:b.z,w:w/2,d:d/2,y0:b.y-.2,y1:b.y+c.seat-.03,tag:'monument:council-bench'});
  }
  for(const w of wingWalls)out.push({x:w.x,z:w.z,w:w.w/2,d:w.d/2,y0:-1,y1:w.h+.9,tag:'monument:council-seating'});
  for(const r of rails)out.push({x:r.x,z:r.z,w:.05,d:r.d/2,y0:-1,y1:c.rail.h,tag:'monument:council-rail'});
  for(const [x,z] of c.columns)out.push({x,z,radius:c.shaft+.03,y0:-1,y1:7,tag:'monument:council-column'});
  out.push({x:c.altar.x,z:c.altar.z,radius:c.altar.r+.06,y0:-1,y1:c.altar.h,tag:'monument:council-altar'});
  out.push({x:c.table.x,z:c.table.z,w:c.table.w/2,d:c.table.d/2,y0:-1,y1:c.table.h,tag:'monument:council-table'});
  return out;
}

export function chamberMeshes(H){
  const b=Object.fromEntries(['earth','treads','boards','cedar','marble','poros','ash','wax','stucco','red'].map(k=>[k,new MeshBuilder()]));
  const rnd=mulberry32(50004060),tone=(v=.16)=>[0,0,1-v/2+v*rnd(),0];
  const {inner,front,pitch,rise,rows,wing}=c;
  boxC(b.earth,0,.004,0,2*inner.x+.04,.03,2*inner.z+.04);

  // Planks laid end to end along a tread, with a riser board in front.
  const plank=(x,z,len,along,y,face)=>{
    const n=Math.max(1,Math.round(len/3.1)),wide=pitch/3;
    for(let j=0;j<3;j++){
      const cuts=[0,...Array.from({length:n-1},(_,i)=>(i+1+(j%2?.32:-.1)*(.7+.6*rnd()))/n),1];
      for(let i=0;i<n;i++){
        const l=(cuts[i+1]-cuts[i])*len-.006,m=((cuts[i+1]+cuts[i])/2-.5)*len,o=(j-1)*wide;
        boxC(b.treads,x+(along==='z'?o:m),y-.022,z+(along==='z'?m:o),along==='z'?wide-.008:l,.044,along==='z'?l:wide-.008,.004,tone());
      }
    }
    // A dark bed close under the planks closes the seams between them.
    boxC(b.treads,x,y-.030,z,along==='z'?pitch+.004:len,.036,along==='z'?len:pitch+.004,0,[0,0,.42,0]);
    const [fx,fz]=face;
    boxC(b.boards,x+fx*(pitch/2-.012),y-.044-(rise-.044)/2,z+fz*(pitch/2-.012),along==='z'?.024:len,rise-.044,along==='z'?len:.024,0,tone());
  };
  for(let k=1;k<rows;k++){
    const y=k*rise,d=pitch*(k+.5),x=front.x-d,z=front.z+d;
    plank(x,0,2*(z+pitch/2),'z',y,[1,0]);
    for(const s of [-1,1])plank((x+pitch/2+wing)/2,s*z,wing-x-pitch/2,'x',y,[0,-s]);
  }
  // Close the strip between the last tread and the walls.
  const back=front.x-pitch*rows,top=(rows-1)*rise;
  if(back+inner.x>.02)boxC(b.boards,(back-inner.x)/2,top-.022,0,back+inner.x,.044,2*inner.z,0,tone());
  const edge=front.z+pitch*rows;
  for(const s of [-1,1])if(inner.z-edge>.02)boxC(b.boards,(back+wing)/2,top-.022,s*(edge+inner.z)/2,wing-back,.044,inner.z-edge,0,tone());

  for(const {x,z,y,len,along} of councilBenches){
    const put=(m,u,v,h,l,t,w,bevel,aux)=>along==='z'?boxC(m,x+v,h,z+u,w,t,l,bevel,aux):boxC(m,x+u,h,z+v,l,t,w,bevel,aux);
    const n=Math.max(1,Math.round(len/2.6));
    for(let i=0;i<n;i++)for(const v of [-.077,.077])
      put(b.cedar,((i+.5)/n-.5)*len,v,y+c.seat-.024,len/n-.006,.048,.146,.008,tone());
    const legs=Math.max(2,Math.round(len/1.35)+1);
    for(let i=0;i<legs;i++){
      const u=(i/(legs-1)-.5)*(len-.24);
      put(b.boards,u,0,y+(c.seat-.048)/2,.06,c.seat-.048,.25,.005,tone());
    }
    // A long stretcher keeps the legs upright.
    put(b.boards,0,0,y+.16,len-.24,.07,.035,.004,tone());
  }
  // The low walls that hold the ends of the wings step up with the rows.
  for(const w of wingWalls){
    boxC(b.poros,w.x,w.h/2-.04,w.z,w.w-.012,w.h-.08,w.d-.004,.004,[0,0,.86+.2*rnd(),0]);
    boxC(b.poros,w.x,w.h-.02,w.z,w.w+.05,.12,w.d-.004,.008,[0,0,.98+.1*rnd(),0]);
  }

  // Lime plaster over the stone, with a red line at the foot, as in the Tholos.
  const skin=(x,z,w,d)=>{boxC(b.stucco,x,.94,z,w,1.56,d);boxC(b.red,x,.08,z,w+(w<d?.006:0),.16,d+(w<d?0:.006))};
  for(const s of [-1,1])for(const [a,e] of [[wing-.1,5.36],[7.76,inner.x]])skin((a+e)/2,s*(inner.z-.008),e-a,.03);
  skin(inner.x-.008,0,.03,2*inner.z);
  // Ceiling boards run across the joists, just under the soffit of the roof.
  for(let i=0;i<48;i++)boxC(b.boards,(i-23.5)*2*inner.x/48,H-.189,0,2*inner.x/48-.007,.03,2*inner.z,.004,tone(.3));

  // Four columns carry two long beams, and joists lie across them.
  const beam=.42,joist=.22,under=H-.206-joist-beam;
  for(const [x,z] of c.columns){
    b.marble.push().translate(x,0,z);
    lathe(b.marble,[[c.shaft+.11,-.02],[c.shaft+.11,.10,0,0,true],[c.shaft+.085,.12],[c.shaft+.055,.15],[c.shaft+.06,.185],[c.shaft+.02,.21,0,0,true],[c.shaft,.25]],40);
    const h=under-.17*2*c.shaft-.13;
    const profile=[];for(let i=0;i<=12;i++){const t=i/12;profile.push([c.shaft+(c.neck-c.shaft)*Math.pow(t,1.35),.25+(h-.25)*t])}
    lathe(b.marble,profile,40);
    b.marble.rotateY(Math.PI/2);
    const cap=ionicCapital(b.marble,2*c.shaft,c.neck,h,{detail:.5});
    boxC(b.cedar,x,(h+cap+under)/2,z,.50,Math.max(.02,under-h-cap),.50,.006);
    b.marble.pop();
  }
  for(const x of [-5.51,5.51])for(const [a,e] of [[-inner.z,-3.02],[-3.02,3.02],[3.02,inner.z]])
    boxC(b.cedar,x,under+beam/2,(a+e)/2,.36,beam,e-a-.006,.012,tone());
  for(let i=0;i<17;i++)boxC(b.cedar,0,H-.206-joist/2,(i-8)*1.23,2*inner.x,joist,.17,.008,tone());

  // Rail with a gate, hinged open against its post.
  const {rail}=c;
  for(const r of rails){
    for(const y of [.30,rail.h-.035])boxC(b.cedar,r.x,y,r.z,.07,.07,r.d,.008,tone());
    const n=Math.round(r.d/.17);
    for(let i=0;i<=n;i++){
      const end=i===0||i===n;
      boxC(b.cedar,r.x,rail.h/2,r.z+(i/n-.5)*r.d,end?.10:.035,end?rail.h+.10:rail.h-.08,end?.10:.035,.006,tone());
    }
  }
  // Speaker's platform with one step on the side away from the seats.
  const {platform:p,altar:a,table:t}=c;
  for(let i=0;i<5;i++)boxC(b.treads,p.x+(i-2)*p.w/5,p.h-.022,p.z,p.w/5-.006,.044,p.d,.005,tone());
  boxC(b.boards,p.x,(p.h-.044)/2,p.z,p.w-.06,p.h-.044,p.d-.06,.004,tone());
  boxC(b.treads,p.x+p.w/2+.16,p.h/4,p.z,.32,p.h/2,1.0,.006,tone());
  // Plain round altar of the Council, with ash in its shallow bowl.
  b.poros.push().translate(a.x,0,a.z);
  lathe(b.poros,[[a.r+.05,0],[a.r+.05,.09,0,0,true],[a.r+.01,.12],[a.r-.01,.16],[a.r-.01,a.h-.15],[a.r+.03,a.h-.09,0,0,true],[a.r+.03,a.h,0,0,true],[a.r-.07,a.h,0,0,true],[a.r-.10,a.h-.04],[.001,a.h-.045]],40);
  b.poros.pop();
  b.ash.push().translate(a.x,0,a.z);cylinder(b.ash,a.r-.09,.10,a.h-.042,a.h-.012,24,{capTop:true});b.ash.pop();
  // The secretary's table and stool, with folding wax tablets.
  boxC(b.cedar,t.x,t.h-.02,t.z,t.w,.04,t.d,.006);
  for(const sx of [-1,1])for(const sz of [-1,1])boxC(b.boards,t.x+sx*(t.w/2-.05),(t.h-.04)/2,t.z+sz*(t.d/2-.07),.05,t.h-.04,.05,.005);
  boxC(b.cedar,t.x+.62,.43,t.z,.36,.035,.42,.006);
  for(const sx of [-1,1])for(const sz of [-1,1])boxC(b.boards,t.x+.62+sx*.14,.21,t.z+sz*.16,.04,.42,.04,.004);
  for(const [x,z,yaw] of [[-.06,-.30,.12],[.05,.06,-.2],[-.05,.36,.3]]){
    for(const m of [b.boards,b.wax])m.push().translate(t.x+x,t.h,t.z+z).rotateY(yaw);
    for(const s of [-1,1]){boxC(b.boards,s*.075,.007,0,.145,.014,.20,.002);boxC(b.wax,s*.075,.0145,0,.115,.002,.17)}
    for(const m of [b.boards,b.wax])m.pop();
  }
  return b;
}
