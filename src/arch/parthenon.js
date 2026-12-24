import { sanctuary as room, plinthTop, plinthFront, pandoraPosition } from './naos.js';
import { templeDistance } from './temple-distance.js';
import { Matrix4 } from 'three';
import { columnGeometry } from './orders.js';
// Temple-local metres, west at -Z. The extra flights bridge the game's
// sloping summit DEM. Their run is an interpretation, not a surveyed feature.
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { summitPoint, summitLocal, westBay } from '../world/parthenon-axis.js';
import { box, hash3, lathe, tube, ellipsoid, MeshBuilder } from './geom.js';
import { rosette, wreath } from './ornament.js';
import { columnAxes, peripteralPlan, peripteralTemple } from './temple.js';

const p = MONUMENTS_406BCE.parthenon;
// A. K. Orlandos, Hesperia Suppl. 8, pp. 260–266. Across 99 pan widths
// every third cover reaches the eave. Each pair of shorter covers shares
// one independent antefix. The two end covers stop at the corner bases.
const panWidth = 68.425 / 99;
const eaves = {
  covers: Array.from({ length: 100 }, (_, i) => {
    const leading = i > 0 && i < 99 && i % 3 === 0;
    return { z: (i - 49.5) * panWidth, w: (leading ? 0.355 : 0.235) / 2,
      h: leading ? 0.136 : 0.115, start: leading ? 0 : 0.75 };
  }),
  // 32 leading and 33 intermediate free-standing palmettes per long side.
  ornaments: Array.from({ length: 65 }, (_, i) => (i - 32) * 1.5 * panWidth),
};
export const parthenon = Object.freeze({
  roles: {
    columns: {cull:'shaft',distant:'parthenon'}, porchColumns: {cull:'shaft'},
    westIonic: {cull:'chamber'}, eastLower: {cull:'chamber'}, eastUpper: {cull:'chamber'},
    dressed: {occluder:'temple',sector:20,sparse:true}, roof: {occluder:'temple',runs:'strip',sparse:true},
    gold: {runs:'strip',sparse:true}, tiles: {runs:'strip'}, timber: {occluder:'solid'},
  },
  name: 'Parthenon', W: p.W, L: p.L, colH: p.colH, order: 'doric', front: 8, side: 17,
  steps: 3, stepH: .51, tread: .70, pitch: 13.5, porch: 6, gild: .85,
  // A wider opening shows Nike as well as Athena from the east steps.
  // The swing is a staging choice. It also sets the collision surface.
  highCella: true, eastSwing:1.412,
  // Plain Doric echinus between the annulets and the square abacus.
  // The Parthenon Capital, part IV, plate V.
  // https://www.e-rara.ch/download/pdf/5163245.pdf#page=30
  decoratedEchinus: false,
  // The pediment tips each carried a large floral marble. Winged figures
  // occupied the four lower corners. The little tile ends belong on the eaves.
  acroteria: 'marblePalmette', corners: 'nike', rakingAntefixes: false, eaves, variant: 'pentelic',
  roofTint: 0xf4eee2, detail: .8, foundation: 9, westDoor: true,
});
// Measures of the building, in English feet as printed:
//   F. C. Penrose, An Investigation of the Principles of Athenian Architecture, 2nd ed., 1888, pp. 12-17.
//   A. H. Smith, Catalogue of Sculpture in the British Museum I, 1892, on the frieze.
// and in metres: R. Carpenter, The Lost Statues of the East Pediment, Hesperia 2, 1933, pp. 6 and 15;
//   W. B. Dinsmoor Jr., Hesperia 43, 1974, pp. 145-146.
const ft=.3048;
function measured(){
  const rough=peripteralPlan(parthenon),{ax}=rough,slope=Math.tan(parthenon.pitch*Math.PI/180);
  // The outer order. Its architrave is 1.113 ft shorter than the upper step of 101.341 ft (p. 17), 4.425 ft high
  // and 5.836 ft thick; frieze 4.417, level cornice 1.951, together 10.793, on the flanks 11.118 with the fillet
  // under the tiles; triglyph 2.766, gutter of the gable 1.430 (p. 17). The level cornice is 104.634 ft long, and
  // the gable rises 6 in 25 from its ends (p. 16). Under the raking cornice stand 3.43 m at the axis (Carpenter,
  // p. 15); it comes out 3 cm thicker than Penrose's 1.174 ft, for ours includes the moulding below it. The shelf
  // is .89-.90 m deep (p. 6). The triglyph over the middle of a corner bay stands off centre, for the metopes
  // of all fronts measure 4.05 to 4.375 ft (p. 17).
  const face=(101.341-1.113)*ft/2,edge=104.634*ft/2,ov=edge-face;
  const outer={fA:face-ax,dA:5.836*ft,hA:4.425*ft,hF:4.417*ft,hG:1.951*ft,ov,tw:2.766*ft,
    hR:(edge*slope-3.43)*Math.cos(Math.atan(slope)),simaH:1.430*ft,set:.895-ov,eaves:(11.118-10.793)*ft,even:true};
  // The Ionic frieze: 69 ft 6 in on the fronts, 191 ft 11 in on the sides, relief up to 2 1/4 in deep. Its ground
  // lies so far behind the face of the wall. The top of its course is 12.074 m over the cella floor and the walls
  // end two courses of .875 m higher (Dinsmoor Jr.); the floor .70 m over the stylobate, 2.291 ft on Penrose.
  // There the slabs of the marble ceiling lie (parthenon-ceiling.js).
  const cut=2.25/12*ft,x=69.5*ft/2+cut,z=(191+11/12)*ft/2+cut;
  const frieze={foot:11.75,top:12.77,cut,set:cut+.012};
  // The porches: architrave 4.840 ft thick over the columns, with the frieze 6.748 ft high (p. 17). Antae 5.033 ft
  // broad in front, 5.023 on the inside, 1.560 on the long side (p. 13).
  const porchBeam=4.840*ft,zPorchF=z-porchBeam/2,porchTop=frieze.top-6.748*ft;
  const anta={w:5.033*ft,d:5.023*ft,strip:1.560*ft};
  // The rooms are wider and longer than the 63.01 by 98.145 and 43.803 ft measured inside (pp. 12-13). They keep
  // their places until they are set right as a whole; so the walls are .7 m thick instead of 3.83 ft, and the
  // porches 1 m less deep.
  const roomX=rough.cw/2-rough.t,roomZ=rough.z1-rough.t,t=x-roomX,z1=roomZ+t;
  return {...rough,cw:2*x,t,z0:-z1,z1,zPorchF,zPorchB:-zPorchF,porchDepth:zPorchF-z1,porchBeam,porchTop,
    pxs:columnAxes(2*(x-porchBeam/2),parthenon.porch),anta,frontAntae:anta.d,backAntae:anta.d,antaCapY:porchTop,
    wallTop:13.645,frieze,outer};
}
export const plan = measured();
// Shared layout for the masonry, fittings and walker's collision surfaces.
export const partitionZ=-7.2;
export const westColumns=[-19.95,-12.16].flatMap(z=>[-3.41,3.41].map(x=>[x,z]));
// Perseus, Athens, Parthenon (aa_62), following Travlos's column
// restoration for both disputed rear corners. Count those corners once.
const sideAxis=6.74, backAxis=-4.53, frontAxis=20.83, bay=(frontAxis-backAxis)/9;
export const eastColumns=[...[-sideAxis,sideAxis].flatMap(x=>Array.from({length:10},(_,i)=>[x,backAxis+bay*i])),
  ...[-sideAxis/2,0,sideAxis/2].map(x=>[x,backAxis])];
