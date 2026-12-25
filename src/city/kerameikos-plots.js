// Kerameikos, conjectural late fifth-century precincts. See scene review.
import {MeshBuilder,boxC} from '../arch/geom.js';
import {Float32BufferAttribute} from 'three/webgpu';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {isV6MonumentExcluded} from './parcel-exclusions.js';
import {mulberry32} from '../core/rng.js';
import {lostSites} from './lost-sites.js';
import {ANCIENT_ROADS,roadWidthAt,isInsideThemistocleanWall} from './athens_master_plan.js';

// Stations along the two roads measured from the country end of the gate.
// The furnishings are interpretive. Keep the entire travelled way clear,
// including the approaches between the court and the first houses.
function street(id){
  const road=ANCIENT_ROADS.find(r=>r.id===id);
  const [[x,z],[u,v]]=road.pts;
  const len=Math.hypot(u-x,v-z),s=(u-x)/len,c=(v-z)/len;
  return {
    along:Math.atan2(s,c),across:Math.atan2(-c,s),
    verge(d,offset){
      const X=x+d*s,Z=z+d*c;
      const w=offset+Math.sign(offset)*roadWidthAt(road,X,Z)/2;
      return [X+c*w,Z-s*w];
    }
  };
}
const dromos=street('demosion_sema'),way=street('panathenaic_way');
function roadside(d,offset,rotY=dromos.along+Math.PI){
  const [x,z]=dromos.verge(d,offset);
  return {x,z,rotY};
}
export const kerameikosFurnishings={
  // Dedicatory columns stand behind the kerb. Both western plinths
  // previously stood on the travelled way, across the cart tracks.
  columns:[
    {x:-725.8,z:-815,h:9.6,rotY:.75,crown:'statue'},
    {x:-698,z:-834,h:9.6,rotY:.75,crown:'tripod'},
    {x:-756.2,z:-845.8,h:9.4,rotY:.75,crown:'tripod'},
    {x:-726,z:-864,h:9.4,rotY:.75,crown:'statue'},
  ],
  benches:[[32,-2.45],[60,-2.45],[92,-2.45],[68,2.45]].map(
    ([d,w])=>[...dromos.verge(d,w),dromos.across]),
  basins:[[43,-2.45],[82,-2.45],[61,2.45]].map(([d,w])=>dromos.verge(d,w)),
  stall:roadside(21,-5.7,dromos.across+Math.PI),
  carts:[roadside(37,-2.8),roadside(82,2.8)],
  herms:[[29,-1.5],[35,1.5],[71,-1.5],[71,1.5]].map(
    ([d,w])=>({pos:way.verge(d,w),rot:way.across+(w<0?Math.PI:0)})),
  jars:way.verge(35,-2.5),
};

export const burialPlots=[
  { cx: -764, cz: -820, w: 11.2, d: 8.6, ry: 0.78, h: 0.84 },
  { cx: -754, cz: -796, w: 11.8, d: 8.2, ry: 0.76, h: 0.82 },
  { cx: -782, cz: -802, w: 10.4, d: 7.8, ry: 0.74, h: 0.78 },
  { cx: -718, cz: -862, w: 12.0, d: 8.8, ry: 0.78, h: 0.88 },
  { cx: -700, cz: -842, w: 11.4, d: 8.2, ry: 0.78, h: 0.84 },
  { cx: -738, cz: -876, w: 10.8, d: 7.6, ry: 0.76, h: 0.76 },
];

// Roadside plots face across the Dromos. Two former generic enclosures
// duplicated these precincts and crossed the centre of the public road.
export const roadsidePlots=[
  {x:-723,z:-809,rotY:2.34,hero:'bull',bullLift:1.05},
  {x:-725.5,z:-796.5,rotY:-2.72,hero:'sphinx',bullLift:0},
  {x:-709,z:-793,rotY:2.34,hero:'sphinx',bullLift:0},
  {x:-707,z:-781.5,rotY:-2.72,hero:'bull',bullLift:.45},
  {x:-751,z:-833,rotY:2.34,hero:'bull',bullLift:.35},
  {x:-754,z:-816,rotY:-2.72,hero:'sphinx',bullLift:0}
];
export const roadsideMarkers=[
  [-689,-808,-.78],[-706,-824,-.78],[-724,-842,-.78],[-742,-860,-.78],
  [-686,-826,-.78],[-704,-844,-.78],[-722,-862,-.78],[-740,-880,-.78]
];

