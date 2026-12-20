// The two rows use different seats. The upper terraces also carry
// four-column canopies. The rotunda is confined to the alternate skyline.
import {ANCIENT_ROADS,roadTrace} from './athens_master_plan.js';
import {kerameikosFurnishings} from './kerameikos-plots.js';
import {fantasy} from '../data/period.js';

export const upperDedications=[
  {x:159.67,z:84.98,yaw:.82,kind:'pedestal'},
  {x:198.78,z:63.71,yaw:.96,kind:'shrine'},
  {x:210,z:44,yaw:1.38,kind:'pedestal'},
  {x:215,z:13.66,yaw:1.45,kind:'shrine'},
  {x:219,z:-10.49,yaw:1.48,kind:'pedestal'},
  {x:223,z:-44,yaw:1.50,kind:'shrine'},
  {x:227,z:-74,yaw:1.62,kind:'pedestal'},
  {x:202.37,z:-114.62,yaw:2.08,kind:'pedestal'},
];

// Western approach, Agora and theatre. Keep the two-metre bases away
// from the plane trees, the north market walkway and the theatre arbors.
export const votiveColumns=[
  {x:-200.73,z:21.61,h:10.6,rotY:1.2,crown:'statue'},
  {x:-184.44,z:23.61,h:10.2,rotY:1.2,crown:'tripod'},
  {x:-169.76,z:4.25,h:9.8,rotY:1.1,crown:'statue'},
  {x:-176.98,z:-27.76,h:8.6,rotY:-.3,crown:'statue'},
  {x:-146,z:-48,h:9.2,rotY:-.3,crown:'tripod'},
  {x:-368.88,z:-451.51,h:9.2,rotY:1.5,crown:'statue'},
  {x:-352,z:-442,h:9.0,rotY:1.5,crown:'tripod'},
  {x:-332.78,z:-417.22,h:9.5,rotY:.8,crown:'statue'},
  {x:-313.51,z:-396.56,h:9.2,rotY:.8,crown:'tripod'},
  {x:-291.85,z:-363.32,h:9.6,rotY:.8,crown:'statue'},
  {x:-375.27,z:-463.17,h:8.6,rotY:1.6,crown:'statue'},
  {x:76.39,z:152,h:9.0,rotY:.1,crown:'statue'},
  {x:124.34,z:157.17,h:9.0,rotY:-.1,crown:'tripod'},
  {x:78,z:178,h:8.8,rotY:.1,crown:'tripod'},
  {x:122.05,z:183.51,h:8.8,rotY:-.1,crown:'statue'},
  ...kerameikosFurnishings.columns,
];

// Positions along each stretch of the street. Where a building, stair
// flight or awning occupies the regular spacing, use the nearest free
// plot, sometimes on the other side. Leave the shop approaches open.
const adjusted=[
  {},
  {1:[232.55,33.95],6:[233.80,-37.70],9:[239.80,-81.20]},
  // Give the fitted household approaches room past all four corners of
  // each inferred prize base. The excavation does not fix these seats.
  {0:[244.92,-93.56],4:[215.37,-142.06],8:[180.92,-198.91],9:[172.08,-211.69]},
  {0:[159.34,-212.86],1:[147.80,-230.64],4:[105.11,-241.10],5:[93.67,-259.38],6:[71.50,-261.40],
    7:[64.51,-275.67],10:[38.02,-290.14]},
  {0:[13.36,-291.69],1:[-3.55,-294.77],3:[-32.48,-300.84],4:[-41.46,-312.02],
    5:[-61.42,-306.55],6:[-80.25,-310.04],7:[-89.30,-321.01],9:[-114.04,-316.58]},
];
const entries=[
  [232,42.5,7.6],[235.5,22,7.2],[238.5,.5,7.0],[211.5,26,7.4],
  [214,4.5,7.2],[241,-22,7.2],[217.5,-18.5,7.2],[229,62.5,7.8],
];

export function streetDedications(){
  const road=ANCIENT_ROADS.find(r=>r.id==='street_of_tripods');
  const pts=roadTrace(road),spots=[];
  for(let i=0;i<pts.length-1;i++){
    const [x0,z0]=pts[i],[x1,z1]=pts[i+1];
    const length=Math.hypot(x1-x0,z1-z0),count=Math.max(2,Math.floor(length/14));
    const dx=(x1-x0)/length,dz=(z1-z0)/length;
    for(let k=0;k<count;k++){
      const t=(k+.5)/count,side=(i+k)%2===0?1:-1;
      const cx=x0+(x1-x0)*t,cz=z0+(z1-z0)*t;
      const [x,z]=adjusted[i]?.[k]??[cx-4.6*side*dz,cz+4.6*side*dx];
      if(entries.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))continue;
      const shrine=fantasy&&k%3===1&&i<=1;
      const prize=!fantasy&&Math.hypot(x-220,z-53.5)<.15;
      // The main lyre faces the approach from the market. Turn the
      // remaining rectangular plaques toward the carriageway.
      const across=Math.sign((cx-x)*dz-(cz-z)*dx);
      const yaw=Math.atan2(dx,dz)+(prize||shrine?0:across*Math.PI/2);
      spots.push({x,z,yaw,shrine,prize});
    }
  }
  return spots;
}

// Span the highest corner of the fitted, rotated footing. The porous
// stone below this level is the exposed retaining face on the low side.
export function plinthGrade(site,half,terrain){
  const {x,z}=site,yaw=site.yaw??site.rotY,c=Math.cos(yaw),s=Math.sin(yaw);
  let high=terrain(x,z);
  for(const i of [-half,0,half])for(const j of [-half,0,half])
    high=Math.max(high,terrain(x+c*i+s*j,z-s*i+c*j));
  return high;
}
