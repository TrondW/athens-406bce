// Who works and drinks in the walk-in shops of the Street of the Tripods: the
// potter at his wheel, the baker behind his board, the woman who keeps the
// tavern and two guests. They are townspeople like those outside the door
// (living/folk-life.js) and are placed by the fittings in workshop-layout.js.
// Yaw 0 looks along +z of the room, towards the street door.
import {tavern,wheel,worktable} from './workshop-layout.js';
import {HERO_ENTERABLE_BUILDINGS,computeBuildingElevation} from './hero-buildings.js';

/** The groups of one shop in its own frame, metres above its floor. */
export function workshopPeople(spec){
  if(spec.archetype==='pottery_workshop')return [{when:'daylight',people:[{
    // On the stool built with the wheel. A sitter's seat lies 6 cm behind his feet's origin.
    id:'potter-euphronios',x:wheel.x,z:wheel.z-wheel.seatOffset+.06,yaw:.04,act:'wheel',sit:true,
    who:{sex:'men',age:'adult',dress:'tunic',bare:true,cloth:0xa69378,border:0x566470,tall:.96},
  }]}];
  if(spec.archetype==='bakery'){
    // Behind the board, with the room and the door before him.
    const {pose,depth}=worktable(false);
    return [{when:'daylight',people:[{
      id:'baker-kriton',x:pose.x+depth/2+.19,z:pose.z-.03,yaw:pose.ry-Math.PI,act:'knead',things:['dough'],
      who:{sex:'men',age:'adult',dress:'tunic',bare:true,cloth:0xc9bda2,border:0x6e543a,tall:.98},
    }]}];
  }
  if(spec.archetype!=='tavern')return [];
  const bar=.46-spec.d/2+tavern.counterInset,left=tavern.tables[0];
  const keeper={x:-.96,z:bar-.80},guest={x:.66,z:bar+.98};
  const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  // The stool on the street side of the left table, as floorStock() puts it.
  const stool={x:left.tx-.44,z:left.tz+.62},yaw=facing(stool,{x:left.tx-.10,z:left.tz});
  return [{when:'tavern',talk:true,people:[
    {id:'tavern-keeper',...keeper,yaw:facing(keeper,guest),act:'idle',things:['hand-jug'],
      who:{sex:'women',age:'adult',cloth:0xc2b39a,border:0x7a382e,cap:true}},
    {id:'tavern-patron-counter',...guest,yaw:facing(guest,keeper),act:'idle',
      who:{sex:'men',age:'adult',dress:'himation',cloth:0x3a4d5c,border:0xc6b89f}},
  ]},{when:'tavern',people:[
    {id:'tavern-patron-table',x:stool.x+.06*Math.sin(yaw),z:stool.z+.06*Math.cos(yaw),yaw,lift:.012,act:'sit',sit:true,things:['bread'],
      who:{sex:'men',age:'elder',dress:'himation',cloth:0x6b5c3b,border:0xc8baa2,tall:1.04}},
  ]}];
}

/** The same people as posts of the town. */
export function workshopPosts(){
  return HERO_ENTERABLE_BUILDINGS.flatMap(spec=>{
    const groups=workshopPeople(spec);if(!groups.length)return [];
    const {floorY}=computeBuildingElevation(spec),c=Math.cos(spec.rotY),s=Math.sin(spec.rotY);
    return groups.map(({when,talk=false,people})=>{
      const list=people.map(({x,z,yaw,...m})=>({...m,x:spec.x+c*x+s*z,z:spec.z-s*x+c*z,y:floorY,yaw:yaw+spec.rotY,trusted:true}));
      // Named, so the hour alone decides and no dice are thrown.
      return {x:list[0].x,z:list[0].z,when,talk,sure:true,people:list};
    });
  });
}
