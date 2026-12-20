// Silvery, woody summer plants. The narrow seed spikes, curled outer
// leaves and dark stems share one mesh and the field's wind and fade.
import {BufferGeometry,Color,Float32BufferAttribute,InstancedMesh,Object3D} from 'three';
import {RNG} from '../core/rng.js';
import {filterStaticInstances} from './tree-batches.js';

export function scrubShape(){
  const rng=new RNG('Attica / dry margin');
  const positions=[],normals=[],colors=[],indices=[],tone=new Color();
  function vertex(x,y,z,angle,tint,light){
    positions.push(x,y,z);
    normals.push(.6*Math.cos(angle),.8,.6*Math.sin(angle));
    tone.setHex(tint).multiplyScalar(light);
    colors.push(tone.r,tone.g,tone.b);
    return positions.length/3-1;
  }
  for(let i=0;i<9;i++){
    const angle=i*2.4+rng.range(-.27,.27),c=Math.cos(angle),s=Math.sin(angle);
    const t=i/9,rise=rng.range(.51,.83)*(1-.52*t),run=.051+.29*t;
    const shade=rng.pick([0x89864a,0x82905d,0x86905e,0x607045,0x79825b]);
    const seed=rng.pick([0xcdac68,0xd5ba7e,0xb28d5f,0x9b8755]);
    // Each stem bends at the same joint that carries the first leaves.
    // The shared root sits below the soil even across a sloping field.
    const node=(v,w,h,tint,light)=>vertex(run*v*c-s*w,h,run*v*s+c*w,angle,tint,light);
    const base=node(.04,-.014,-.071,0x675238,.45);
    node(.04,.014,-.071,0x675238,.45);
    node(.63,-.008,rise*.54,shade,.64);
    node(.63,.008,rise*.54,shade,.85);
    indices.push(base,base+1,base+2,base+1,base+3,base+2);
    // Cut a node into the stem at each leaf so both receive exactly
    // the same displacement from the wind, even at the tallest shoot.
    for(let j=0;j<4;j++){
      const u=.13+.227*j;
      const k=node(.63+.37*u,(j%2?1:-1)*.007,rise*(.54+.46*u),shade,.8+.32*u);
      indices.push(k-2,k-1,k);
    }
    const neck=node(1,-.006,rise,shade,1.12);
    node(1,.006,rise,shade,1.17);
    indices.push(neck-2,neck-1,neck,neck-1,neck+1,neck);
    for(let j=0;j<4;j++){
      const k=base+4+j,u=.13+.227*j,a=angle+j*2.4,side=Math.cos(a),front=Math.sin(a);
      const len=rng.range(.114,.19)*(1-.43*u),w=.023*(1-.46*u);
      const leaf=(t,d,h,light)=>vertex(positions[k*3]+side*len*t-front*w*d,
        positions[k*3+1]+h*len,positions[k*3+2]+front*len*t+side*w*d,a+d*.54,shade,light);
      const left=leaf(.32,.84,.38,.76),right=leaf(.47,-1,.28,.97);
      const top=leaf(.71,.71,.56+.29*u,.99),edge=leaf(.64,-.72,.38+.28*u,1.19);
      const tip=leaf(1,.17,.25+.83*u,1.37);
      indices.push(k,left,right,left,top,right,top,edge,right,top,tip,edge);
    }
    if(i%3===0)continue;
    const k=node(1.04,-.013,rise+.026,seed,.93);
    node(1.06,.012,rise+.034,seed,1.15);
    node(1.1,0,rise+.088,seed,1.24);
    indices.push(neck,neck+1,k,neck+1,k+1,k,k,k+1,k+2);
  }
  const geometry=new BufferGeometry();
  for(const [name,values] of [['position',positions],['normal',normals],['color',colors]])
    geometry.setAttribute(name,new Float32BufferAttribute(values,3));
  geometry.setIndex(indices);
  return geometry;
}

export function scrubPatch(geometry,material,tile,roots,vacant){
  const rng=new RNG('Attica / scrub / '+tile.key);
  const rows=[];
  for(const {x,y,z} of roots){
    const bloom=.50+.29*Math.sin(.149*x+.093*z)+.21*Math.cos(.311*x-.192*z);
    if(rng.random()>.034*bloom||y<.32)continue;
    const scale=rng.range(.57,1.36)*(.87+.47*bloom);
    if(!vacant(x,z,.5*scale)||rows.some(p=>(p.x-x)**2+(p.z-z)**2<.55*scale*scale))continue;
    rows.push({x,y,z,scale,bloom});
    if(rows.length===14)break;
  }
  if(!rows.length)return;
  const batch=new InstancedMesh(geometry,material,rows.length),pose=new Object3D(),tone=new Color();
  for(const [i,{x,y,z,scale,bloom}] of rows.entries()){
    pose.position.set(x-tile.x,y,z-tile.z);
    pose.rotation.y=rng.range(0,2*Math.PI);
    pose.scale.set(scale,scale*rng.range(.59,1.21),scale*rng.range(.7,1.08));
    pose.updateMatrix();
    batch.setMatrixAt(i,pose.matrix);
    batch.setColorAt(i,tone.setRGB(1.24-.41*bloom,.85+.22*bloom,.7+.37*bloom));
  }
  batch.name='field-scrub-'+tile.key;
  batch.receiveShadow=true;
  batch.userData.castShadow=false;
  filterStaticInstances(batch,.12,false,20);
  return batch;
}
