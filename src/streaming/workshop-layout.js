// Metres in the local frame of each workshop. The same fittings drive
// interior batching and collision, even while a room is streamed out.
export const press = {
  z: -.78, pivot: -1.56, weight: 2.16,
  jars: [[-3.48,-3.48,1.14],[-2.47,-3.54,1.02],[-1.62,-3.46,.82],[.86,-3.56,.98],[1.84,-3.41,1.12]],
  table: [-3.47,1.08,1.66,.78,.81],
};
export const atelier = {
  z: -.38, floor: .02, benchWidth: 2.12, benchDepth: .91,
  table: [3.72,-.64,1.58,.78,.81],
};

export function workshopFixtures(spec){
  const oil=spec.archetype==='olive_press';
  const [x,z,w,d,h]=(oil?press:atelier).table;
  const boxes=[[x,z,d,w,h+.4]];
  const circles=[];
  if(oil){
    boxes.push(
      [.48,press.z,4.52,.27,1.69], [press.pivot,press.z,.52,.98,2.22],
      [press.weight,press.z,.92,.54,1.24],
    );
    circles.push([0,press.z,.615,1.23],[0,press.z+.88,.28,.32]);
    for(const [x,z,s] of press.jars)circles.push([x,z,.41*s,1.1*s]);
  }else{
    boxes.push([0,atelier.z,atelier.benchWidth,atelier.benchDepth,1.51],[-1.52,-3.45,2.86,.68,.94]);
    for(const side of [-1,1])for(const end of [-1,1])
      circles.push([side*spec.w*.225,end*spec.d*.21,.22,spec.h]);
  }
  return {boxes,circles};
}

// A low single disc with room for the seated potter to work its rim.
export const wheel = {x:-1.08,z:.52,top:.5,radius:.409,seatOffset:.646};

export const mill = {inset:2, z:.26, yaw:.28, width:1.48, depth:1};
