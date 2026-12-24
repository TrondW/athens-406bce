import {BufferGeometry,Float32BufferAttribute,Matrix4,Quaternion,Vector3} from 'three/webgpu';
import {agoraSurface} from './procession-dressing.js';

// The Dromos apron and the Melite streets cross older roads and grass.
// Their actual grades vary across an axle, even on the same triangle.
export function parkingSurface(roads,marketGround){
  // Extend the existing paved surface without indexing its faces twice.
  return agoraSurface(roads,marketGround,['road-demosion_sema','road-sacred_way',
    'road-west_melite_street','road-street_of_marble_workers',
    'athens-road-junction-aprons','athens-stone-road-curbs']);
}

// The tree beside the northwestern bend stands on a steep bank. Park
// on the open shoulder uphill, parallel to the processional route.
export const processionCart={x:-441.35,z:-561.87,rotY:.863};

export {gateCarts} from './gate-parking.js';

// Lowest vertex on the 18-segment iron tyre, relative to the axle-frame
// origin. The wooden leg ends are level with that origin.
const sole=.37-(.375+.015)*Math.cos(Math.PI/18);
export const barrowContacts=[[-.56,sole,0],[.56,sole,0],[-.35,0,.56],[.35,0,.56]];
const up=new Vector3(0,1,0);
export function barrowPose({x,z,ry},ground){
  const p=new Vector3(x,ground(x,z),z);
  const yaw=new Quaternion().setFromAxisAngle(up,ry);
  const q=yaw.clone();
  const matrix=new Matrix4();
  const unit=new Vector3(1,1,1);
  // Reproject the four contacts after each tilt. Prioritize axle contact
  // and seat the front legs just into the road, even at a triangle edge.
  for(let i=0;i<5;i++){
    const [a,b,c,d]=barrowContacts.map(point=>{
      const v=new Vector3(...point).applyQuaternion(q);
      return ground(x+v.x,z+v.z)-v.y;
    });
    p.y=(a+b)/2-.003;
    const normal=new Vector3((a-b)/1.12,1,((a+b)-(c+d))/1.12);
    q.multiply(new Quaternion().setFromUnitVectors(up,normal.normalize())).normalize();
  }
  return matrix.compose(p,q,unit);
}

export function barrowCargo(pose,x,z,yaw,sc){
  const position=new Vector3(x,.53,z).applyMatrix4(pose);
  const quaternion=new Quaternion().setFromRotationMatrix(pose)
    .multiply(new Quaternion().setFromAxisAngle(up,yaw));
  return {...position,quaternion,sc};
}

// The stock is square under the frame. Round the exposed arrises and
// draw it down to an oval grip, with a slight swell under the palm.
// The ferrule fits the same cross section and returns into the timber.
const grip=[
  // Distance from axle, half width and height in mm, superellipse power
  [-.320,0,0,2],[-.320,30,30,8],[-.317,32.5,32.5,8],
  [.74,32.5,32.5,8],[1.02,31,31,6],[1.19,29,29,4],
  [1.29,29,29,4],[1.34,27,28,3],[1.411,21,23,2],
  [1.454,18,20,2],[1.507,18.5,20.5,2],[1.558,19,21,2],
  [1.659,17.5,20,2],[1.703,18,20,2],[1.728,21,23,2],
  [1.747,21,23,2],[1.756,17,19,2],[1.760,11,13,2],[1.760,0,0,2],
];
const ferrule=[[1.224,28,28,4],[1.225,31,31,4],[1.228,32,32,4],
  [1.256,32,32,4],[1.259,31,31,4],[1.260,28,28,4]];

export function barrowHandle(side,iron=false){
  const rows=iron?ferrule:grip,steps=16;
  const pos=[],uv=[],faces=[];
  let previous;
  for(const [z,w,h,power] of rows){
    const row=pos.length/3;
    const shape=q=>Math.sign(q)*Math.abs(q)**(2/power);
    for(let i=0;i<(w?steps:1);i++){
      const a=i*Math.PI*2/steps;
      const x=.001*w*shape(Math.cos(a)),y=.001*h*shape(Math.sin(a));
      pos.push(side*.35+x,.496+y,z);
      uv.push(side*.27+x-y,z);
    }
    if(previous!=null)for(let i=0;i<steps;i++){
      const next=(i+1)%steps;
      if(row-previous===1)faces.push(previous,row+next,row+i);
      else if(!w)faces.push(previous+i,previous+next,row);
      else faces.push(previous+i,previous+next,row+i,row+i,previous+next,row+next);
    }
    previous=row;
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

// Where forged fittings are bright: the road scours the tread of each tyre,
// hands the ferrules of the shafts. Rust keeps to the sides of the band and
// round the hub. Written as (hollow, rub, 0, 0) for the metal finish.
export function rubbedIron(geometry,{axle,tread,far,grip=Infinity}){
  const p=geometry.attributes.position,aux=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i),r=Math.hypot(y-axle,z);
    const tyre=x>far-.10&&Math.abs(r-tread)<.03;
    aux[4*i]=tyre?(r<tread-.004?.42:0):x>far-.12&&r<.14?.30:0;
    aux[4*i+1]=tyre?Math.max(0,Math.min(1,.5+(r-tread)/.03)):z>grip?.78:0;
  }
  return geometry.setAttribute('aux',new Float32BufferAttribute(aux,4));
}
