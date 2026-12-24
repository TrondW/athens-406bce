import {gateOutward} from './athens_master_plan.js';

// Local axis of a gate, out of the city.
export function gateAxis(id,gx,gz){
  const n=Math.hypot(gx,gz);
  return id==='dipylon'||id==='sacred'?[gx/n,gz/n]:gateOutward(id);
}

// Distances inwards and across the gate approach, followed by the turn
// of the shafts. Follow the remaining open spaces between the houses,
// leaving the road, the drain and the Eridanos bank clear.
const gateParking={
  dipylon:   [[37,7,0],[26,22,.24],[29,25,.42]],
  acharnian: [[28,17,0],[31,22,.42],[27,28,.86]],
  diochares: [[24,12,.86],[20,18,.42],[26,26,.86]],
  phaleric:  [[20,24,0],[17,31,.42],[14,-20,.86]],
  piraeus:   [[27,12,.42],[22,19,.86],[28,25,.86]],
  sacred:    [[28,5,0],[36,14,.42],[20,7,.86]],
};
export function gateCarts(id,gx,gz){
  const [s,c]=gateAxis(id,gx,gz);
  return gateParking[id].map(([inward,across,turn])=>({
    x:gx-inward*s+across*c,
    z:gz-inward*c-across*s,
    rotY:Math.atan2(-s,-c)+turn,
  }));
}
