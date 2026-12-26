// He starts towards a flight from many distances and goes up it: how much of the front of his thighs is bare, picture by picture. The yard is the flight of the studio.
import {buildCity,buildRider} from './city-rig.mjs';import {gait,yard,KEYS} from './flight-lab.mjs';import {bare,thighs,skirt} from './covered.mjs';import {mulberry32} from '../../src/core/rng.js';
export const FLIGHTS={yard:{x:-1494.5,z:-1906,dx:0,dz:-1},A:{x:-377.5,z:-213.9,dx:0,dz:1},B:{x:-434.5,z:-547.25,dx:0,dz:-1}};
export async function stepsLab({city=true}={}){
  const real=city?await buildCity():null,{AthensCollisionWorld}=await import('../../src/core/collision_world.js'),far=(x,z)=>x<-1400&&z<-1800,floor=(x,z,...q)=>far(x,z)||!real?yard(x,z):real.floor(x,z,...q);
  const rig=await buildRider({world:real?.world??new AthensCollisionWorld(),floor}),{walker:w,hero}=rig,m=hero.motion,{body}=hero;let use,tris;
  return {rig,body,async wear(o){await body.dress(o);use=thighs(body);tris=skirt(body)},
    /** off: metres of a start before the first riser. dt: how long one picture takes. turn: how far he comes at it from the side. → the worst picture {share, at, where}, and in how many pictures more than a twentieth is bare */
    run({flight,g,off,sunk=0,time=2.2,each=2,dt=1/60,turn=0}){
      const F=FLIGHTS[flight],a=Math.atan2(F.dx,F.dz)+turn,f=turn?{...F,dx:Math.sin(a),dz:Math.cos(a)}:F;for(const k of KEYS)rig.up(k);w.touchMove=null;w.isCrouching=false;m.stand.rand=mulberry32(1);hero.horse.state='none';hero.breath=1;hero.winded=false;hero.gesture=m.gesture=null;hero.waits=99;m.time=0;m.phase=.61;
      w.enterAt(f.x-f.dx*off,f.z-f.dz*off,Math.atan2(-f.dx,-f.dz),-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);const low=w._feetY;
      const todo=gait(g,.4),held=new Set(),o={share:0,at:0,where:[],bad:0,line:[]};let t=0;
      for(let i=1;i<=time/dt;i++){
        while(todo.length&&t>=todo[0][0]-1e-6){const want=todo.shift()[1].split(' ').filter(Boolean);for(const h of [...held])if(!want.includes(h)){rig.up(h);held.delete(h)}for(const h of want)if(!held.has(h)){rig.down(h);held.add(h)}}
        hero.looked=0;w.update(dt);t+=dt;if(t<.7||i%each)continue;
        const b=bare(body,use,tris.all,sunk,tris.front);if(b.share>.05)o.bad++;o.line.push(Math.round(100*b.share));if(b.share>o.share)Object.assign(o,{share:b.share,at:t,where:b.where});
      }
      for(const k of KEYS)rig.up(k);o.climb=w._feetY-low;return o;
    }};
}
