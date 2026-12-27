import {andronPlan,andronSeating,sideTable} from './andron.js';
import {board} from './bakery-board.js';

// The foot blocks narrow the clear opening by 60 mm per side. Leave
// room for the turning straps and the small centre gap between leaves.
// The leaf under the hand moves first. The other gathers speed behind
// it. Both angles are functions of one clock, including during a reversal.
// Keep this mapping identical for the visible leaf and the walking capsule.
export function leafProgress(entry,side,t=entry.doorOpenT??0){
  return entry.pushedLeaf===-side?t*t*(1.5-.5*t):t;
}

export const doorway={
  width:2.08,height:2.58,inset:.12,hinge:.142,left:1.50,right:-1.26,halfDepth:.073,
  get leaf(){return this.width*.5-this.hinge-.003},
};

// Use the same cut lines for the masonry, inner plaster and sight lines.
export function frontOpenings(spec){
  const centre=(spec.w+doorway.width)/4;
  return [{x:0,w:doorway.width,sill:0,h:doorway.height},
    ...[-centre,centre].map(x=>({x,w:1.06,sill:2.02,h:1.14}))];
}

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

// Coordinates are relative to the finished lining, 46 cm in from the
// shell. Keep the same reference for the player volume and the furniture.
export const weave = {
  hearth:[-1.35,.78], table:[3.61,.95], stool:[3.42,.24],
  baskets:[[-1.8,.44,.45,.92],[1.68,.72,-.6,.86]],
  chest:[2.65,.68,-.25],
};
export const tavern = {
  hearth:[-1.16,-.22], counterInset:1.88, rack:[.78,1.38],
  benchJar:[3.92,-.78,.78,-.45],
  tables:[
    {tx:-2.14,tz:1.12,ry:.16,tw:.9648,td:.6005,tTopY:.68,kind:'left'},
    {tx:1.94,tz:.90,ry:-.14,tw:.9648,td:.6005,tTopY:.68,kind:'right'},
    {tx:3.26,tz:-1.52,ry:-.06,tw:.92,td:.56,tTopY:.60,kind:'bench'},
  ],
};

// Measured from wooden_table_02 at 85% and the smaller cedar table
// against the bench. Radii include cup handles and the lamp spout.
export function tavernService({tx,tz,ry,tTopY,kind}){
  const c=Math.cos(ry),s=Math.sin(ry);
  const place=(x,z,radius,angle,scale=1)=>({
    x:tx+x*c+z*s,y:tTopY,z:tz-x*s+z*c,radius,angle:ry+angle,scale,
  });
  if(kind==='left')return {
    plate:place(-.028,-.063,.16,.4,.88),
    cup:place(-.324,.144,.136,.65,1.02),
    guest:place(.307,.139,.13,1.1,.96),
    jug:place(-.315,-.131,.081,-.65,.68),
    olives:place(.261,-.136,.089,0),
    lamp:place(.016,.195,.083,-.4),
    fruit:place(.403,-.049,.05,.5,.96),
  };
  if(kind==='right')return {
    plate:place(.022,-.063,.16,-.25,.88),
    cup:place(-.342,.126,.124,1.25,.92),
    guest:place(.322,.143,.122,-.45,.94),
    jug:place(-.322,-.147,.117,.55,.32),
    olives:place(.322,-.134,.09,.6,.44),
    lamp:place(.06,.195,.083,.65),
    fruit:place(-.147,.197,.054,1.1,.96),
  };
  return {
    plate:place(-.006,.076,.154,.76,.84),
    cup:place(-.309,-.127,.128,.45,.95),
    guest:place(.308,-.13,.106,.7,.93),
    jug:place(.291,.133,.104,.55,.28),
    olives:place(-.303,.122,.089,0),
    lamp:place(-.028,-.187,.077,-.4,.92),
  };
}
export const court = {tree:[-3.45,-.45],well:[-1.73,.80],altar:[1.8,.44]};
export const grainBins=[
  {inset:1.48,z:-1.78,scale:.96,ry:.25,open:false},
  {inset:2.08,z:-1.96,scale:.84,ry:-.45,open:true},
];
export const painter = {x:2.02,z:1.08};