// Modelled offsets from the floor bedding. The slight aisle rise and
// joint layout are reconstruction choices, not measured ancient levels.
const pavement=room.pavement, halfBlock=.74, westHalf=.877;
const aisleTop=pavement+.04, westTop=pavement+.016;
const nave=sideAxis-halfBlock, rear=backAxis-halfBlock, end=frontAxis+halfBlock;
export const naveWidth=2*nave;
const innerWidth=plan.cw/2-plan.t-.006,innerLength=plan.z1-plan.t-.004;
function roomLevel(x,z) {
  if(z>partitionZ){
    if(z<=end && (Math.abs(x)>=nave || z<=backAxis+halfBlock))return aisleTop;
  }else if(westColumns.some(([a,b])=>Math.abs(x-a)<westHalf && Math.abs(z-b)<westHalf))return westTop;
  return pavement;
}
export const coffers=[[-.72,-8.9,1.19],[.64,-8.9,1.33],[-3.95,-9.3,1.8],[4.15,-9.2,1.98]];
const rise = .18, tread = .39, lip = p.L / 2;
const cheekOffset=.205,capHalfWidth=.224,capBed=.115,capHeight=.26;
const podiumDepth=2.25,faceProjection=.145,podiumTop=-parthenon.stepH*parthenon.steps;

// Same centre, four midpoints and corners as the render footprint.
export function parthenonBase(terrain){
  let top=terrain(...p.enu)+1.55;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    top=Math.max(top,terrain(...summitPoint((p.W+4)*i,(p.L+4)*j))+.45);
  }
  return top;
}

