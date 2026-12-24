import {ANCIENT_STREAMS,roadWidthAt} from './athens_master_plan.js';

/** Resample a polyline to dense points spaced at most `stepM` meters apart. */
export function densifyPolyline(pts, stepM = 8.0) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(len / stepM));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);
  return dense;
}

/** Compute minimum distance from (px, pz) to a polyline. */
export function distToPolyline2D(px, pz, pts) {
  let best = Infinity, ox = Infinity, oz = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
    const vx = bx - ax, vz = bz - az;
    const len2 = vx * vx + vz * vz;
    if (len2 < 1e-6) {
      const ex = px - ax, ez = pz - az, d = ex * ex + ez * ez;
      if (d < best) { best = d; ox = ex; oz = ez; }
      continue;
    }
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2));
    const ex = px - (ax + vx * t), ez = pz - (az + vz * t), d = ex * ex + ez * ez;
    if (d < best) { best = d; ox = ex; oz = ez; }
  }
  return Math.hypot(ox, oz);
}

/** True if (x, z) lies inside the narrow Melite Y-fork gore between street_of_marble_workers & west_melite_street (G03!). */
function isInsideMeliteGore(x, z) {
  // Fork apex [-555, -105], extending ~34m SE between [-555,-105]->[-495,-170] and [-555,-105]->[-365,-220]
  const dx = x - (-555), dz = z - (-105);
  const d = Math.hypot(dx, dz);
  if (d > 35.5) return false;
  if (d < 4.5) return true;
  // Direction vectors along the two diverging arms from [-555, -105]
  // Arm A (marble_workers): (60, -65) -> unit (0.6783, -0.7348)
  // Arm B (west_melite):   (190, -115) -> unit (0.8555, -0.5178)
  const ux = dx / d, uz = dz / d;
  // Point is between Arm A and Arm B (with small angular pad) if cross(A, u) >= -0.08 and cross(u, B) >= -0.08
  const crossAU = 0.6783 * uz - (-0.7348) * ux;
  const crossUB = ux * (-0.5178) - uz * 0.8555;
  return crossAU >= -0.06 && crossUB >= -0.06;
}

/**
 * Split a polyline into clean sub-polylines excluding points that fall inside crossing roads
 * (within `road.width * 0.5 + extraPad`) or the fused Melite Y-gore, so curbs & verges NEVER slice across streets!
 */
export function splitPolylineExcludingRoads(pts, exclRoads, extraPad = 1.4, stepM = 3.5, excludeMeliteGore = false) {
  const dense = densifyPolyline(pts, stepM);
  const runs = [];
  let cur = [];
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    let blocked = excludeMeliteGore && isInsideMeliteGore(x, z);
    if (!blocked) {
      for (let r = 0; r < exclRoads.length; r++) {
        const er = exclRoads[r];
        if (distToPolyline2D(x, z, er.pts) < roadWidthAt(er,x,z) * 0.5 + extraPad) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) {
      if (cur.length >= 2) runs.push(cur);
      cur = [];
    } else {
      cur.push([x, z]);
    }
  }
  if (cur.length >= 2) runs.push(cur);
  return runs;
}

// At a short, tight bend two adjacent cross sections can cross at
// their outer tips. Turn the bearings towards one another only where
// the offset edge would double back. Keep both centreline points and
// the complete surveyed widths, including the buried road skirts.
export function fitStreetBends(rows,road,reach,both=false){
  if(!road||!['street_of_marble_workers','peripatos','street_of_tripods'].includes(road.id))return rows;
  const normals=rows.map((p,i)=>{
    const [a,b]=rows[i-1]??p,[x,z]=rows[i+1]??p;
    const length=Math.hypot(x-a,z-b)||1;
    return [(b-z)/length,(x-a)/length];
  });
  for(let pass=0;pass<6;pass++){
    let done=true;
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],dx=b[0]-a[0],dz=b[1]-a[1];
      const [u,v]=normals[i-1],[x,z]=normals[i];
      const advance=Math.min(dx*v-dz*u,dx*z-dz*x);
      const turn=reach*(u*z-v*x);
      if(advance>(both?Math.abs(turn):turn)+.025)continue;
      // Leave the outside verge unchanged. Blending the bearings
      // of the inner pair opens up the shorter side of the bend.
      const blend=Math.min(.4,Math.max(.06,.5*(1-(advance-.07)/(Math.abs(turn)+.001))));
      for(const j of [i-1,i]){
        const [rx,rz]=normals[j];
        const ax=rx+blend*(u+x-2*rx),az=rz+blend*(v+z-2*rz);
        const scale=1/Math.hypot(ax,az);
        normals[j]=[ax*scale,az*scale];
        rows[j]=[rows[j][0],rows[j][1],rows[j][2],...normals[j]];
      }
      done=false;
    }
    if(done)break;
  }
  return rows;
}