// WoodenTable_01 has a wide lip and a narrower apron. Both work cloths
// fold over the long edge facing the aisle. The same footprint stops the
// player at the edge of the top.
export function worktable(pottery){
  const {x,z}=pottery?painter:board;
  const scale=.88,ry=Math.PI/2+(pottery?-.06:.05),height=.84*scale;
  const width=2.75431585*scale,depth=1.00578928*scale;
  const edgeRy=ry-Math.PI,c=Math.cos(edgeRy),s=Math.sin(edgeRy);
  const edge=(along,inset=0)=>({
    x:x+along*c+(depth/2-inset)*s,z:z-along*s+(depth/2-inset)*c,ry:edgeRy,
  });
  return {pose:{x,y:0,z,ry,scale},width,depth,height,edge};
}

// Width, depth and height before rotation, measured in each scan's
// centred frame. The renderer, contact shadows and collisions share the
// positions, including the two stools tucked into the ends of the bar.
const scans={
  wooden_stool_01:[.466,.486,.481],wooden_stool_02:[.758,.525,.52],
  folding_wooden_stool:[.571,.593,.479],wooden_crate_01:[1.079,.537,.458],
  reedTray:[.631,.484,.20],wicker_basket_02:[.658,.483,.383],
  planter_pot_clay:[.505,.5,.42],wooden_bucket_02:[.84,.84,.483],
  potted_plant_02:[.465,.439,.569],ceramic_pot:[.848,.645,.484],
};

export function floorStock(spec){
  const hd=spec.d/2-.46,hw=spec.w/2-.46;
  const items=[];
  const add=(id,x,z,ry,scale=1,y=0)=>{
    const [w,d,h]=scans[id];
    // The second layer of loaves rises above the 20 cm basket rim.
    const top=id==='reedTray'&&spec.archetype==='bakery'?.215:h;
    items.push({id,pose:{x,y,z,ry,scale},w:w*scale,d:d*scale,h:top*scale});
  };
  if(spec.archetype==='andron_courtyard'){
    add('potted_plant_02',-3.21,court.well[1]-.36,.85,.92,.02);
    add('potted_plant_02',3.32,-.35,-1.15,1.24,.02);
    add('potted_plant_02',3.68,.25,1.95,.92,.02);
  }else if(spec.archetype==='bakery'){
    add('wooden_stool_01',board.x-.86,board.z-.38,.92,.96);
    add('reedTray',board.x-.82,board.z+.34,.38);
    add('wooden_crate_01',hw-1,-hd+.62,-.18,.9);
    add('wooden_bucket_02',-hw+.78,-.96,1.15,1.12);
    add('planter_pot_clay',1.65,-hd+.65,.42,.78);
    add('wicker_basket_02',2.32,-hd+.69,.55,.86);
    add('ceramic_pot',mill.inset-spec.w/2+.88,mill.z+1.01,-.50,.74);
  }else if(spec.archetype==='tavern'){
    const bar=-hd+tavern.counterInset;
    add('wooden_stool_01',-1.04,bar+.88,.48,.96);
    add('folding_wooden_stool',1.44,bar+.92,-.38);
    add('reedTray',2.096,bar+.844,-.18,.682);
    const [left,right,bench]=tavern.tables;
    add('wooden_stool_01',left.tx-.44,left.tz+.62,.44,.96);
    add('folding_wooden_stool',left.tx+.46,left.tz+.64,-.25);
    add('wooden_stool_02',-3.26,.76,.34,.92);
    add('wooden_stool_02',right.tx-.48,right.tz+.72,.82,.96);
    add('wooden_stool_01',right.tx-.18,right.tz-.66,-.35,.94);
    add('wooden_stool_02',bench.tx-.196,bench.tz+.74,-.236,.90);
    add('wicker_basket_02',hw-.49,.16,.45,.84);
  }
  return items;
}
export const drying = {x:.88,z:-1.08,yaw:-.19,width:.92,depth:.38,height:.174};
export const slipTray = {x:-.62,z:.057};
export const clayBucket = {x:-.75,z:1.326};

