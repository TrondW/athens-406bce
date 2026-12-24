// South Stoa I, local metres. Along the north-facing facade +X runs west.
// Thompson, Hesperia 37 (1968), pp. 44–52, figs. 2–5 and pl. 17.
// https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=9
// See docs/scene-reviews/council.json for the reconstruction choices.
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

// Protect the rotated stoa and the level court before it. The bank under
// the court dies out at local z=23.4 m. The old limit of 22.46 m is kept, so
// no seeded house moves. Include a metre
// around the house walls for projecting eaves and terrace shoulders.
const site=MONUMENTS_406BCE.south_stoa_i;
const yaw=bearingToRotY(site.bearingDeg),cos=Math.cos(yaw),sin=Math.sin(yaw);
export function overlapsSouthStoa(x,z,rotation,halfW,halfD){
  const dx=x-site.enu[0],dz=z-site.enu[1];
  if(Math.abs(dx)>64||Math.abs(dz)>50)return false;
  const c=Math.abs(Math.cos(rotation-yaw)),s=Math.abs(Math.sin(rotation-yaw));
  const u=cos*dx-sin*dz,v=sin*dx+cos*dz;
  const a=c*halfW+s*halfD+1,b=s*halfW+c*halfD+1;
  return Math.abs(u)<site.W/2+1.36+a && v>-site.D/2-1.36-b && v<22.46+b;
}

// The terrace height, needed before the visible model is loaded. The southern
// buildings record it (src/world/south-terraces.js). Without a record, take
// the site's nine terrain samples including its footing and margin.
export function southStoaBase({enu:[x,z],bearingDeg,W,D,level},heightAt){
  if(level!==undefined)return level;
  const angle=bearingToRotY(bearingDeg);
  const c=Math.cos(angle),s=Math.sin(angle);
  let y=heightAt(x,z)+.50;
  for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
    const u=dx*(W+2.5)/2,v=dz*(D+2.5)/2;
    y=Math.max(y,heightAt(x+c*u+s*v,z-s*u+c*v)+.42);
  }
  return y;
}

const axes=(n,step)=>Array.from({length:n},(_,i)=>(i-(n-1)*.5)*step);
export function southStoaPlan({W,D}){
  const floor=.325,outerHeight=3.40,wallH=4.35;
  const depth=4.86,side=.50,rear=.44,front=.41;
  const south=-D/2+rear,north=south+depth,line=north+front/2;
  const innerZ=(D/2-.72+north+front)/2;
  // Six normal rooms, nine narrower ones and a vestibule sharing
  // 15 party walls. The lost partitions share the remaining thickness.
  const ante=1.455,partition=(W-2*side-6*4.86-9*4.71-ante)/15;
  const walls=[],rooms=[],doors=[],couches=[],borders=[];
  function wall(x,z,width,depth){walls.push({x,z,width,depth})}
  wall(0,south-rear/2,W,rear);
  for(const sign of [-1,1])wall(sign*(W-side)/2,rear/2,side,D-rear);
  const doorW=1.20,doorH=2.17;
  function opening(x,z,across,t,span=doorW){
    // Two-leaf timber doors hang open against the reveals. The clear
    // passage between the jambs is 1.20 m, including at the side entry.
    // Thompson reports openings 15–36 cm wide in the bedding below the
    // door sills. Their individual widths and the headroom are estimates.
    doors.push({x,z,across,t,span,drain:across?0:.24});
    return span/2+.08;
  }
  let east=-W/2+side;
  for(let bay=1;bay<=16;bay++){
    const number=bay===8?0:bay>8?bay-1:bay;
    const width=number===0?ante:number<=6?4.86:4.71;
    const west=east+width,x=(east+west)/2;
    const room={number,east,west,x,south,north};
    rooms.push(room);
    if(number===8){
      wall(x,line,width+partition,front);
    }else{
      const door=x-(number ? .30 : 0);
      const half=opening(door,line,false,front,number?doorW:1.10);
      room.door=door;
      const left=east-(bay===1?0:partition/2),right=west+(bay===16?0:partition/2);
      wall((left+door-half)/2,line,door-half-left,front);
      wall((right+door+half)/2,line,right-door-half,front);
    }
    if(bay<16){
      const u=west+partition/2;
      if(number===0){
        const z=north-1.88,half=opening(u,z,true,partition);
        wall(u,(south+z-half)/2,partition,z-half-south);
        wall(u,(north+z+half)/2,partition,north-z-half);
        room.sideDoor=z;
      }else wall(u,(south+north)/2,partition,depth);
    }
    east=west+partition;
  }

  // Room V is the attested example. Keep other floors as plain clay.
  const v=rooms[4],border=.99;
  const strip=(x,z,width,depth)=>borders.push({x,z,width,depth});
  strip(v.x,south+border/2,v.west-v.east,border);
  for(const edge of [v.east+border/2,v.west-border/2])
    strip(edge,(south+north)/2,border,depth-2*border);
  for(const [a,b] of [[v.east,v.door-.68],[v.door+.68,v.west]])
    strip((a+b)/2,north-border/2,b-a,border);

  // Seven klinai fitted around the interrupted perimeter in fig. 5.
  const bench=(x,z,angle)=>couches.push({x,z,angle,width:1.84,depth:.79});
  for(const step of [1.01,2.92]){
    bench(v.east+.47,north-step,Math.PI/2);
    bench(v.west-.47,south+step,-Math.PI/2);
    bench(v.east+step,south+.47,0);
  }
  bench(v.west-1.01,north-.47,Math.PI);

  // Keep all three feet of each movable table on the central cement.
  // Their number and staging are interpretive. The offset doorway stays
  // clear through the middle of the room.
  const tables=[
    [v.x-1.01,south+1.31,0,true],
    [v.x+.56,south+1.33,0,false],
    [v.west-1.30,north-1.94,-Math.PI/2,true],
    [v.east+1.30,north-1.39,Math.PI/2,false],
  ].map(([x,z,angle,jug])=>({x,z,angle,jug,width:.71,depth:.42,height:.48}));
  // Hesperia 37, p. 49. The small ash-filled hearth in Room X is
  // attested. A much less certain depression is reported in Room I.
  const hearths=rooms.filter(r=>r.number===10||r.number===1).map(r=>({
    room:r.number,x:r.x,z:(r.north+r.south)/2,radius:r.number===10 ? .198 : .168,
  }));
  // Movable service stands, clear of the door leaves and both aisles.
  // No specific placement of these objects is known.
  const stands=[];
  for(const [number,inside,setting] of [
    [1,false,'mixing'],[2,true,'cups'],[5,false,'cups'],
    [7,true,'water'],[10,false,'water'],[13,true,'mixing'],
  ]){
    const r=rooms.find(r=>r.number===number);
    stands.push({x:r.west-(inside ? .40 : .91),z:inside?south+1.96:north+front+.41,
      angle:inside?-Math.PI/2:0,setting,width:1.42,depth:.64,height:.72});
  }
  return {
    W,D,floor,wallH,doorH,rooms,doors,walls,borders,couches,tables,hearths,stands,
    columns:axes(45,1.745).map(x=>[x,D/2-.72]),
    exterior:{height:outerHeight,diameter:.53},
    // Five surviving beddings set the pitch. The order is conjectural.
    inner:{xs:axes(22,3.49),z:innerZ,order:'ionic',diameter:.57/1.4,radius:.285,height:wallH-.39}
  };
}
