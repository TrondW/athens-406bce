// South Stoa I, local metres. Along the north-facing facade +X runs west.
// Thompson, Hesperia 37 (1968), pp. 44–52, figs. 2–5 and pl. 17.
// https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=9
// See docs/scene-reviews/council.json for the reconstruction choices.
import {bearingToRotY} from '../geo/enu.js';

// Match the site's nine terrain samples including its footing and margin.
// The terrace height is also needed before the visible model is loaded.
export function southStoaBase({enu:[x,z],bearingDeg,W,D},heightAt){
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
    doors.push({x,z,across,t,span});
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
  return {
    W,D,floor,wallH,doorH,rooms,doors,walls,borders,couches,
    columns:axes(45,1.745).map(x=>[x,D/2-.72]),
    exterior:{height:outerHeight,diameter:.53},
    // Five surviving beddings set the pitch. The order is conjectural.
    inner:{xs:axes(22,3.49),z:innerZ,order:'ionic',diameter:.57/1.4,radius:.285,height:wallH-.39}
  };
}