export function firingChamber(spec){
  const kiln=spec.archetype==='pottery_workshop';
  return kiln?{x:spec.w/2-.46-1.38,z:-spec.d/2+.46+1.54,yaw:-.52,r:1.02}:
              {x:-.35,z:-spec.d/2+.46+1.52,yaw:0,r:1.10};
}

// Widths are in the shell coordinate system. The raised curb surrounds
// an open court. Only the dining rooms and weaver have a mosaic platform.
export const portico={
  andron_courtyard:{inset:1.15,depth:3.55,rise:.16,border:.12,nosing:.11},
  weaver_oikia:{inset:1.25,depth:3.10,rise:.14,border:.11,nosing:0},
};
export function isOpenCourt(type){
  return type==='sculptor_atelier'||type==='andron_courtyard'||type==='weaver_oikia';
}
function tread(edge,halfStep){
  const t=Math.max(0,Math.min(1,.5+.5*edge/halfStep));
  return t*t*(3-2*t);
}

// Smooth the camera's ground target across a foot length at each riser.
// Landing and room agree on both sides of the doorway even where the
// approach stairs run parallel to the facade.
export function interiorRise(spec,x,z,doorW){
  const {archetype:type,w,d}=spec;
  const ax=Math.abs(x),az=Math.abs(z);
  const sill=.024*tread(Math.min(.24-Math.abs(z-d*.5+.04),doorW*.5+.03-ax),.106);
  if(!isOpenCourt(type))return sill;
  const paving=.02*tread(Math.min(w*.5-.294-ax,d*.5-.294-az),.106);
  const dx=ax-w*.225,dz=az-d*.21;
  const rim=Math.min(.28-Math.min(Math.abs(dx),Math.abs(dz)),.29-Math.max(dx,dz));
  const curb=.02+.12*tread(rim,.151);
  let rise=Math.max(paving,sill,rim>-.151?curb:0);
  const deck=portico[type];
  if(deck){
    const half=(w-deck.inset)*.5, distance=z+d*.5-.51;
    const edge=Math.min(half-ax,distance,deck.depth-distance);
    const front=Math.min(half-ax,distance,deck.depth+deck.nosing-distance);
    const platform=.02+(deck.rise-.02)*tread(front,.151);
    if(front>-.151)rise=Math.max(rise,platform+.008*tread(edge-deck.border,.06));
  }
  return rise;
}

