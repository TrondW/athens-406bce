import {Color,Float32BufferAttribute,IcosahedronGeometry} from 'three';
import {species} from '../plants/species.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';
import {MeshBuilder,tube} from './geom.js';

// Five leaf nodes on the curving canes of the tavern trellis. Each is
// outside its rafter, so the stalk can hang clear of the timber below.
// Shoulder height, lateral bend, berry size and fruit count per whorl.
const bunches=[
  [[-1.6972,3.4224,-.7202],3.09, .084,.024,[6,6,4,3,2,1]],
  [[ .0776,3.4665, 1.0151],3.03,-.053,.021,[5,5,4,3,1,1]],
  [[ 1.6799,3.5576,-.7094],3.13,-.068,.023,[5,6,4,3,2,1]],
  [[-.8791,3.4812,  .6906],3.07, .043,.022,[6,5,4,3,2,1]],
  [[ .8879,3.5455,  .6995],3.06, .103,.025,[6,4,4,3,1,1]],
];

export function tavernGrapes(){
  const fruit=new MeshBuilder(),random=mulberry32(406213);
  const sphere=new IcosahedronGeometry(1);
  sphere.deleteAttribute('uv');
  sphere.setAttribute('normal',sphere.attributes.position.clone());
  const berry=mergeVertices(sphere);
  const colors=[],tone=new Color();
  function tint(rgb,gain=1){
    tone.setHex(rgb).multiplyScalar(gain);
    while(colors.length<fruit.count*3)colors.push(tone.r,tone.g,tone.b);
  }
  const plum=species.vine.grape;
  for(const [i,[root,shoulder,bend,r,rows]] of bunches.entries()){
    const [x,,z]=root,turn=Math.sign(bend),phase=random()*6.28;
    const stem=[root,[x,3.253,z+.017],[x+bend*.52,3.186,z+.011]];
    for(let j=0;j<rows.length;j++){
      const a=phase+j*.82;
      stem.push([x+bend+.011*Math.cos(a),shoulder-j*r*1.63,z+.021*Math.sin(a)]);
    }
    const last=stem.length-1;
    tube(fruit,(t,p)=>Object.assign(p,stem[Math.round(t*last)]),t=>.008-.005*t,last,4);
    tint(species.vine.stalk);
    for(const [j,count] of rows.entries()){
      const [u,y,v]=stem[j+3];
      for(let k=0;k<count;k++){
        const a=phase+j*2.4+6.283*k/count+.14*(random()-.5);
        const spread=r*(count*.323+.21*random());
        const dx=spread*Math.cos(a),dz=spread*Math.sin(a);
        const dy=-r*(.31+.66*random()+turn*.18*Math.sin(a));
        // A short fork from the central stem ends inside each berry.
        tube(fruit,(t,p)=>{
          p[0]=u+t*dx;p[1]=y+t*dy;p[2]=v+t*dz;
        },.0027,1,3);
        tint(0x69582f);
        const size=r*(.91+.17*random());
        fruit.push().translate(u+dx,y+dy,v+dz).rotateY(a)
          .scale(size,size*(1.05+.14*random()),size).merge(berry).pop();
        // Dusty bloom varies within each bunch, including the lower
        // fruit that has yet to darken to the colour of the shoulders.
        tint(random()<.18?species.vine.bloomed:plum[i],.77+.43*random()+.026*j);
      }
    }
  }
  const g=fruit.geometry();
  g.deleteAttribute('aux');
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  return g;
}