// Public courts and cart tracks are drawn in addition to the main road
// network. Keep their widths, banks and openings available to planting
// as well. The beaten-earth Agora courts retain their mature shade.
// `soil`: worn into the ground itself (src/world/civic-ground.js) and not drawn
// as a strip, since it passes over the terraces of the south side.
// `soil`: no mesh of its own. The ground shows the wear, and turf beside it.
export const earthWalkways=[
  {pts:[[-396,-502],[-402,-450],[-408,-402],[-408,-354],[-402,-318]],width:11.5,shade:true,soil:true},
  {pts:[[-386,-508],[-378,-482],[-370,-456]],width:22,shade:true,soil:true},
  {pts:[[-396,-312],[-348,-301],[-295,-295],[-254,-292]],width:9,shade:true,soil:true},
  {pts:[[-356,-528],[-318,-520],[-286,-494]],width:8.5,shade:true,soil:true},
  {pts:[[-706,-802],[-746,-826],[-784,-854],[-822,-882]],width:5.8},
  {pts:[[-742,-748],[-768,-772],[-794,-798],[-820,-822]],width:4.8},
  {pts:[[-688,-804],[-654,-818],[-612,-834],[-568,-854]],width:5.6},
  {pts:[[-726,-826],[-752,-812],[-776,-800]],width:3.8},
];

export const dipylon={pts:[[-708,-792],[-680,-760],[-652,-732]],width:14};
export const cemetery={pts:[[-755,-710],[-718,-746],[-692,-774]],width:8.2};

// The two passages stop at the dressed banks of the Eridanos. Only
// the surviving sections receive paving and a dry planting exclusion.
// A third one, for the Sacred Gate, ran through the city wall 25 m beside the
// gate since the wall was corrected. The Sacred Way itself is the approach (B181).
export const bankAprons=[dipylon,cemetery].flatMap(road=>
  splitPolylineExcludingRoads(road.pts,[ANCIENT_STREAMS.eridanos],road.width*.5+1.25,1)
    .map(pts=>({source:road,pts,width:road.width})));

export const dionysusPassage={pts:[[118,152],[118,188],[118,212]],width:8.5};
export const stoneWalkways=[
  {pts:[[68,178],[108,174],[148,170],[186,166]],width:11.5},
  dionysusPassage,
  ...bankAprons,
];

export const terraceCurbs=[
  {pts:[[66,184],[108,180],[150,176],[188,172]],width:.68},
  {pts:[[68,156],[68,182]],width:.68},
];

// Keep the northeast route on packed earth. Its former narrow stone path
// sat entirely inside the Panathenaic Way, with both kerbs cutting up
// through the wheel tracks where the slope changes.
export const marketPaths=[
  {pts:[[-334,-418],[-352,-432],[-370,-448],[-388,-464]],width:2.6},
  {pts:[[-350,-430],[-358,-448],[-364,-464]],width:2.1},
  {pts:[[-374,-396],[-386,-400],[-396.5,-392]],width:3.3},
];

// Include the exposed part of the tapered edges at grade. Market
// kerbs project 31 cm and the cemetery coping extends 29 cm.
export const promenadeReserves=[
  ...[...earthWalkways,...stoneWalkways].map(w=>({...w,width:w.width+.6})),
  ...terraceCurbs,
  ...marketPaths.map(w=>({...w,width:w.width+.62})),
];