export function workshopFixtures(spec){
  const {archetype:type}=spec, hw=spec.w/2-.46,hd=spec.d/2-.46;
  const boxes=[],circles=[];
  for(const {pose:{x,y,z,ry},w,d,h} of floorStock(spec))
    boxes.push([x,z,w,d,y+h,ry]);
  if(isOpenCourt(type)){
    for(const side of [-1,1])for(const end of [-1,1])
      circles.push([side*spec.w*.225,end*spec.d*.21,.22,spec.h]);
  }
  if(type==='andron_courtyard'){
    const a=andronPlan(spec.id),{couches,chest,stool}=andronSeating(spec);
    const {jar:[jarX,jarZ],basket:[bx,bz,yaw,s]}=a.entrance;
    circles.push([...court.tree,.22,.62],[...court.well,.464,.65], [a.lampX,-hd+a.lampDepth,.17,1.96],[jarX,jarZ,.26,1]);
    boxes.push([bx,bz,.658*s,.483*s,.48,yaw]);
    boxes.push([...court.altar,.74,.74,.88],
      [a.tableX,-hd+2.04,1.04,.50,.77,-.06],
      ...couches.map(k=>[k.x,k.z,2.13,.88,1.04,k.ry]),
      [sideTable.x,-hd+sideTable.inset,sideTable.w,sideTable.d,sideTable.height+.168,sideTable.yaw]);
    if(chest){
      const [x,z,w,d,h,yaw]=chest;
      boxes.push([x,z,w+.06,d+.06,h+.168,yaw]);
      boxes.push([stool[0],stool[1],.571,.593,.647,stool[2]]);
    }
    if(!a.rehearsal)boxes.push([-2.62,-hd+.26,1.18,.26,2,.04]);
  }else if(type==='weaver_oikia'){
    const z=-hd+1.18;
    const [x,inset,yaw]=weave.chest;
    boxes.push([0,z,2.86,.235,2.7], [x,-hd+inset,1.02,.56,.69,yaw],
      [...weave.table,1.176,.565,.71,-.35],[...weave.stool,.42,.34,.48,.6]);
    circles.push([...weave.hearth,.49,.32]);
    for(const [x,dz,yaw,s] of weave.baskets)boxes.push([x,z+dz,.658*s,.483*s,.55,yaw]);
  }else if(type==='bakery'||type==='pottery_workshop'){
    const kiln=type==='pottery_workshop';
    const {x,z,yaw,r}=firingChamber(spec);
    boxes.push([x,z,r*(kiln?2.38:2.40),r*2.28,2.5,yaw]);
    // The brick tunnel projects beyond the hearth slab.
    const mouth=r*(kiln?1.14:1.02)+(kiln?.06:0);
    boxes.push([x+mouth*Math.sin(yaw),z+mouth*Math.cos(yaw),kiln?1.37:1.02,kiln?1.32:.73,1.65,yaw]);
    const table=worktable(kiln);
    boxes.push([table.pose.x,table.pose.z,table.width,table.depth,table.height,table.pose.ry]);
    if(kiln){
      circles.push([wheel.x,wheel.z,wheel.radius,wheel.top+.35],
        [slipTray.x,slipTray.z,.139,.32],[clayBucket.x,clayBucket.z,.162,.43],
        [wheel.x-.86,wheel.z+.34,.23,.47],[-hw+.76,-.52,.39,1.05],[-2.95,-hd+.62,.37,.98]);
      boxes.push([wheel.x,wheel.z-wheel.seatOffset,.42,.34,.41],[.62,-hd+1.08,1.36,.62,1.14,.10],
        [drying.x,drying.z,drying.width,drying.depth,drying.height+.26,drying.yaw],
        [-hw+1.12,-2.08,.92,.48,.99,.22]);
    }else{
      boxes.push([mill.inset-spec.w/2,mill.z,mill.width,mill.depth,1.24,mill.yaw]);
      circles.push([-hw+.72,-1.85,.4,1.07],[mill.inset-spec.w/2+.92,mill.z+.42,.25,.36]);
      for(const {inset,z,scale,open} of grainBins)
        circles.push([-hw+inset,z,.33*scale,(open?.625:.81)*scale]);
    }
  }else if(type==='tavern'){
    circles.push([...tavern.hearth,.55,.86],[-hw+.88,-hd+2.68,.34,.94],[hw-.74,-hd+.56,.35,.96]);
    const [jx,jz,h]=tavern.benchJar;
    circles.push([jx,jz,.21,h]);
    boxes.push([0,-hd+tavern.counterInset,5.04,.98,1.08],[hw-.34,-1.68,.68,2.68,.52],
      [-hw+tavern.rack[0],-hd+tavern.rack[1],.55,1.56,1.02]);
    for(const {tx,tz,ry,tw,td,tTopY} of tavern.tables)
      boxes.push([tx,tz,tw,td,tTopY,ry]);
  }else if(type==='olive_press'||type==='sculptor_atelier'){
    workBenches(spec,boxes,circles);
  }
  return {boxes,circles};
}

function workBenches(spec,boxes,circles){
  const oil=spec.archetype==='olive_press';
  const [x,z,w,d,h]=(oil?press:atelier).table;
  boxes.push([x,z,d,w,h+.4]);
  if(oil){
    boxes.push(
      [.48,press.z,4.52,.27,1.69], [press.pivot,press.z,.52,.98,2.22],
      [press.weight,press.z,.92,.54,1.24],
    );
    circles.push([0,press.z,.615,1.23],[0,press.z+.88,.28,.32]);
    for(const [x,z,s] of press.jars)circles.push([x,z,.41*s,1.1*s]);
  }else{
    boxes.push([0,atelier.z,atelier.benchWidth,atelier.benchDepth,1.51],[-1.52,-3.45,2.86,.68,.94]);
  }
}

// A low single disc with room for the seated potter to work its rim.
export const wheel = {x:-1.08,z:.52,top:.5,radius:.409,seatOffset:.646};

export const mill = {inset:2, z:.26, yaw:.28, width:1.48, depth:1};