// Side faces of the stair bed rise several metres above the west court.
// Use continuous planes to avoid snagging the walker at each riser.
export function* parthenonEdges(terrain){
  const base=parthenonBase(terrain);
  const projection=podiumDepth+faceProjection;
  yield {x:0,z:0,w:p.W/2+projection,d:lip+projection,low:base+podiumTop-parthenon.foundation,
    high:base+podiumTop,tag:'podium'};
  for(const {axis,sign,rows,half,bottom} of approaches(base,terrain).flights){
    for(const side of [-1,1]){
      const x=axis+side*(half+cheekOffset);
      const last=rows.findLastIndex((y,i)=>{
        const z=sign*(lip+tread*(i+.5));
        return base+y+capHeight>terrain(...summitPoint(x,z))+.2;
      });
      if(last<0)continue;
      const d=(last+1)*tread/2;
      yield {x,z:sign*(lip+d),w:capHalfWidth,d,low:base+bottom,high:base+rows[0]+capHeight,tag:'stair-side'};
    }
  }
}

export function approaches(base, heightAt) {
  const flights = [-1,1].map(sign => {
    const axis = sign<0 ? westBay : 0, half = sign<0 ? 1.94 : 4.2;
    const rows = [];
    let bottom = podiumTop;
    for (let i=0; i<96; i++) {
      const y = -rise*(i+1);
      const z = sign*(lip+tread*(i+1));
      rows.push(y);
      for(let k=-4; k<=4; k++) bottom = Math.min(bottom, heightAt(...summitPoint(axis+k*half/4,z))-base);
      if (y < bottom-.24) return { sign, axis, half, rows, bottom:bottom-.65 };
    }
    throw Error('Parthenon flight did not meet grade');
  });
  return {base,flights};
}

// Use the very same tread edges underfoot. Bypass the low street sampler's
// vertical cutoff over the deep west retaining wall and under the portico.
export function parthenonFloor(profile, x, z) {
  if (!profile || Math.abs(x-p.enu[0])>58 || Math.abs(z-p.enu[1])>36) return null;
  const [localX,v]=summitLocal(x,z);
  const u=Math.abs(localX), d=Math.abs(v);
  const {axis,half,rows}=profile.flights[v>0?1:0];
  if (Math.abs(localX-axis)<=half && d>=lip) {
    const y = rows[Math.floor((d-lip)/tread)];
    return y===undefined ? null : profile.base+y;
  }
  if (u<=innerWidth && d<=innerLength) return profile.base+roomLevel(localX,v);
  if (u<=plan.cw/2+.2 && d<=plan.zPorchF+plan.D*.6) return profile.base+plan.floorY;
  if (u<=plan.cw/2+.6 && d<=plan.zPorchF+plan.D*.8) return profile.base+plan.floorY*.5;
  for (let i=0;i<parthenon.steps;i++) {
    if (u<=p.W/2+i*parthenon.tread && d<=lip+i*parthenon.tread) return profile.base-i*parthenon.stepH;
  }
  // The exposed euthynteria continues beyond the lowest marble step.
  if(u<=p.W/2+podiumDepth+faceProjection && d<=lip+podiumDepth+faceProjection)return profile.base+podiumTop;
  return null;
}

export function buildParthenon(profile) {
  const B = peripteralTemple({...parthenon,plan,stylobateDepth:p.W-2*plan.ax});
  const m = B.mb.dressed = new MeshBuilder();
  retainingWall(m);
  stylobate(m);
  porchPaving(m);

  for (const {sign,axis,half,rows,bottom} of profile.flights) {
    m.push();
    m.translate(axis,0,0);
    if (sign<0) m.rotateY(Math.PI);
    // Continuous bed behind alternating dressed stones. Stagger joints and
    // stop the first riser at the actual edge of the stylobate.
    rows.forEach((y,i) => {
      const z=lip+i*tread;
      // Lap the beds below the coping but stay 32 mm behind the riser.
      // A flush face is coplanar with the stone and goes black in Cycles.
      box(m,[-half-.384,bottom,z-.046],[half+.384,y-.036,z+tread-.032],0,[.78,.04,.18,0]);
      let left=-half;
      for (let j=0;left<half;j++) {
        const r=hash3(425,j,i);
        const right=Math.min(half,left+((i%2 && !j) ? .81 : 1.56+.54*r));
        const end=half-right<.62 ? half : right;
        box(m,[left+.003,y-rise-.012,z-.006],[end-.003,y,z+tread],.012,
          [.11+.13*r,.8,.08,(hash3(j,i,sign*232)-.5)*.081]);
        left=end;
      }
      for (const side of [-1,1]) {
        const x=side*(half+cheekOffset);
        box(m,[x-capHalfWidth,y+capBed,z],[x+capHalfWidth,y+capHeight,z+tread],.016,[.08,.72,.18,0]);
      }
    });
    stairSides(m,rows,half,bottom);
    m.pop();
  }
  // Keep the original floor as bedding below a separate dressed surface.
  // Its vertex grid also carries the short-range shadow bake for the rooms.
  const tiles=B.mb.tiles=new MeshBuilder();
  roomPaving(tiles);
  chambers(B);
  treasury(B);
  return B;
}

