// Kerameikos, conjectural late fifth-century precincts. See scene review.
import {MeshBuilder,boxC} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {isV6MonumentExcluded} from './parcel-exclusions.js';
import {mulberry32} from '../core/rng.js';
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

export function plotGeometry(heightAt){
  const walls=new MeshBuilder(),caps=new MeshBuilder(),bed=new MeshBuilder();
  for(const {cx,cz,w,d,ry,h} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry);
    const ground=(x,z)=>heightAt(cx+c*x+s*z,cz-s*x+c*z);
    const hw=w/2,hd=d/2;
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
    run(0,-hd,w+.54);
    for(const side of [-1,1]){
      run(side*hw,0,d-.54,true);
      const length=hw+.27-1.4;
      run(side*(1.4+length/2),hd,length);
    }
    // A shallow earth bed follows the actual grade, including the entrance.
    const corner=(i,j)=>{
      const x=(w-.45)*(i/12-.5),z=(d-.45)*(j/10-.5);
      return [x,ground(x,z)+.045,z];
    };
    for(let i=0;i<12;i++)for(let j=0;j<10;j++)
      bed.quadP(corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j));
    for(const m of [walls,caps,bed])m.pop();
  }
  return [walls,caps,bed].map(m=>{const g=m.geometry();ensureStoneUV(g);return g;});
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
    roadsidePlots.some(p=>overlaps(p.x,p.z,p.rotY,7.5,4.9));
}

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
    // The original first plot crossed the city curtain at the water
    // passage. Place it in the next open interval beyond the river bend.
    // Set the riverside pair of vases back on the verge by the Sacred Way.
    if(Math.hypot(s.x+734.51,s.z+722.13)<.05){s.x=-790;s.z=-749;}
    if(Math.hypot(s.x+751.93,s.z+729.75)<.05){s.x=-750;s.z=-735;}
  });
  // The rubble beside the enclosures continues the same random stream.
  return {spots,rnd};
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
