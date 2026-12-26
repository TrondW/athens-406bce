// At the start of a run the wool blows up behind him, and all that hangs over him pulls at it: his nape, his shoulders and the blades
// must stay under the tunic. Twice it came off there while every other test was green.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {dressed} from './support/hero-rig.mjs';import {bare,skin,wool} from './support/covered.mjs';
const {body,motion}=await dressed();
/** How fast he is so many seconds after the key: as the game lets him start, in a light wind from the side. */
const GAIN=[0,1.26,2.25,2.74,3.64,4.5,4.72,4.63],speed=t=>{const q=Math.min(GAIN.length-1.001,t*10),i=Math.floor(q);return GAIN[i]+(GAIN[i+1]-GAIN[i])*(q-i)};
for(const [name,wear] of [['the first tunic',{tunic:'t-sack',belt:'b-cord'}],['the cream one',{tunic:'t-cream',belt:'b-woven'}],['the mantle over it',{tunic:'t-cream',belt:'b-woven',mantle:'m-madder'}]])test('nape, shoulders and blades stay covered at the start of a run: '+name,async()=>{
  await body.dress({feet:'f-laced',hand:null,mantle:null,...wear});const tris=wool(body),use=skin(body);
  motion.wind={x:3.11,z:1.27};motion.place(0,0,0,Math.PI,()=>0);motion.wraps=null;body.reset();let z=0,v=0,worst=0,when='';
  // Three starts one after the other: the second and the third, out of cloth that still moves, were the worst.
  for(let start=0;start<3;start++)for(let k=0;k<150;k++){
    v=k<30||k>=125?Math.max(0,v-.2):speed((k-30)/60);z-=v/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:-v,vy:0,grounded:true,ground:()=>0,look:[Math.PI,-.1],grade:0,face:Math.PI});body.follow(1/60,motion);motion.hands(1/60);body.root.position.set(motion.x,motion.y+.0095*body.height,motion.z);body.root.rotation.y=motion.yaw;
    if(k>=33&&k<120&&k%3===0){const b=bare(body,use,tris);if(b.share>worst){worst=b.share;when=`start ${start+1}, ${((k-30)/60).toFixed(2)} s`}}
  }
  assert.ok(worst<.025,`${(100*worst).toFixed(1)} % bare (${when})`);
});