// These access flights bridge the game's terrain. Fit three successive
// copings to one horizontal bed, then bond the long stones below in
// alternate courses. Chamfers on full-height riser posts used to catch
// the setting sun as a row of vertical stripes all the way to the soil.
function stairSides(m,rows,half,bottom){
  const perCourse=3, height=perCourse*rise, length=rows.length*tread;
  for(const side of [-1,1]){
    const x=side*(half+cheekOffset);
    for(let j=0,top=rows[0]+capBed;top>bottom;j++,top-=height){
      const low=Math.max(bottom,top-height);
      const first=j*perCourse;
      function stone(a,b,high){
        const r=hash3(j,a,side);
        const face=side*(r-.5)*.006;
        box(m,[x-cheekOffset+face,low,lip+a+.002],[x+cheekOffset+face,high,lip+b-.002],
          .008,[.17,.42,.16,(r-.5)*.13]);
      }
      const end=Math.min(length,first*tread);
      let a=0;
      while(a<end){
        // Half bond. Avoid a thin cut at the foot of a stepped course.
        let b=a+(a===0 && j%2 ? .81 : 1.62);
        if(end-b<.52)b=end;
        stone(a,b,top);
        a=b;
      }
      for(let i=first;i<Math.min(rows.length,first+perCourse);i++){
        stone(i*tread,(i+1)*tread,rows[i]+capBed);
      }
    }
  }
}

// Continue the stylobate across the foot of each drum. The stones are
// flush with their neighbours. Corner blocks turn with the row and are
// shared by both elevations, even at the contracted end bays.
function stylobate(m){
  const {ax,az,D,xs,zs}=plan;
  const half=p.W/2-ax;
  const insideX=ax-half,insideZ=az-half;
  const stone=(x0,z0,x1,z1,bearing)=>{
    const tone=(hash3(x0,z0,246)-.5)*.067;
    const res=bearing?16:8;
    box(m,[x0+.002,-parthenon.stepH,z0+.002],[x1-.002,-.0052,z1-.002],.003,[.08,.46,.04,0]);
    slabTop(m,x0,z0,x1,z1,0,res,res,bearing?D/2:0,tone);
  };
  for(const side of [-1,1]){
    const x=side*ax,z=side*az;
    for(const [i,a] of xs.entries()){
      stone(a-half,z-half,a+half,z+half,true);
      if(i)stone(xs[i-1]+half,z-half,a-half,z+half,false);
    }
    for(let i=1;i<zs.length;i++){
      const a=zs[i];
      stone(x-half,zs[i-1]+half,x+half,a-half,false);
      if(i<zs.length-1)stone(x-half,a-half,x+half,a+half,true);
    }
  }
  paving(m,insideX*2,insideZ*2,0,(x,z)=>x<plan.cw/2+.595 && z<plan.zPorchF+plan.D*.79);
}

// Each inner porch has six Doric supports directly on its own paving.
// The corner blocks run all the way out to the top platform arris.
function porchPaving(m){
  const {pxs,pD,D,floorY,zPorchF,cw,z1}=plan;
  const half=cw/2+.2-pxs.at(-1);
  const rear=zPorchF-D*.6;
  const depth=rear-z1+.2;
  const n=Math.ceil(depth/1.06);
  for(const side of [-1,1]){
    m.push();
    if(side<0)m.rotateY(Math.PI);
    for(const [i,x] of pxs.entries()){
      const a=x-half,b=x+half,z=zPorchF+D*.6;
      const tone=(hash3(x,side,761)-.5)*.066;
      slabTop(m,a,rear,b,z,floorY,16,16,pD/2,tone);
      if(i)slabTop(m,pxs[i-1]+half,rear,a,z,floorY,8,8);
    }
    for(let j=1;j<=n;j++)for(let i=0;i<14;i++){
      const dx=(cw+.4)/14,a=-cw/2-.2+dx*i;
      slabTop(m,a,rear-depth*j/n,a+dx,rear-depth*(j-1)/n,floorY);
    }
    m.pop();
  }
}