// Both the masonry and the ground exposure field follow these return
// walls. The family court and its 2.8 m entrance remain open to the sky.
function* enclosureWalls(w,d){
  const hw=w/2,hd=d/2;
  yield [0,-hd,w+.54];
  for(const side of [-1,1]){
    yield [side*hw,0,d-.54,true];
    const length=hw+.27-1.4;
    yield [side*(1.4+length/2),hd,length];
  }
}

export function* burialFootprints(){
  for(const {x,z,rotY,sx,sz} of generatedKerameikosPlots())
    yield {cx:x,cz:z,rotY,halfW:3.2*sx,halfD:2.2*sz,exposure:.86,fade:1.04};
  for(const {x,z,rotY} of roadsidePlots)
    yield {cx:x,cz:z,rotY,halfW:3.75,halfD:2.45,exposure:.86,fade:1.04};
  for(const {x,z,rotY} of kerameikosFurnishings.columns)
    yield {cx:x,cz:z,rotY,halfW:1.1,halfD:1.1,fade:1.08};
  for(const {cx,cz,w,d,ry} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry);
    for(const [x,z,length,side] of enclosureWalls(w,d))
      yield {cx:cx+c*x+s*z,cz:cz-s*x+c*z,rotY:ry,
        halfW:side ? .27 : length/2,halfD:side ? length/2 : .27,exposure:.74,fade:1};
  }
}

export function plotGeometry(heightAt){
  const walls=new MeshBuilder(),caps=new MeshBuilder(),bed=new MeshBuilder();
  for(const {cx,cz,w,d,ry,h} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry);
    const ground=(x,z)=>heightAt(cx+c*x+s*z,cz-s*x+c*z);
    for(const m of [walls,caps,bed])m.push().translate(cx,0,cz).rotateY(ry);
    // Tread-height changes follow the slope in half-course increments.
    // Keep individual bed joints level and alternate the header positions.
    const datum=ground(0,0);
    function run(x,z,length,side=false){
      const n=Math.ceil(length/1.3),step=length/n;
      for(let i=0;i<n;i++){
        const q=(i+.5)*step-length/2,u=x+(side?0:q),v=z+(side?q:0);
        const top=datum+h+.17*Math.round((ground(u,v)-datum)/.17);
        const block=(m,y,H,width,depth,offset=0)=>{
          boxC(m,u+(side?0:offset),y,v+(side?offset:0),side?depth:width,H,side?width:depth,.009);
        };
        block(walls,top-.83,1.01,step-.006,.54);
        for(const sign of [-1,1]){
          const f=.5+sign*(i%2?.12:-.12);
          block(walls,top-.163,.326,step*f-.006,.535,sign*step*(1-f)*.5);
        }
        block(caps,top+.063,.129,step-.006,.625);
      }
    }
    for(const args of enclosureWalls(w,d))run(...args);
    // A shallow earth bed follows the actual grade, including the entrance.
    const corner=(i,j)=>{
      const x=(w-.45)*(i/12-.5),z=(d-.45)*(j/10-.5);
      // The doorway keeps its low step.
      if(j===10)return [x,ground(x,z)+.045,z];
      // Keep above the drawn terrain, whose triangles cut the corners.
      let y=-Infinity;for(const a of [-.6,0,.6])for(const b of [-.6,0,.6])y=Math.max(y,ground(x+a,z+b));
      return [x,y+.06,z];
    };
    for(let i=0;i<12;i++)for(let j=0;j<10;j++)
      bed.quadP(corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j));
    // Ease the exposed edge down into the existing ground through the
    // opening. The other three edges disappear into the masonry.
    const toe=i=>{
      const [x]=corner(i,10),z=d/2+.36;
      return [x,ground(x,z)-.03,z];
    };
    for(let i=4;i<8;i++)
      bed.quadP(corner(i,10),toe(i),toe(i+1),corner(i+1,10));
    for(const m of [walls,caps,bed])m.pop();
  }
  return [walls,caps,bed].map(m=>{const g=m.geometry();ensureStoneUV(g);return g;});
}

