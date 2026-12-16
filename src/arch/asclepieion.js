// ODAP, South Slope of the Acropolis, p. 2, and YSMA, Peripatos, p. 12.
// The late fifth-century western building had an Ionic porch and four
// rear rooms. Its relation to the healing precinct is uncertain. The bay
// count, door offsets, terrace cut and small east court are conjectural.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

// Segment endpoints in ENU on the Peripatos centreline. The missing
// length lets visitors cross the gutter and reach the sanctuary gate.
export const healingApproach={
  west:[[-64,85],[-34.6,86-3.6/33]],
  east:[[-27.4,86],[4,86]],
  offset:-3.05,width:.86,height:1.12,
};

export function asclepieionPlan() {
  const {westPorch, W, D, bearingDeg} = MONUMENTS_406BCE.asclepieion;
  const {enu, columns: n, colH} = westPorch;
  const t = .46, hw = W/2, hd = D/2;
  const division = hd-2.83, doorW = 1.52, doorH = 2.46, wallH = colH+.57;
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
    const door = (left+right)/2+.36;
    if (i > 0) wall(left,(-hd+t+division)/2,t,hd-t+division);
    const a = left+t/2, b = right-t/2;
    wall((a+door-doorW/2)/2,division,door-doorW/2-a,t);
    wall((b+door+doorW/2)/2,division,b-door-doorW/2,t);
    rooms.push({x:(left+right)/2, door});
  }
  const columns = Array.from({length:n},(_,i) => ({
    x: (i/(n-1)-.5)*(W-2.16), z: hd-.51,
  }));
  const span=pitch-t, rear=-hd+t, centre=rear+span/2;
  const couches=[],tables=[];
  const emptyBays=[[0,5,6,8],[],[2,3,6,8,9],[0,3,4,6,8,10]];
  // Travlos and Tomlinson propose an eleven-couch arrangement. Fit a
  // complete example in Room II, where the off-centre sill is attested.
  // The other rooms are only partly set out, leaving free floors.
  for(const [r,room] of rooms.entries()){
    room.z=centre;
    const step=(span-.74)/3, side=(span-.66)/2;
    for(let wall=0;wall<4;wall++)for(let bay=0;bay<3;bay++){
      if(wall===2&&bay===1)continue;
      if(emptyBays[r].includes(wall*3+bay))continue;
      const angle=wall*Math.PI/2, c=Math.cos(angle), s=Math.sin(angle);
      const along=(bay-1)*step-.36;
      const distance=wall===2?side-.11:side;
      const x=room.x+c*along-s*distance,z=centre-s*along-c*distance;
      const across=wall%2===1;
      const seat={x,z,angle,room:r,width:across ? .596 : 1.67,depth:across ? 1.67 : .596,height:.685};
      couches.push(seat);
      if(bay===1&&(wall===0||(wall===3&&r===1))){
        tables.push({x:x+s*.732-c*.094,z:z+c*.732+s*.094,angle,
          width:across ? .42 : .71,depth:across ? .71 : .42,height:.48});
      }
    }
  }
  const trapeza = {x:15.56,z:hd-3.80,width:1.18,depth:.65,height:.82};
  const spring = {x:16.54,z:hd-7.25,width:2.42,depth:1.13,height:.65};
  const stand = {x:spring.x+spring.width/2+.314,z:spring.z+.174,width:.582,depth:.61,height:.1235};
  const altar = {x:17.56,z:hd-2.76,width:1.5,depth:1.06,height:1.04};
  const enclosure = [
    {x:16.48,z:hd-8.17,width:7.12,depth:.6,height:1.58},
    {x:19.76,z:hd-4.46,width:.56,depth:6.82,height:1.13},
  ];
  return {W,D,enu,bearingDeg,columns,colH,diameter:.46,wallH,division,doorW,doorH,walls,rooms,
    rise,steps,lift:rise*steps,spring,stand,altar,trapeza,enclosure,span,couches,tables};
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
  for (let j = Math.ceil((half+cz-14)/step); j*step-half < cz+10.72; j++) {
    const z = j*step-half-cz;
    for (let i = Math.ceil((half+cx-26)/step); i*step-half < cx+32; i++) {
      const x = i*step-half-cx;
      const blend = edge((x+26)/7)*edge((32-x)/8)*edge((z+14)/5.3)*edge((10.72-z)/2.6);
      const k = i+j*n;
      data[k] += (terrace-data[k])*blend;
    }
  }
}