// A fine top grid holds the Blender visibility samples. Keep square corners
// in the bed below, with a shallow rubbed arris at the edge of each stone.
function paving(m, width, length, top, omit) {
  const nx=Math.ceil(width/1.44), nz=Math.ceil(length/1.07);
  const dx=width/nx,dz=length/nz;
  for(let j=0;j<nz;j++) for(let i=0;i<nx+(j%2);i++){
    const x0=Math.max(0,i-(j%2)*.5)*dx-width/2;
    const x1=Math.min(nx,i+1-(j%2)*.5)*dx-width/2;
    const z0=j*dz-length/2,z1=z0+dz;
    if(omit(Math.max(Math.abs(x0),Math.abs(x1)),Math.max(Math.abs(z0),Math.abs(z1))))continue;
    const y=top+.006+hash3(i,j,5)*.0018;
    slabTop(m,x0,z0,x1,z1,y);
  }
}
function slabTop(m,x0,z0,x1,z1,y,nu=8,nv=6,seat=0,tone=0) {
  for(let iz=0;iz<=nv;iz++)for(let ix=0;ix<=nu;ix++){
    const u=ix===0?.001:ix===nu?.999:.012+(ix-1)*.976/(nu-2);
    const v=iz===0?.001:iz===nv?.999:.012+(iz-1)*.976/(nv-2);
    const ex=ix===0?-1:ix===nu?1:0, ez=iz===0?-1:iz===nv?1:0;
    const edge=!!(ex||ez);
    // Keep the contact on the bearing stone. Using its own local centre
    // keeps the joint fixed when the camera and world origin move.
    const gap=seat?Math.max(0,Math.hypot((u-.5)*(x1-x0),(v-.5)*(z1-z0))-seat):1;
    const foot=seat?Math.max(0,1-gap/.148)**2:0;
    const k=m.v(x0+(x1-x0)*u,y-(edge?.005:0),z0+(z1-z0)*v,.26*ex,1,.26*ez,[edge?.38:.02,edge?.8:.3,foot,tone]);
    if(ix&&iz)m.q(k-nu-2,k-1,k,k-nu-1);
  }
}

// Lay a single, unbroken block under each shaft. Fill the intervals with
// independent stones, so the paving never crosses a column footprint.
function roomPaving(m){
  function stone(x0,z0,x1,z1,y,bearing=false){
    if(y>pavement){
      box(m,[x0+.001,plan.floorY+.009,z0+.001],[x1-.001,y-.0052,z1-.001],.002);
    }
    const n=bearing?16:8;
    // Lower Doric drum and the widest part of the Ionic torus respectively.
    // The two spare aux components carry contact and quarry variation to
    // both materials. Leave the Blender transfer mesh and elevations intact.
    const seat=bearing?(y===aisleTop?.545:1.06*(.62+.0625)):0;
    const tone=(hash3(x0,z0,811)-.5)*.085-(bearing?.04:0);
    slabTop(m,x0,z0,x1,z1,y,n,bearing?n:6,seat,tone);
  }
  function fill(x0,z0,x1,z1,y){
    const nx=Math.ceil((x1-x0)/1.52),nz=Math.ceil((z1-z0)/1.25);
    const dx=(x1-x0)/nx,dz=(z1-z0)/nz;
    for(let j=0;j<nz;j++)for(let i=0;i<nx+(j%2);i++){
      const left=x0+dx*Math.max(0,i-(j%2)*.5);
      const right=x0+dx*Math.min(nx,i+1-(j%2)*.5);
      stone(left,z0+j*dz,right,z0+(j+1)*dz,y+(hash3(left,j,5)-.5)*.0018);
    }
  }
  // The west bases are circular Attic mouldings on four bedding slabs.
  let from=-innerLength;
  for(const z of new Set(westColumns.map(p=>p[1]))){
    const lo=z-westHalf,hi=z+westHalf;
    fill(-innerWidth,from,innerWidth,lo,pavement);
    let left=-innerWidth;
    for(const [x,v] of westColumns)if(v===z){
      fill(left,lo,x-westHalf,hi,pavement);
      stone(x-westHalf,lo,x+westHalf,hi,westTop,true);
      left=x+westHalf;
    }
    fill(left,lo,innerWidth,hi,pavement);
    from=hi;
  }
  fill(-innerWidth,from,innerWidth,partitionZ,pavement);
  fill(-innerWidth,partitionZ,innerWidth,rear,aisleTop);
  for(const sign of [-1,1]){
    const x=sign*sideAxis;
    fill(sign<0?-innerWidth:x+halfBlock,rear,sign<0?x-halfBlock:innerWidth,end,aisleTop);
    for(let i=0;i<=9;i++){
      const z=backAxis+i*bay;
      stone(x-halfBlock,z-halfBlock,x+halfBlock,z+halfBlock,aisleTop,true);
      if(i<9)stone(x-halfBlock,z+halfBlock,x+halfBlock,z+bay-halfBlock,aisleTop);
    }
  }
  let left=-nave;
  for(const x of [-sideAxis/2,0,sideAxis/2]){
    stone(left,rear,x-halfBlock,backAxis+halfBlock,aisleTop);
    stone(x-halfBlock,rear,x+halfBlock,backAxis+halfBlock,aisleTop,true);
    left=x+halfBlock;
  }
  stone(left,rear,nave,backAxis+halfBlock,aisleTop);
  fill(-nave,backAxis+halfBlock,nave,end,pavement);
  fill(-innerWidth,end,innerWidth,innerLength,pavement);
}

