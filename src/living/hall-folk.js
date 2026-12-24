// The Council in its chamber and its committee in the Tholos. The Council met
// every day but holidays, and fifty of it, the prytaneis of the month, dined in
// the Tholos and stayed there through the day, a third of them through the night
// ([Aristotle] Ath. Pol. 43.3, 44.1). Who sits where, and the number drawn, are ours.
import {councilBenches,chamber} from '../arch/council-chamber.js';
import {councilFloor} from '../arch/council.js';
import {benches} from '../arch/prytaneis-hall.js';
import {MONUMENTS_406BCE as monuments} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {heightAt} from '../world/athens_heightfield.js';

const dice=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)};
const frame=site=>{const a=bearingToRotY(site.bearingDeg),c=Math.cos(a),s=Math.sin(a),[X,Z]=site.enu;
  return (x,z,turn)=>({x:X+x*c+z*s,z:Z-x*s+z*c,yaw:turn+a})};
// The recorded sitter's seat lies .485 m over his feet; a bench is lower.
const SEAT=.485;
const citizen=n=>({sex:'men',dress:'himation',age:dice(n+.4)<.34?'elder':'adult'});
const group=(people,x,z,when='work')=>({x,z,when,talk:false,reach:34,sure:true,people:people.map(p=>({trusted:true,court:true,...p}))});

export function hallPosts(){
  const out=[];
  {
    const site=monuments.new_bouleuterion,at=frame(site),y=councilFloor(site,heightAt),drop=chamber.seat-SEAT;
    // Benches fill from the front; friends sit together and leave gaps.
    for(const [i,b] of councilBenches.entries()){
      const n=Math.floor(b.len/.62),men=[];
      for(let k=0;k<n;k++){
        if(dice(i*17+(k>>1))>.62-.052*b.row)continue;
        const u=(k+.5)*b.len/n-b.len/2+.08*(dice(i*7+k)-.5);
        const turn=b.along==='z'?Math.PI/2:b.side>0?Math.PI:0,x=b.along==='z'?b.x:b.x+u,z=b.along==='z'?b.z+u:b.z;
        // The feet stand before the bench, on the tread.
        const fx=Math.sin(turn)*.04,fz=Math.cos(turn)*.04;
        men.push({...at(x+fx,z+fz,turn+.24*(dice(i*3+k)-.5)),y:y+b.y+drop,sit:true,act:'sit',who:citizen(i*31+k),things:[]});
      }
      for(let k=0;k<men.length;k+=6)out.push(group(men.slice(k,k+6),men[k].x,men[k].z));
    }
    const p=chamber.platform,t=chamber.table;
    const floor=[
      {...at(p.x-.05,p.z,-Math.PI/2),y:y+p.h,act:'idle',who:citizen(901),things:['staff']},
      {...at(t.x+t.w/2+.34,t.z,-Math.PI/2),y,act:'write',who:{sex:'men',dress:'tunic',age:'adult'},things:['tablet','stylus']},
      {...at(chamber.rail.x-.7,1.7,-Math.PI/2),y,act:'guard',who:{sex:'men',dress:'tunic',age:'adult'},things:['spear']}];
    out.push(group(floor,floor[0].x,floor[0].z));
  }
  {
    const site=monuments.tholos,at=frame(site),y=heightAt(...site.enu)+.06,men=[];
    for(const [i,a] of benches.entries())for(const u of [-.68,0,.68]){
      if(dice(i*5+u*3+2)>.42||Math.cos(a)<-.35&&u)continue; // bedding lies on the west benches
      const r=8.05,x=r*Math.sin(a)+u*Math.cos(a),z=r*Math.cos(a)-u*Math.sin(a);
      men.push({...at(x,z,a+Math.PI+.4*(dice(i+u)-.5)),y:y+.467-SEAT,sit:true,act:'sit',who:citizen(i*13+u*7),things:[]});
    }
    for(let k=0;k<men.length;k+=5)out.push(group(men.slice(k,k+5),men[k].x,men[k].z));
    const talk=[[1.5,2.6,0],[2.2,3.5,Math.PI+.4],[.9,3.6,Math.PI-.7]].map(([x,z,turn],i)=>({...at(x,z,turn),y,act:'idle',who:citizen(700+i),things:i===1?['staff']:[]}));
    out.push({...group(talk,talk[0].x,talk[0].z),talk:true});
  }
  // Parties and friends wait in the open court of Aiakos, some over the boards
  // there. Their number and business are conjecture.
  for(const [i,[x,z,n,r]] of [[-386.4,-313.6,4,.95],[-374.6,-312.4,3,.8],[-379.2,-307.6,2,.62]].entries()){
    const men=Array.from({length:n},(_,k)=>{const a=i*1.3+k/n*Math.PI*2+.25*(dice(i*9+k)-.5);
      return {x:x+Math.sin(a)*r,z:z+Math.cos(a)*r,yaw:a+Math.PI,act:'idle',who:citizen(500+i*10+k),things:dice(i*5+k)>.66?['staff']:[]}});
    out.push({...group(men,x,z),talk:true});
  }
  return out;
}
