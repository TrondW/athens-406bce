// What the rhythm of a lane may hang on the walls of a court.
import test from 'node:test';
import assert from 'node:assert/strict';
import {RNG} from '../src/core/rng.js';
import {fronts} from '../src/world/street-front-kit.js';
import {streetRhythm} from '../src/world/street-rhythm.js';

const step=.3;
/** A plain wall along x that looks to +z, with a wall across its foot at each end, `long` metres apart. */
function dress(long,seed){
  const placed=[],f={nx:0,nz:1,y1:3.4,d:0,u0:0},n=Math.round(long/step)-1;
  const cols=Array.from({length:n},(_,i)=>({x:(i+1)*step,z:0,y:0,use:true,ok:true,mid:1,high:1,top:1,room:6,out:0,sill:0}));
  const ray=(x,y,z,dx,dz,far)=>({t:Math.min(far,dz<-.5?z:dx>.5?long-x:dx<-.5?x:far)});
  const open=()=>[];open.cards=[];
  for(const _ of streetRhythm({f,cols,step,rng:new RNG('court '+seed),ray,hit:()=>1,home:()=>true,taken:[],used:[],place:(name,v,x)=>placed.push([name,x]),open,mark(){}}));
  return placed;
}
test('a court gets no awning, shop or door ajar on its walls, and nothing wide runs into its corners (B283)',()=>{
  const court=[],street=[];
  for(let s=0;s<150;s++){court.push(...dress(7.4,s));street.push(...dress(40,s))}
  const count=(list,name)=>list.filter(q=>q[0]===name).length;
  for(const name of ['awning','shop','doorAjar']){assert.equal(count(court,name),0,name+' in a court');assert.ok(count(street,name)>5,name+' in a street')}
  assert.ok(court.length>150,'courts are still furnished: '+court.length);
  for(const [list,long] of [[court,7.4],[street,40]])for(const [name,x] of list)if(fronts[name].half>1)assert.ok(Math.min(x,long-x)>=fronts[name].half+.1,name+' runs into the corner at '+x);
});
