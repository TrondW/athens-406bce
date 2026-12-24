// A small orchard inside the western wall, behind the last houses of Melite:
// fig, almond, pear and pomegranate, with a yard where split figs dry.
// This file says where everything stands; fruit-garden.js builds it.
//
// Read: pears, pomegranates, apples, figs and olives in one fenced orchard, and
// a sunny plot for drying beside it (Odyssey 7.112-126); an Attic farm with
// grafted fruit trees, vines and a rose bed (Demosthenes 53.15-16); figs nine
// feet from a neighbour, other trees five, a well of one's own where no public
// one lies within four furlongs (Plutarch, Solon 23).
// Conjectural: this plot and everything in it.
import {distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';

export const orchard={at:[-998,-242],w:44,d:30,gate:1.5,yard:[13.2,20.4]};
export const fruitPoint=(u,v)=>[orchard.at[0]+u,orchard.at[1]+v];
export const lane=[[21,1.5],[30,2.6],[43,1.2],[57,3.5]].map(([u,v])=>fruitPoint(u,v));
export const well=[16.8,8.6],shelter=[17.6,-11.6],drying={u:[14.6,19.6],v:[-7.4,-1.2]};
let trees;
/** Trees in rows by eye, set by athens_flora.js. */
export function fruitTrees(){
  if(trees)return trees;
  const r=new RNG('fruit orchard'),kinds=['fig','pear','almond','pomegranate','fig','pear'];trees=[];
  [-10.6,-3.6,3.6,10.6].forEach((v,j)=>[-17.6,-11.2,-4.8,1.6,8].forEach((u,i)=>{
    const [x,z]=fruitPoint(u+r.range(-.55,.55)+(j%2?.6:-.4),v+r.range(-.45,.45)),kind=kinds[(i+2*j+(j>1?1:0))%6],scale=r.range(.80,1.04)*(kind==='pomegranate'?.92:1);
    if(i===3&&j===2)return; // one died and was grubbed out
    trees.push({x,z,kind,scale});
  }));
  return trees;
}
export const inFruitGarden=(x,z,pad=0)=>{const u=x-orchard.at[0],v=z-orchard.at[1];return Math.abs(u)<orchard.w/2+pad&&Math.abs(v)<orchard.d/2+pad||u>18&&u<62&&distToPolylineWithTangent(x,z,lane).dist<.7+pad};
export const fruitSward=(x,z)=>inFruitGarden(x,z)?(Math.abs(x-orchard.at[0])<orchard.w/2-1.2&&Math.abs(z-orchard.at[1])<orchard.d/2-1.2||x>orchard.at[0]+orchard.w/2-1?0:.5):undefined;
