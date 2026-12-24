// Supper over the roofs: a breath of smoke from a house here and there, in the
// evening and thinner in the morning, for as long as it is cold enough to sit
// by the hearth. In August people cook in the court, and nothing is drawn. The
// smoke went out by a loose tile or a hole with a pot over it (kapnodoke);
// which houses had a fire lit is our own guess. All of them are one draw.
import {hearthSmoke} from '../../world/hearth-smoke.js';
import {doorSills} from '../../core/night-lights.js';
const hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)};
/** How thick it stands, by the hour, the cold and the wind: 0 in summer and by day. */
export function thickness(hour,cold,rain=0,wind=1){
  if(cold<.12)return 0;
  const rise=(a,b)=>Math.max(0,Math.min(1,(hour-a)/(b-a))),k=Math.max(rise(16.2,17.6)*(1-rise(20.2,21.6)),.55*rise(5.8,6.6)*(1-rise(7.8,9)));
  return k*Math.min(1,.35+.8*cold)*(1-.45*rain)*(1-.5*Math.max(0,Math.min(1,(wind-1.2)/.6)));
}
/** Where: behind the street door, under the ridge, so that it comes out through the tiles. */
export const hearths=sills=>sills.filter(([x,,z])=>hash(z,x)<Math.min(.34,240/sills.length)).map(([x,y,z,turn],i)=>[x-3.1*Math.sin(turn),y+3.1,z-3.1*Math.cos(turn),11+(i*7)%5*1.6,3.6+(i*3)%4*.7,.42+.05*(i%4)]);
export class RoofSmoke{
  constructor(engine){this.engine=engine;this.made=null}
  /** Built behind the first card, so that nothing is made or compiled in a running picture. */
  build(){
    const list=hearths(doorSills(this.engine.worldRoot));this.made={update(){}};if(!list.length)return;
    this.made=hearthSmoke(list,'supper smoke');this.made.u.tone.value.setRGB(.62,.62,.66);this.engine.addWorld(this.made.mesh);
    // Drawn unseen for the first few pictures, while the card is still up: its program is ready before evening.
    this.warm=4;this.made.mesh.frustumCulled=false;
  }
  update(t,w,hour,light){
    if(!this.made)return;const k=thickness(hour,w.chill,w.rain,w.wind),u=this.made.u;
    if(u&&k>.01){const g=.10+.62*Math.max(0,Math.min(1,light));u.tone.value.setRGB(g,g,g*1.05)}
    this.made.update(t,.55*k);
    if(this.warm>0&&this.made.mesh){this.made.mesh.visible=true;if(!--this.warm){this.made.mesh.frustumCulled=true;this.made.mesh.visible=k>.01}}
  }
  end(){this.made?.mesh?.removeFromParent();this.made=null}
}