// Alternate headers along the slope. The game and the light study now use
// one bonded podium instead of two interpenetrating solid foundations.
function retainingWall(m) {
  const x=p.W/2+podiumDepth,z=p.L/2+podiumDepth;
  // A recessed backing keeps daylight out of the joints between courses.
  box(m,[-x+.05,-6.51,-z+.05],[x-.05,-1.54,z-.05],0,[.9,.01,.1,0]);
  for(let face=0;face<4;face++){
    m.push();m.rotateY(face*Math.PI/2);
    const end=(face%2?z:x)+faceProjection+(face%2?-.465:0), depth=face%2?x:z;
    for(let j=0;j<10;j++){
      const y=podiumTop-.49*j, nose=depth+faceProjection;
      let a=-end;
      for(let i=0;a<end;i++){
        const r=hash3(j,i,face);
        const b=(end-a<2.26)?end:a+((!i&&j%2)?.96:1.62+.32*r);
        // Independent of the block's depth. Keep the small change of
        // stone tone constant through the arrises and the returns.
        const tone=(hash3(j+19,i,face+43)-.5)*.144;
        box(m,[a+.003,y-.49,depth-.32],[b-.003,y-.004,nose+.009*r],.013,[.17,.45,.19,tone]);
        a=b;
      }
    }
    m.pop();
  }
}

// YSMA describes a separate four-column west compartment and a two-tier
// east colonnade. The beam sizes, partition station and finishes below are
// an interpretation fitted to the existing game shell.
function chambers(B) {
  const {z0,z1,cw,t,floorY}=plan;
  const hw=cw/2-t, wall=partitionZ, ceiling=10.19;
  const back=B.mb.interior;
  box(back,[-hw,floorY,wall-.48],[hw,room.ceiling+.18,wall+.48],.02,[.25,.05,.2,3.05]);
  box(back,[-hw,ceiling,z0+t],[hw,ceiling+.2,wall-.48],.01,[.18,.15,.3,0]);
  box(back,[-hw,floorY,wall-.72],[hw,1.28,wall-.475],.014,[.22,.3,.1,0]);
  box(B.gold,[-hw,1.26,wall-.735],[hw,1.31,wall-.49],.005,[.11,.5,0,0]);
  const shaft=(label,order,diameter,x,z,base,height)=>{
    const col=columnGeometry({order,diameter,height,detail:.53,footBevel:order==='doric'?.006:0});
    B.addInstance(label,col.geometry,new Matrix4().makeTranslation(x,base,z));
  };
  const beam=ceiling-.45;
  for(const [x,z] of westColumns)shaft('westIonic','ionic',1.06,x,z,westTop,beam-westTop);
  for(const z of new Set(westColumns.map(p=>p[1]))){
    box(B.marble,[-hw,beam,z-.55],[hw,ceiling,z+.55],.03,[.25,.2,.2,0]);
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*2.08;
    box(back,[x-.18,ceiling-.26,z0+t],[x+.18,ceiling,wall-.48],.015,[.13,.25,.3,0]);
  }
  const {lowerTop,upperFoot,upperTop,ceiling:lid}=room;
  const start=wall+.48, beamEnd=z1-t;
  for(const [x,z] of eastColumns){
    shaft('eastLower','doric',1.09,x,z,aisleTop,lowerTop-aisleTop);
    shaft('eastUpper','doric',.73,x,z,upperFoot,upperTop-upperFoot);
  }
  // A second marble return carries the timber crossbeams. Its bottom
  // bears on all 23 upper capitals, including the two corners.
  for(const [y0,y1,r] of [[lowerTop,upperFoot,.54],[upperTop,lid-.326,.44]]){
    for(const x of [-sideAxis,sideAxis]){
      box(B.marble,[x-r,y0,backAxis-r],[x+r,y1,frontAxis+r],.018,[.21,.25,.3,0]);
      for(const h of [y0+.076,y1-.064])
        box(B.gold,[x-r-.009,h-.012,backAxis-r],[x+r+.009,h+.012,frontAxis+r],.004);
    }
    box(B.marble,[-sideAxis+r,y0,backAxis-r],[sideAxis-r,y1,backAxis+r],.018,[.21,.25,.3,0]);
    for(const h of [y0+.076,y1-.064])
      box(B.gold,[-sideAxis+r,h-.012,backAxis+r],[sideAxis-r,h+.012,backAxis+r+.012],.004);
  }
  pedestal(B);
  // Extend the eastern chamber to its own ceiling, above the portico.
  box(back,[-hw,lid,start],[hw,lid+.17,beamEnd],0);
  for(const sign of [-1,1]){
    const x=sign*(hw+.084);
    box(back,[x-.09,12.9,start],[x+.09,lid+.16,beamEnd],0);
  }
  box(back,[-hw,12.9,beamEnd-.005],[hw,lid+.16,beamEnd+.176],0);
  for(let i=-4;i<=4;i++){
    const x=i*2.247;
    box(back,[x-.105,lid-.175,start],[x+.105,lid,beamEnd],.012);
    box(B.gold,[x-.03,lid-.193,start],[x+.03,lid-.174,beamEnd],.004);
  }
  for(let j=0;j<=10;j++){
    const z=backAxis+bay*j;
    box(back,[-hw,lid-.326,z-.145],[hw,lid,z+.145],.015);
    box(B.gold,[-hw,lid-.341,z-.042],[hw,lid-.325,z+.042],.004);
  }
  for(let i=-1;i<=1;i++){
    const y=6.12+i*.18;
    box(i===0?B.bronze:B.gold,[-hw,y-.048,wall+.47],[hw,y+.048,wall+.54],.008);
  }
}

