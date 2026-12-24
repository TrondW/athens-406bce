// What grows in and round the larger houses of Melite, in the metres of the
// house (grand-plots.js): a laurel by the altar, a vine under the eaves of the
// court, pots by the columns, and beds in the strip of land beside the house.
//
// Known in general, from the everyday talk of comedy: figs, myrtle and vines
// on a man's own land (Aristophanes, Peace 557-600). A laurel that leans over
// the altar of a courtyard is a poet's picture of Priam's palace (Virgil,
// Aeneid 2.512-514), four centuries later. CONJECTURAL: that this house had
// any of it, every place, and the mix of plants.
//
// Kept open: doors and windows, the way from the street door across the court,
// the walks, and the fronts of the rooms.
import {RNG} from '../core/rng.js';
import {standingPlots,grandLevel,grandLocal,grandPoint} from './grand-plots.js';

export const grandGardens={
  'melite-kallias':{
    // Earth in the paving with a kerb of poros: x, z, half width, half depth.
    beds:[[-4.35,2.35,.56,.56],[-6.02,-3.0,.20,.30]],
    trees:[{name:'laurel by the altar',kind:'laurel',x:-4.35,z:2.35,scale:.52,court:true},
      {name:'old olive beside the house',kind:'oliveA',x:18.15,z:-6.7,scale:.40,high:.62},
      {name:'pomegranate by the back wall',kind:'pomegranate',x:18.7,z:-11.6,scale:.80}],
    // A vine rises beside the west walk and runs under the eaves of the court.
    vine:{foot:[-6.06,-3.0],along:[[-6.16,-5.7],[-6.16,1.1]],high:2.72},
    // [plant, x, z, size of the pot, size of the plant]
    pots:[['mallow',-4.1,-5.45,1.45,.46],['myrtle',-2.15,-5.45,1.25,.44],['pomegranate',2.75,-5.45,1.65,.56],['myrtle',5.05,-1.75,1.3,.46],
      ['mallow',-6.05,3.1,1.2,.42],['pomegranate',-3.35,5.35,1.5,.52]],
    // The land beside the house, inside the yard wall: west, back, east, front.
    land:[15.32,-13.7,19.55,13.4],
    // Beds across it, from the path by the house wall to the yard wall.
    rows:{west:16.95,east:19.25,crops:[[8.0,9.6,'onion'],[5.8,7.5,'lettuce'],[3.6,5.3,'cabbage'],[1.4,3.1,'leek'],[-.8,.9,'beet'],[-3.0,-1.3,'bean']]},
    bushes:[[16.2,-13.0,.62],[17.1,-13.15,.70]],
  },
};
const cropRows={leek:[[-.55,-.28,0,.28,.55],.17],onion:[[-.55,-.33,-.11,.11,.33,.55],.16],cabbage:[[-.46,0,.46],.47],lettuce:[[-.50,-.17,.17,.50],.30],beet:[[-.48,-.16,.16,.48],.31],bean:[[-.40,.40],.52]};

/** Everything planted, with places in the world. */
export function grandPlanting(){
  const out={trees:[],pots:[],bushes:[],crops:[]};
  for(const p of standingPlots){
    const g=grandGardens[p.id];if(!g)continue;
    const r=new RNG('grand garden/'+p.id),put=(x,z)=>{const [a,b]=grandPoint(p,x,z);return {plot:p,u:x,v:z,x:a,z:b,yaw:r.range(0,6.283)}};
    for(const t of g.trees)out.trees.push({...t,...put(t.x,t.z)});
    for(const [kind,x,z,pot,size] of g.pots)out.pots.push({...put(x,z),kind,pot,size});
    for(const [x,z,size] of g.bushes)out.bushes.push({...put(x,z),size});
    const {west,east,crops}=g.rows;
    for(const [v0,v1,kind] of crops){
      const [lanes,step]=cropRows[kind];
      for(const w of lanes)for(let k=0;k*step<=east-west-.36;k++){
        const o=put(west+.18+k*step+r.range(-.03,.03),(v0+v1)/2+w+r.range(-.03,.03)),miss=r.random();
        const seat={...o,kind,form:r.int(0,1),scale:r.range(.84,1.14),tone:r.range(.86,1.12)};if(miss>.06)out.crops.push(seat);
      }
    }
  }
  return out;
}
/** Swept street front of such a house, and the garden beside it: no wild plant. */
export function onGrandGround(x,z,pad=0){
  return standingPlots.some(p=>{
    if(Math.abs(x-p.at[0])+Math.abs(z-p.at[1])>60)return false;
    const [u,v]=grandLocal(p,x,z),land=grandGardens[p.id]?.land;
    if(v>p.d/2-.2&&v<p.d/2+3+pad&&Math.abs(u)<p.w/2+.4+pad)return true;
    return Boolean(land)&&u>land[0]-pad&&u<land[2]+pad&&v>land[1]-pad&&v<land[3]+pad;
  });
}
/** Height of a garden bed over the ground: a flat back with raked sides. */
export function bedHeight(g,u,v){
  const {west,east,crops}=g.rows;let h=0;
  for(const [a,b] of crops){const d=Math.min(u-west,east-u,v-a,b-v);if(d>0){const t=Math.min(1,d/.14);h=.15*t*t*(3-2*t)}}
  return h;
}
/** The trees of these gardens, in the form of athens_flora.js. */
export function grandTrees(ground){
  return grandPlanting().trees.map(({plot,kind,x,z,yaw,scale:s,high=s,court})=>({kind,x,z,yaw,scale:s,sx:s,sy:high,sz:s,
    y:court?grandLevel(plot,ground)+plot.court-.02:ground(x,z)-.14,cr:1,cg:1.04,cb:.97,...kind.startsWith('olive')?{detailReach:60,cr:1,cg:1.3,cb:.95}:{}}));
}