// Recess the bedding behind the outer faces so narrow joints darken
// without opening a sightline through the base. The backing also keeps
// a solid bearing surface below the centre of the stele and its vessels.
export function burialPlinth(){
  const core=new MeshBuilder(),faces=new MeshBuilder(),rnd=mulberry32(46061);
  boxC(core,0,-.34,0,6.35,1.52,4.35,0,[.85,0,0,0]);
  boxC(core,0,.97,0,5.75,1.22,3.80,0,[.84,0,0,0]);
  boxC(core,0,1.659,0,6.125,.214,4.165,0,[.91,0,0,0]);
  function row(w,d,y,h,n){
    // Alternating lengths and a narrow drafted margin around each
    // face. Use separate end returns to follow the dressed corners.
    let x=-w/2;
    for(let i=0;i<n;i++){
      const next=i===n-1?w/2:w*((i+1)/n-.5)+.26*(rnd()-.5);
      const a=x+.003,b=next-.003,top=y+h-.003,bot=y+.003,z=d/2;
      const lip=.006+.004*rnd();
      const face=[[a+lip,bot+lip,z],[b-lip,bot+lip,z],[b-lip,top-lip,z],[a+lip,top-lip,z]];
      const rear=[[a,bot,z-.032],[b,bot,z-.032],[b,top,z-.032],[a,top,z-.032]];
      const tone=.83+.18*rnd();
      faces.quadP(...face,[tone,0,0,0]);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        faces.quadP(face[j],rear[j],rear[k],face[k],[tone*.82,0,0,0]);
      }
      x=next;
    }
  }
  for(let i=0;i<4;i++){
    faces.push().rotateY(i*Math.PI*.5);
    const side=i%2;
    row(side?4.4:6.4,side?6.4:4.4,-1.10,1.52,side?4:6);
    row(side?3.85:5.8,side?5.8:3.85,.414,.566,side?3:5);
    row(side?3.85:5.8,side?5.8:3.85,.98,.593,side?4:6);
    faces.pop();
  }
  for(let side of [-1,1])for(let i=-1;i<=1;i++)
    boxC(faces,i*2.06,1.66,side*1.055,2.054,.24,2.104,.01,[.92+.13*rnd(),0,0,0]);
  return [core,faces].map(agedStone);
}

/** Three ways of building a family terrace, all of one outline so that solids, gifts and stones fit each:
 * coursed ashlar, fitted many-sided limestone, and plastered brick on a stone foot. All three are known from the
 * Attic roads; which plot had which is our conjecture (B264). */