function pedestal(B){
  const {halfWidth:w,centre,halfDepth,pavement}=room;
  const rear=centre-halfDepth, die=room.fieldWidth/2, top=plinthTop;
  const [_,fieldY,face]=pandoraPosition;
  // Three courses, stepped fillets, recessed field. The panels above the
  // lowest bed terminate at the carved die, leaving a continuous ledge.
  const run=(m,x,y,h,front,back,bevel=.008)=>{
    box(m,[-x,y,back],[x,y+h,front],bevel,[.11,.48,.07,0]);
  };
  run(B.marble,w,pavement-.02,.247,plinthFront,rear,.014);
  run(B.marble,w-.048,pavement+.227,.073,plinthFront-.046,rear+.046);
  run(B.marble,die,pavement+.30,.937,face-.016,rear+.155,.011);
  run(B.marble,die+.09,pavement+.30,.119,face+.075,rear+.108);
  run(B.gold,die+.062,pavement+.419,.014,face+.06,rear+.136,.003);
  run(B.bronze,die,fieldY-.375,.75,face,face-.021,.003);
  run(B.gold,die+.036,fieldY+.375,.025,face+.052,rear+.147,.004);
  run(B.marble,die+.060,fieldY+.400,.029,face+.068,rear+.117,.005);
  run(B.marble,w-.132,top-.2,.088,plinthFront-.13,rear+.126);
  run(B.gold,w-.116,top-.112,.023,plinthFront-.11,rear+.1,.004);
  run(B.marble,w-.077,top-.089,.089,plinthFront-.078,rear+.078,.012);
}

