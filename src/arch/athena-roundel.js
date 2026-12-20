// The Roman Strangford fragment (British Museum 1864,0220.18) preserves
// the Gorgon and groups of the Amazonomachy. Harrison's 4.5 m field and
// 27 figures are one proposed restoration. The tilt, poses, spacing and
// gold treatment are interpretive. Reuse the small metope casts.
// https://www.ascsa.edu.gr/uploads/media/hesperia/147300.pdf#page=12
// https://museum.classics.cam.ac.uk/collections/casts/strangford-shield
import {BufferAttribute,LatheGeometry,MathUtils,Matrix4,Vector2,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {gorgoneion} from './athena-relief.js';

const radius=2.25;
const front=[[0,.403],[.17,.39],[.36,.343],[.62,.26],[.84,.134],[.918,.067],[.95,.052]];
const outline=[...front,[.963,.074],[.98,.074],[.997,.058],[1,.019],[1,-.021],
  [.993,-.049],[.96,-.065],[.913,-.052],[.83,.015],[.62,.158],[.35,.251],[0,.297]]
  .reverse().map(([r,h])=>new Vector2(radius*r,h));

// Metope source, centre, height, yaw and lean. Work up from the pair
// beneath the mask, around the right side, then down the left.
const composition=[
  [0,-.272,-1.102,.984,-.85,.101],
  [8,.296,-1.026,.989,1.187,-.119],
  [5,.231,-1.805,.524,1.47,.204],
  [1,.775,-1.27,.701,-1.108,-.257],
  [0,1.117,-1.125,.877,-1.314,.388],
  [5,1.354,-.616,.376,1.39,-.174],
  [0,1.639,-.413,.756,-1.121,-.891],
  [8,.992,-.488,.862,.972,-.264],
  [0,1.748,.284,.88,-1.113,.074],
  [1,1.361,.666,.71,-.712,.232],
  [0,.952,.569,.852,2.155,.416],
  [1,.774,.043,.599,.824,.071],
  [0,1.028,1.25,.813,-.635,.375],
  [1,.565,1.502,.727,-1.06,.003],
  [8,.014,1.585,.988,.958,.014],
  [0,-.46,1.067,.846,1.359,-.385],
  [5,.118,.845,.512,-1.126,-.07],
  [1,-.634,1.501,.733,1.039,-.149],
  [0,-1.115,1.161,.882,-2.07,.734],
  [5,-1.512,.658,.531,-.906,.705],
  [8,-1.153,.239,.933,1.302,-.31],
  [0,-1.728,-.043,.898,1.214,-.145],
  [5,-.82,-.594,.481,1.431,1.117],
  [8,-1.33,-.747,.874,1.071,-.381],
  [1,-.811,.058,.688,-1.193,.341],
  [1,-.759,-1.252,.676,.98,-.19],
  [5,-1.013,-1.418,.413,1.23,-.783],
];

function height(r){
  for(let i=1;i<front.length;i++){
    const [hi,h1]=front[i];
    if(r<=hi){
      const [lo,h0]=front[i-1];
      return h0+(h1-h0)*(r-lo)/(hi-lo);
    }
  }
  return front.at(-1)[1];
}

// Read the original normals before compressing the cast. Flattening first
// turns even shallow returns into rear-facing walls and draws the edges
// of hands, limbs and weapons all the way down into the backing.
function conform(piece,depth=0){
  const {position:p,normal:n}=piece.attributes;
  const finish=new Float32Array(2*p.count);
  if(depth)piece.computeBoundingBox();
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getY(i))/radius;
    let d=p.getZ(i),light;
    if(depth){
      const {min,max}=piece.boundingBox;
      const front=(d-min.z)/(max.z-min.z);
      const back=MathUtils.smoothstep(-n.getZ(i),.17,.76);
      d=MathUtils.lerp(.012+depth*front,-.012,back);
      light=.41+.56*MathUtils.smoothstep(d/depth,.01,.77);
    }else light=piece.attributes.finish.getY(i);
    p.setZ(i,height(r)+d);
    finish[2*i+1]=light;
  }
  piece.setAttribute('finish',new BufferAttribute(finish,2));
  piece.computeVertexNormals();
  return piece;
}

export function athenaRoundel(cast,figures){
  const tilt=.174,yaw=.733,s=Math.sin(yaw),c=Math.cos(yaw),e=Math.sin(tilt),d=Math.cos(tilt);
  const frame=new Matrix4().makeBasis(
    new Vector3(s,0,-c),new Vector3(c*e,d,s*e),new Vector3(c*d,-e,s*d)
  ).setPosition(2.405,radius*d+.003,.253);
  const field=new LatheGeometry(outline,80).rotateX(Math.PI/2);
  field.deleteAttribute('uv');
  const {position,normal}=field.attributes;
  const finish=new Float32Array(2*position.count);
  // A recessed gold field, a deeper chase just inside the rolled edge
  // and a bright arris separate the small figures at aisle distance.
  for(let i=0;i<position.count;i++){
    const r=Math.hypot(position.getX(i),position.getY(i))/radius;
    const v=normal.getZ(i);
    const face=.54+.046*v-.113*MathUtils.smoothstep(r,.91,.95);
    const rim=.76+.206*v;
    finish[2*i+1]=MathUtils.lerp(face,rim,MathUtils.smoothstep(r,.95,.963));
  }
  field.setAttribute('finish',new BufferAttribute(finish,2));
  const parts=[field],face=gorgoneion(cast);
  if(face)parts.push(conform(face.scale(2.25,2.25,1.48).translate(0,0,.008)));
  for(const [id,x,y,h,turn,lean] of composition){
    const piece=figures[id].clone().rotateY(turn);
    piece.computeBoundingBox();
    const size=piece.boundingBox.getSize(new Vector3());
    piece.center().scale(h/size.y,h/size.y,h/size.y);
    piece.rotateZ(lean).translate(x,y,0);
    piece.computeVertexNormals();
    parts.push(conform(piece,.029+.061*h));
  }
  return mergeGeometries(parts).applyMatrix4(frame);
}