export const terraceKinds=['ashlar','polygonal','plastered'];
export const terraceKind=({x,z})=>terraceKinds[[0,1,2,0,1,0,2,1][Math.floor((Math.sin(Math.round(x)*12.9898+Math.round(z)*78.233)*.5+.5)*7.999)]];
export function terraceGeometry(kind){
  if(kind==='ashlar')return burialPlinth();
  const core=new MeshBuilder(),faces=new MeshBuilder(),rnd=mulberry32(kind==='polygonal'?7127:9343);
  boxC(core,0,-.34,0,6.33,1.52,4.33,0,[.72,0,0,0]);
  boxC(core,0,.97,0,5.73,1.22,3.78,0,[.72,0,0,0]);
  boxC(core,0,1.659,0,6.1,.214,4.14,0,[.86,0,0,0]);
  // Stones of many sides: every row has slanting joints, and the bed between two rows bends at each of them.
  function fitted(w,d,y0,y1,rows,n){
    const z=d/2,joints=[],bed=[];
    for(let j=0;j<rows;j++){
      const cut=[];for(let i=1;i<n;i++){const at=w*((i+(j%2?.24:-.24))/n-.5)+w/n*.34*(rnd()-.5),lean=.34*w/n*(rnd()-.5);cut.push([at-lean,at+lean])}
      joints.push([[-w/2,-w/2],...cut,[w/2,w/2]]);
    }
    for(let j=0;j<=rows;j++){
      const y=y0+(y1-y0)*j/rows,xs=new Set([-w/2,w/2]);
      if(j)for(const c of joints[j-1])xs.add(c[1]);
      if(j<rows)for(const c of joints[j])xs.add(c[0]);
      bed.push([...xs].sort((a,b)=>a-b).map(x=>[x,y+(j&&j<rows&&Math.abs(x)<w/2-.01?(y1-y0)/rows*.42*(rnd()-.5):0)]));
    }
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const [b0,t0]=joints[j][i],[b1,t1]=joints[j][i+1],E=1e-6;
      const ring=[...bed[j].filter(p=>p[0]>=b0-E&&p[0]<=b1+E),...bed[j+1].filter(p=>p[0]>=t0-E&&p[0]<=t1+E).reverse()];
      const cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cy=ring.reduce((s,p)=>s+p[1],0)/ring.length,tone=[.80+.24*rnd(),0,0,0],dark=[.62,0,0,0];
      const at=(p,k,back)=>[cx+(p[0]-cx)*k,cy+(p[1]-cy)*k,z-back];
      const swell=.002+.004*rnd();
      ring.forEach((p,k)=>{const q=ring[(k+1)%ring.length];
        faces.triP([cx,cy,z],at(p,.90,swell),at(q,.90,swell),tone);
        faces.quadP(at(p,.90,swell),at(p,.985,.034),at(q,.985,.034),at(q,.90,swell),dark)});
    }
  }
  for(let i=0;i<4;i++){
    faces.push().rotateY(i*Math.PI*.5);const side=i%2;
    if(kind==='polygonal'){
      fitted(side?4.4:6.4,side?6.4:4.4,-1.10,.42,2,side?3:5);
      fitted(side?3.85:5.8,side?5.8:3.85,.414,1.573,2,side?4:6);
    }else fitted(side?4.4:6.4,side?6.4:4.4,-1.10,.42,2,side?4:6);
    faces.pop();
  }
  // Brick under lime: soft edges, and a foot that the rain has washed thinner.
  if(kind==='plastered'){
    boxC(faces,0,.56,0,5.76,.30,3.81,.03,[.80,0,0,0]);
    boxC(faces,0,1.135,0,5.80,.876,3.85,.045,[1.03,0,0,0]);
  }
  const slabs=kind==='polygonal'?2:4;
  for(const side of [-1,1])for(let i=0;i<slabs;i++){
    const w=6.17/slabs;boxC(faces,(i+.5)*w-3.085,1.66+.006*(rnd()-.5),side*1.055,w-.008,.24,2.104,.014,[.90+.13*rnd(),0,0,0]);
  }
  return [core,faces].map(agedStone);
}

function agedStone(builder){
  const g=builder.geometry();
  ensureStoneUV(g);
  const {aux,position}=g.attributes,color=new Float32Array(aux.count*3);
  for(let i=0;i<aux.count;i++){
    const y=position.getY(i),k=aux.getX(i);
    const soil=Math.max(0,Math.min(1,(.45-y)*.76));
    color.set([k*(1-.28*soil),k*(1-.38*soil),k*(1-.47*soil)],3*i);
  }
  g.setAttribute('color',new Float32BufferAttribute(color,3));
  g.deleteAttribute('aux');
  return g;
}

export const roadsideAltars=[[-710,-832,-.78],[-728,-852,-.78]];

// Allow space for both the capstones and the full orchard wall segment.
export function touchesBurialPlot(x,z,radius){
  const overlaps=(cx,cz,angle,w,d)=>{
    const c=Math.cos(angle),s=Math.sin(angle),dx=x-cx,dz=z-cz;
    const u=Math.max(0,Math.abs(c*dx-s*dz)-w/2);
    const v=Math.max(0,Math.abs(s*dx+c*dz)-d/2);
    return Math.hypot(u,v)<=radius;
  };
  return burialPlots.some(p=>overlaps(p.cx,p.cz,p.ry,p.w+.65,p.d+.65))||
    roadsidePlots.some(p=>overlaps(p.x,p.z,p.rotY,7.5,4.9))||
    kerameikosFurnishings.columns.some(p=>overlaps(p.x,p.z,p.rotY,2.2,2.2))||
    touchesGeneratedPlot(x,z,radius);
}