// Conjectural furnishings. Light centres are shared by Cycles and WebGPU.
export const westLamps=[[-2.05,2.34,-10.3],[2.05,2.34,-10.3]];
export const eastLamps=[[-4.65,2.34,3.7],[4.65,2.34,3.7]];
export const chamberLamps=[...westLamps,...eastLamps];
function treasury(B){
  // Recessed stone joints catch light from the two lamps. Use a single
  // ornament on the centreline so it is legible from outside the doorway.
  const back=B.mb.interior, hw=plan.cw/2-plan.t;
  const rear=partitionZ-.48;
  for(let j=0;j<14;j++){
    const y=1.31+j*.62;
    const run=hw/6;
    for(let a=-hw-(j%2)*run/2;a<hw-.03;a+=run){
      const z=rear-.054-.012*hash3(j,a,12);
      box(back,[Math.max(a,-hw)+.003,y+.004,z],[Math.min(a+run,hw)-.003,y+.619,rear+.006],
        .009,[.16,.14,.15,3.05]);
    }
  }
  const belt=1.31+7*.62;
  box(B.bronze,[-hw,belt-.175,rear-.115],[hw,belt+.175,rear-.051],.018);
  for(const side of [-1,1]){
    const h=belt+side*.156;
    box(B.gold,[-hw,h-.018,rear-.13],[hw,h+.018,rear-.11],.007);
  }
  for(let i=-11;i<=11;i++){
    B.gold.push(); B.gold.translate(i*.84,belt,rear-.118); B.gold.rotateY(Math.PI);
    rosette(B.gold,.11,8,{detail:'low'}); B.gold.pop();
  }
  B.gold.push();B.gold.translate(0,3.48,rear-.119);B.gold.rotateY(Math.PI);
  wreath(B.gold,.86,{leaves:22}); B.gold.pop();
  const wick=B.mb.wick=new MeshBuilder();
  for(const [x,y,z] of chamberLamps){
    const m=B.bronze;
    m.push();
    m.translate(x,y,z);
    lathe(m,[[.43,-1.87],[.43,-1.81],[.34,-1.79],[.32,-1.75],[.18,-1.7],[.095,-1.62],
      [.055,-.58],[.102,-.53],[.10,-.495],[.07,-.48],[.08,-.40],[.21,-.36],[.33,-.275],
      [.39,-.19],[.42,-.17],[.418,-.139],[.36,-.144],[.22,-.23],[.018,-.25]],28);
    m.pop();
    for(const h of [-1.78,-.5,-.156]){
      const r=h< -1?.36:h<-.3?.105:.423;
      B.gold.push();B.gold.translate(x,y+h,z);
      lathe(B.gold,[[r,-.02],[r+.008,-.01],[r+.008,.013],[r,.02]],28);
      B.gold.pop();
    }
    for(let j=-1;j<=1;j++){
      // Three separate nozzles around the lip. The narrow flame neck
      // bends above the wick while the dark bronze and base stay still.
      const u=x+.176*j, v=z+(j===0?-.145:.038), h=j===0?.176:.11+.04*hash3(j,x,9);
      m.push();m.translate(u,y-.143,v);
      lathe(m,[[.034,-.087],[.028,-.006],[.016,0],[.008,.027]],10);
      m.pop();
      wick.push();wick.translate(u,y-.125,v);wick.rotateZ(.17*hash3(j,33,x)-.085);
      lathe(wick,[[.006,-.018],[.028,.002],[.036,.028],[.031,h*.37],[.015,h*.64],
        [.009,h*.8],[.001,h]],10);
      wick.pop();
    }
  }
  // Timber coffers with raised bronze feet, rims and ring pulls.
  const timber=B.mb.timber=new MeshBuilder();
  for(const [x,z,w] of coffers){
    for(let j=0;j<3;j++){
      box(timber,[x-w/2,.594+j*.191,z-.42],[x+w/2,.78+j*.191,z+.42],.009);
    }
    box(timber,[x-w/2,1.20,z-.42],[x+w/2,1.245,z+.42],.009);
    for(const h of [.58,1.18])box(B.bronze,[x-w/2-.04,h-.042,z-.45],[x+w/2+.04,h+.04,z+.45],.012);
    for(const side of [-1,1]){
      const edge=x+side*(w/2-.126);
      box(B.bronze,[edge-.045,.465,z-.455],[edge+.045,1.24,z+.448],.013);
    }
    box(B.gold,[x-.06,.88,z-.49],[x+.06,1.13,z-.432],.008);
    for(const side of [-1,1]){
      const a=x+side*w*.248;
      tube(B.bronze,(t,p)=>{
        const angle=2*Math.PI*t;
        p[0]=a+.068*Math.sin(angle); p[1]=.891+.072*Math.cos(angle); p[2]=z-.487;
      },.009,16,6);
      for(const h of [.66,.93,1.11]){
        B.gold.push(); B.gold.translate(x+side*(w/2-.126),h,z-.46);
        ellipsoid(B.gold,.019,.019,.015,8,5); B.gold.pop();
      }
      B.gold.push(); B.gold.translate(a,.963,z-.469);
      ellipsoid(B.gold,.028,.026,.034,8,5); B.gold.pop();
    }
  }
}

// There are no side windows or openings in the partition. Each room can
// only be seen through its own end. Keep both sets visible near the divide.
export function chamberVisibility(monuments){
  const get=name=>monuments.getObjectByName('Parthenon:'+name);
  const adjust=templeDistance(get,plan);
  const east=[get('eastLower'),get('eastUpper'),get('east-Athena')].filter(Boolean);
  const basin=get('east-basin');
  const west=[get('westIonic'),get('timber')];
  const base=monuments.userData.parthenon.base;
  return (x,y,z,focalPixels=900)=>{
    const [cross,axis]=summitLocal(x,z);
    adjust(cross,y-base,axis,focalPixels);
    const inWest=axis<partitionZ-1.2, inEast=axis>partitionZ+1.2;
    for(const obj of east)obj.visible=!inWest;
    // Avoid a reflected draw through opaque walls or the ceiling. Leave
    // the opening visible from the porch as the walker enters the nave.
    if(basin)basin.visible=!inWest && y>=base && y<base+room.ceiling &&
      (Math.abs(cross)<plan.cw/2 || axis>plan.z1);
    for(const obj of west)obj.visible=!inEast;
    return Math.abs(cross)<plan.cw/2-plan.t && axis>plan.z0+plan.t && axis<plan.z1-plan.t &&
      y>=base && y<=base+(axis>partitionZ?room.ceiling:10.19);
  };
}
