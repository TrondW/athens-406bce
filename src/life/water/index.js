// A drink from the spring. Two public houses of water stand in the city with a basin one can reach into;
// whoever comes by with a dry mouth puts both hands in (hero-gestures.js, 'drink'). It costs nothing, it
// fills nobody, and it is there in every siege.
import {fountainHouses} from '../../city/civic-fixtures.js';
import {heightAt} from '../../world/athens_heightfield.js';
/** Half the width he can come up to, the front of the coping, where his hands go in, and the height of the water: metres, as athens_living_props.js builds it. */
export const BASIN={half:1.35,front:1.22,dip:.90,water:1.01};
const words=['It’s cold. It’s come all the way under the mountain.','It tastes of clay, and a bit of bronze from the spout.','He drinks too fast, and gets it down his neck.'];
/** Before which basin he stands, and where in it: {at, dip}, or null. */
export function basin(x,z){
  for(const f of fountainHouses){
    const s=Math.sin(f.rotY),c=Math.cos(f.rotY),dx=x-f.x,dz=z-f.z,u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)>BASIN.half+.4||v<BASIN.front||v>BASIN.front+1.15)continue;
    const a=Math.max(-BASIN.half,Math.min(BASIN.half,u)),put=b=>({x:f.x+a*c+b*s,z:f.z-a*s+b*c});return {at:put(BASIN.front),dip:{...put(BASIN.dip),y:heightAt(f.x,f.z)+BASIN.water}};
  }
  return null;
}
export const water={
  id:'water',fresh:()=>({n:0}),clean:o=>({n:Number.isFinite(o?.n)?Math.max(0,Math.floor(o.n)):0}),
  offers(see,life){
    const p=life.host.at?.(),hero=life.host.hero;if(!p||!hero?.hands||hero.gesture&&!hero.gesture.idle)return;const b=basin(p.x,p.z);
    if(b)see([b.at.x,b.at.z],1.5,()=>({light:true,id:'water:drink',text:'Drink',name:'from the spring',act:()=>this.drink(life)}),-.1);
  },
  update(dt,life){
    const a=this.after;if(!a||(a.t-=dt)>0)return;this.after=null;const p=life.host.at?.();if(p&&basin(p.x,p.z))life.host.aside?.(a.line,5);
  },
  drink(life){
    const p=life.host.at(),b=basin(p.x,p.z);if(!b)return false;
    if(!life.host.hero.hands('drink',[],{at:b.dip,again:true,taken:()=>life.host.sound?.('water')}))return false;
    // What it is like he says when he has drunk, unless he has gone off before.
    const own=life.mine('water'),line=words[own.n++];if(line)this.after={t:3.4,line};return true;
  },
};
export default water;
