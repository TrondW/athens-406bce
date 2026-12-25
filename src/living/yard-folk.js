// Who comes to the yard of the unfinished temple: talkers on the steps, boys at a game,
// a goatherd, someone at the altar. Conjectural.
import {RNG} from '../core/rng.js';
import {altar,yardSites} from '../world/olympieion-yard-plan.js';

const wool=[0xc7b48f,0x9a8f80,0xd9cfb6,0xa7705a,0x8b939a];
export function yardPosts(){
  const r=new RNG('olympieion folk'),man=(x,z,yaw,act,more={},things=[])=>({x,z,yaw,act,things,room:.3,who:{sex:'men',age:'adult',dress:'himation',cloth:r.pick(wool),...more}});
  const posts=[],group=(x,z,when,talk,people)=>posts.push({x,z,when,talk,people});
  // Boys crouch over their knucklebones on the trodden ground.
  for(const [x,z] of [[610.5,217],[571,272]])group(x,z,'rest',true,[0,1,2].map(i=>{const a=i*2.1+.4;return man(x+.7*Math.cos(a),z+.7*Math.sin(a),Math.atan2(-Math.cos(a),-Math.sin(a)),'squat',{age:'child',dress:'tunic'})}));
  group(altar.x+1.7,altar.z,'work',false,[man(altar.x+1.7,altar.z,-Math.PI/2,'idle')]);
  group(644,246,'rest',true,[man(644,246,.4,'idle'),man(644.5,247.1,Math.PI+.4,'idle',{age:'elder'})]);
  const tree=yardSites().filter(o=>o.kind==='olive').slice(0,3);
  for(const o of tree)group(o.x+1.3,o.z+.4,'rest',false,[man(o.x+1.3,o.z+.4,r.range(0,6.28),'ground',{age:r.pick(['adult','elder'])})]);
  group(560,276.5,'watch',false,[man(560,276.5,2.9,'lean',{dress:'tunic',bare:true,wears:['pilos']},['staff'])]);
  return posts;
}
export function yardBeasts(){
  const r=new RNG('olympieion goats');
  return Array.from({length:7},(_,i)=>{const a=i*2.4,d=1.6+1.9*Math.sqrt(i),graze=r.chance(.7);return [graze?'goat_grazing':'goat_standing',553+d*1.25*Math.cos(a),279.5+.7*d*Math.sin(a),r.range(0,6.283),40+i,graze?{}:{lies:r.chance(.4)}]});
}
