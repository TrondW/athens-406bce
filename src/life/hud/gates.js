// The gates of the city: open from first light until dark.
import {THEMISTOCLEAN_WALL_RING as wall} from '../../city/athens_master_plan.js';
/** When the light goes. The hours of the city are hours of light (LIGHT in calendar.js): the gates shut with the sun, and that is the same hour in every month. */
export const dusk=()=>18.8;
export const DAWN=5.4;
export const shut=(hour,slot)=>hour<DAWN||hour>=dusk(slot);
export function inside(x,z,ring=wall){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[u,v]=ring[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
export function toWall(x,z,ring=wall){let d=Infinity;for(const [a,b] of ring)d=Math.min(d,Math.hypot(a-x,b-z));return d}