// Fit the lower rows between the family enclosures, state monuments,
// roadside furnishings and the two river crossings. Keyed by rounded
// original centre so the rest of the seeded cemetery stays undisturbed.
const fittedPlots=new Map([
  ['-692,-773',[-704,-772]],['-701,-765',[-711,-774]],
  ['-697,-782',[-715,-780]],['-706,-786',[-721,-784]],
  ['-679,-800',[-679,-799.2]],['-711,-794',[-727,-788]],
  ['-685,-807',[-687.7,-811]],
  ['-692,-813',[-691.9,-816.9]],['-720,-799',[-718.9,-799.9]],
  ['-726,-806',[-726.7,-805.6]],['-732,-800',[-732.9,-801.1]],
  ['-731,-815',[-731.2,-814.4]],['-712,-833',[-711.8,-836.1]],
  ['-700,-845',[-695.5,-849.5]],['-743,-829',[-745.6,-827]],
  ['-723,-849',[-722.1,-848.6]],['-719,-853',[-717.6,-851.5]],
  ['-750,-836',[-753.8,-840.9]],['-759,-826',[-758.6,-826.7]],
  ['-732,-853',[-730.8,-855.3]],['-740,-885',[-738,-887.9]],
  ['-1036,-881',[-1036,-882.9]],
  ['-735,-722',[-790,-749]],['-752,-730',[-750,-735]],
  // Clear the principal channel north of the early Sacred Way.
  ['-725,-744',[-719,-762]],['-741,-730',[-727,-767,Math.PI]],
  ['-733,-750',[-734,-774]],['-790,-785',[-778,-793]],['-800,-786',[-817,-788]],['-814,-801',[-816,-798]],
]);

// Keep deterministic draws and scale indices independent of adjustments
// to individual plots. Vegetation and render batches use the same poses.
export function generateCemetery(){
  const rnd=mulberry32(4060399);

  const dromos = ANCIENT_ROADS.find((r) => r.id === 'demosion_sema');
  const sacred = ANCIENT_ROADS.find((r) => r.id === 'sacred_way');
  const spots = [];

  for (const road of [dromos, sacred]) {
    if (!road) continue;
    for (let i = 0; i < road.pts.length - 1; i++) {
      const [x0, z0] = road.pts[i], [x1, z1] = road.pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      const rx = -dz, rz = dx;
      const steps = Math.floor(len / 9.2);
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
        if (isInsideThemistocleanWall(bx, bz)) continue;
        for (const side of [-1, 1]) {
          // Front monumental row hugging the Sacred Way & Demosion Sema + second terraced cemetery row behind
          for (const row of [0, 1]) {
            if (row === 1 && rnd() < 0.35) continue;
            const dist = road.width * 0.5 + (row === 0 ? 4.2 + rnd() * 5.2 : 12.5 + rnd() * 14.0);
            const tx = bx + rx * dist * side;
            const tz = bz + rz * dist * side;
            if (isV6MonumentExcluded(tx, tz, 2.0)) continue;
            spots.push({
              x: tx,
              z: tz,
              rotY: -Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.14,
              isNaiskos: rnd() < 0.36,
              tall: rnd() > 0.40,
              hasLekythos: rnd() > 0.25,
              hasLoutrophoros: rnd() > 0.45,
            });
          }
        }
      }
    }
  }

  spots.forEach((s,i)=>{
    s.sx=.78+(i%3)*.24;
    s.sz=.78+(i%2)*.28;
    s.sy=.85+((i*7)%3)*.16;
    const plot=fittedPlots.get(Math.round(s.x)+','+Math.round(s.z));
    if(plot){
      [s.x,s.z]=plot;
      s.rotY+=plot[2]??0;
    }
  });
  // The public graves and the ancestors' ground take no private tomb.
  const open=lostSites.filter(s=>s.at).map(({at:[x,z,yaw],w,d})=>({x,z,s:Math.sin(yaw),c:Math.cos(yaw),w:w+4,d:d+3}));
  const free=({x,z})=>!open.some(o=>{const u=x-o.x,v=z-o.z;return Math.abs(u*o.c-v*o.s)<o.w&&Math.abs(u*o.s+v*o.c)<o.d});
  // The rubble beside the enclosures continues the same random stream.
  return {spots:spots.filter(free),rnd};
}

