// Share the stone seats with plants and stranded timber. Station
// distances follow the draped water ribbon, including its bends.
import {ANCIENT_STREAMS,ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {densifyPolyline,distToPolyline2D} from '../city/road-sections.js';
import {agraiAbutment} from '../city/agrai.js';

export function* ilissosBoulders(left=-Infinity,right=Infinity){
  const crossingRoads=ANCIENT_ROADS.filter(road=>!road.interurban);
  const ilissos = ANCIENT_STREAMS.ilissos;
  const iliPts = densifyPolyline(ilissos.pts, 4.8);
  let station=0;
  for (let i = 0; i < iliPts.length - 1; i++) {
    const [bx, bz] = iliPts[i];
    if(i)station+=Math.hypot(bx-iliPts[i-1][0],bz-iliPts[i-1][1]);
    // The 3.65 m abutment shift plus the cluster offsets and
    // half the river width can move a centre up to 12 m in X.
    if(bx<left-12||bx>right+12)continue;
    if(crossingRoads.some(r=>distToPolyline2D(bx,bz,r.pts)<r.width*.5+2))continue;
    const [nx0, nz0] = iliPts[i + 1];
    const len = Math.hypot(nx0 - bx, nz0 - bz) || 1;
    const rx = -(nz0 - bz) / len, rz = (nx0 - bx) / len;
    const tx = (nx0 - bx) / len, tz = (nz0 - bz) / len;
    for (const side of [-1, 1]) {
      const h1 = Math.sin(i * 31.1 + side * 17.3 + bx * 0.13) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 61.7 + side * 9.1 + bz * 0.19) * 43758.5453;
      const r2 = h2 - Math.floor(h2);
      if (r1 < 0.48) continue;
      const nCluster = r1 > 0.74 ? 4 : 2;
      for (let c = 0; c < nCluster; c++) {
        const ch = Math.sin(i * 43.3 + c * 29.7 + side * 11.1) * 43758.5453;
        const rc = ch - Math.floor(ch);
        const off = ilissos.width * 0.5 - 0.10 + (rc - 0.25) * 1.10;
        const alongOff = (c - 1.2) * 0.85 + (r2 - 0.5) * 0.9;
        let px = bx + rx * side * off + tx * alongOff;
        let pz = bz + rz * side * off + tz * alongOff;
        const rad = c === 0 ? (0.40 + r1 * 0.22) : (0.16 + rc * 0.18);
        // Carry the cluster downstream of the stone seat. Its offset
        // from the water and the spacing between stones stay unchanged.
        if (agraiAbutment(px,pz,rad*1.4)) {
          px += 3.65*tx;
          pz += 3.65*tz;
        }
        if(px<left||px>right)continue;
        yield {x:px,z:pz,rad,seed:i*5.1+c*17.3+side*2.9,
          sx:1.05+rc*.58,sy:.44+r1*.28,sz:.80+r2*.48,
          ry:(r1+c*.51)*Math.PI*2,rz:(rc-.5)*.32,
          distance:station+(px-bx)*tx+(pz-bz)*tz,section:Math.floor(i/40)};
      }
    }
  }
}
