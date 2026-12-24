// On the straight collector and Itonian flights the gravel can rise
// across a single tread by more than a step.
// Build each course along the contour of the finished gravel.
import {roadParts} from '../data/road-parts.js';
import {contourStairs} from './way-ascent.js';
import {agoraSurface} from './procession-dressing.js';
import {heightAt} from '../world/athens_heightfield.js';
import {atticaGround} from '../world/attica-ground.js';

function flight(roads,road,run,lateral,audit,bond=false){
  const floor=agoraSurface(roads,(x,z)=>Math.max(heightAt(x,z),atticaGround(x,z)),['road-'+road.id]);
  let [x,z]=run[0],[a,b]=run.at(-1);
  if(floor(x,z)>floor(a,b)){
    [x,z,a,b]=[a,b,x,z];
    lateral=lateral.map(w=>-w).reverse();
  }
  const full=Math.hypot(a-x,b-z),tx=(a-x)/full,tz=(b-z)/full;
  const at=(s,w,y)=>[x+s*tx-w*tz,y,z+s*tz+w*tx];
  const stone=lateral[1]-lateral[0];
  const ground=(s,w)=>{const [u,,v]=at(s,w,0);return floor(u,v)};
  function bed(s,w){
    const y=ground(s,w);
    if(!bond)return y;
    // The road can bulge between two joints. Bed each stone on the bulge,
    // and a centimetre above, so that no gravel shows through it.
    let bulge=0;
    for(const d of [-stone,stone])if(Math.abs(w+d)<=lateral.at(-1)+.01)
      bulge=Math.max(bulge,ground(s,w+d/2)-.5*(y+ground(s,w+d)));
    return y+bulge+.01;
  }
  const low=Math.max(...lateral.map(w=>bed(.88,w)));
  const landing=roadParts(road).landing ?? .88;
  const high=Math.min(...lateral.map(w=>bed(full-landing,w)));
  const steps=Math.ceil((high-low)/.196);
  if(steps<3||(high-low)/steps<.17)return null;
  const stair=contourStairs(audit,lateral,bond);
  stair.run(full,at,bed,low,high+.001,(high-low)/steps);
  // Run the two cheek stones out into the approaches separately,
  // following the changing cross slope all the way to the first riser.
  const cheek=(u,v)=>{
    const y=floor(u,v);
    const k=Math.max(0,Math.min(1,1+(y-low)/.19,1+(high-y)/.19));
    return y-.036+.29*k;
  };
  return {treads:stair.geometry(),cheek};
}

export function fullWidthSteps(roads,road,run,width,audit){
  return flight(roads,road,run,Array.from({length:7},(_,j)=>width*(j-3)/6),audit,true);
}

// Only the side strip can be stepped on a cart road. Keep the gravel
// between both iron bands unbroken, including the two short turns in
// the workshop street where the climb is too short for a flight.
// On the Acharnian road the flight reaches out onto the shoulder
// so a pedestrian can pass even as a wagon turns at its upper end.
export function cartwaySteps(roads,road,run,audit){
  return flight(roads,road,run,roadParts(road).treads,audit)?.treads;
}