/** How high a plinth sits: on the visible ground at its centre and ends, with
 * the upper reveal kept on the uphill side. Drawing and solids share it. */
export function burialSeat({x,z,rotY,sx,sy,sz},ground){
  const c=Math.cos(rotY),s=Math.sin(rotY);let y=ground(x,z);
  for(const u of [-3.2*sx,0,3.2*sx])for(const v of [-2.2*sz,0,2.2*sz])y=Math.max(y,ground(x+c*u+s*v,z-s*u+c*v)-.32*sy);
  return y;
}

/** Is a person of radius r, standing at a place, in the masonry of a grave? */
export function graveFinder(ground){
  const cells=new Map(),key=(i,j)=>i*8192+j;
  for(const b of burialSolids(ground)){
    const e=Math.hypot(b.halfW,b.halfD)+1;
    for(let i=Math.floor((b.x-e)/8);i<=Math.floor((b.x+e)/8);i++)for(let j=Math.floor((b.z-e)/8);j<=Math.floor((b.z+e)/8);j++)
      (cells.get(key(i,j))??cells.set(key(i,j),[]).get(key(i,j))).push(b);
  }
  return (x,z,r=.34,y=ground(x,z))=>(cells.get(key(Math.floor(x/8),Math.floor(z/8)))??[]).find(b=>{
    if(y+.35>b.maxY||y+1.7<b.minY)return false;
    const c=Math.cos(b.rotY),s=Math.sin(b.rotY),dx=x-b.x,dz=z-b.z;
    return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-b.halfW),Math.max(0,Math.abs(dx*s+dz*c)-b.halfD))<r;
  });
}

/** The masonry of all graves as solid boxes {x,z,rotY,halfW,halfD,minY,maxY}. */
export function* burialSolids(ground){
  for(const p of generatedKerameikosPlots()){
    const y=burialSeat(p,ground),at={x:p.x,z:p.z,rotY:p.rotY},top=y+1.76*p.sy;
    // The stepped foot, then the body with its coping, then the stone upon it.
    yield {...at,halfW:3.2*p.sx,halfD:2.2*p.sz,minY:y-1.1*p.sy,maxY:y+.42*p.sy};
    yield {...at,halfW:3.06*p.sx,halfD:2.08*p.sz,minY:y-1.1*p.sy,maxY:top};
    yield {...at,halfW:p.isNaiskos?.85:.45,halfD:p.isNaiskos?.4:.18,minY:top-.1,maxY:top+2.2};
  }
  for(const {x,z,rotY} of roadsidePlots){
    const y=ground(x,z);
    yield {x,z,rotY,halfW:3.75,halfD:2.45,minY:y-2.6,maxY:y+.35};
    yield {x,z,rotY,halfW:3.69,halfD:2.39,minY:y-2.6,maxY:y+1.66};
  }
  for(const {cx,cz,w,d,ry,h} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry),datum=ground(cx,cz);
    for(const [x,z,length,side] of enclosureWalls(w,d)){
      const n=Math.ceil(length/1.3),step=length/n;
      for(let i=0;i<n;i++){
        const q=(i+.5)*step-length/2,u=x+(side?0:q),v=z+(side?q:0),X=cx+c*u+s*v,Z=cz-s*u+c*v;
        const top=datum+h+.17*Math.round((ground(X,Z)-datum)/.17)+.13;
        yield {x:X,z:Z,rotY:ry,halfW:side?.31:step/2,halfD:side?step/2:.31,minY:top-1.6,maxY:top};
      }
    }
  }
}

let generated;
export function generatedKerameikosPlots(){
  return generated??=generateCemetery().spots;
}

export function touchesGeneratedPlot(x,z,radius=0){
  if(x>-650+radius||z>-685+radius)return false;
  return generatedKerameikosPlots().some(p=>{
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx)>5+radius||Math.abs(dz)>5+radius)return false;
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    const u=Math.max(0,Math.abs(dx*c-dz*s)-3.2*p.sx);
    const v=Math.max(0,Math.abs(dx*s+dz*c)-2.2*p.sz);
    return Math.hypot(u,v)<=radius;
  });
}
