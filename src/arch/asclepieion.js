// ODAP, South Slope of the Acropolis, p. 2, and YSMA, Peripatos, p. 12.
// The late fifth-century western building had an Ionic porch and four
// rear rooms. Its relation to the healing precinct is uncertain. The bay
// count, door offsets, terrace cut and small east court are conjectural.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

export function asclepieionPlan() {
  const {westPorch, W, D, bearingDeg} = MONUMENTS_406BCE.asclepieion;
  const {enu, columns: n, colH} = westPorch;
  const t = .46, hw = W/2, hd = D/2;
  const division = 1.17, doorW = 1.52, doorH = 2.46, wallH = colH+.57;
  const rise = .15, steps = 3;
  const walls = [], rooms = [];
  function wall(x,z,width,depth) {
    walls.push({x,z,width,depth});
  }
  wall(0,-hd+t/2,W,t);
  for (const sign of [-1,1]) wall(sign*(hw-t/2), t/2, t, D-t);
  const pitch = (W-t)/4;
  for (let i = 0; i < 4; i++) {
    const left = -hw+t/2+i*pitch, right = left+pitch;
    const door = (left+right)/2+.58;
    if (i > 0) wall(left,(-hd+t+division)/2,t,hd-t+division);
    const a = left+t/2, b = right-t/2;
    wall((a+door-doorW/2)/2,division,door-doorW/2-a,t);
    wall((b+door+doorW/2)/2,division,b-door-doorW/2,t);
    rooms.push({x:(left+right)/2, door});
  }
  const columns = Array.from({length:n},(_,i) => ({
    x: (i/(n-1)-.5)*(W-2.16), z: hd-.51,
  }));
  const spring = {x:16.54,z:-3.37,width:2.42,depth:1.13,height:.65};
  const altar = {x:17.56,z:1.24,width:1.5,depth:1.06,height:1.04};
  const enclosure = [
    {x:16.48,z:-4.17,width:7.12,depth:.6,height:1.58},
    {x:19.76,z:-.46,width:.56,depth:6.82,height:1.13},
  ];
  return {W,D,enu,bearingDeg,columns,colH,diameter:.46,wallH,division,doorW,doorH,walls,rooms,
    rise,steps,lift:rise*steps,spring,altar,enclosure};
}

// The DEM averages the cliff and its foot together. Cut a bench under
// this building only, tapering to the unaltered cliff before the summit
// wall at z=56 and to the Peripatos before its centre line at z=86.
// Grade the shared surface once so feet, geometry and shadows agree.
export function cutAsclepieionTerrace(data, n, half) {
  const {westPorch: {enu: [cx,cz], terrace}} = MONUMENTS_406BCE.asclepieion;
  const step = 2*half/(n-1);
  const edge = t => {
    t = Math.max(0,Math.min(1,t));
    return t*t*(3-2*t);
  };
  for (let j = Math.ceil((half+cz-14)/step); j*step-half < cz+10; j++) {
    const z = j*step-half-cz;
    for (let i = Math.ceil((half+cx-26)/step); i*step-half < cx+32; i++) {
      const x = i*step-half-cx;
      const blend = edge((x+26)/7)*edge((32-x)/8)*edge((z+14)/9)*edge((10-z)/2.6);
      const k = i+j*n;
      data[k] += (terrace-data[k])*blend;
    }
  }
}
