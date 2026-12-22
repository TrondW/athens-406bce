// The Roman Strangford fragment (British Museum 1864,0220.18) preserves
// the Gorgon and groups of the Amazonomachy. Harrison's 4.5 m field and
// 27 figures are one proposed restoration. The tilt, poses, spacing and
// gold treatment are interpretive. Reuse the small metope casts.
// https://www.ascsa.edu.gr/uploads/media/hesperia/147300.pdf#page=12
// https://museum.classics.cam.ac.uk/collections/casts/strangford-shield
import {BufferAttribute,LatheGeometry,MathUtils,Matrix4,SphereGeometry,TorusGeometry,Vector2,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {gorgoneion} from './athena-relief.js';
import {MeshBuilder,tube} from './geom.js';

const radius=2.25;
const front=[[0,.403],[.17,.39],[.36,.343],[.62,.26],[.84,.134],[.918,.067],[.95,.052]];
const back=[[0,.297],[.35,.251],[.62,.158],[.83,.015],[.913,-.052],[.96,-.065]];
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

function backHeight(r){
  for(let i=1;i<back.length;i++){
    const [hi,h1]=back[i];
    if(r<=hi){
      const [lo,h0]=back[i-1];
      return h0+(h1-h0)*(r-lo)/(hi-lo);
    }
  }
  return back.at(-1)[1];
}

// Inner face Gigantomachy frieze (Pliny NH 36.18) and hoplite shield hardware
// (central porpax arm-strap + perimeter antilabe grip cord). Both are
// conjectural restorations reusing the metope relief figures.
const innerGigantomachy=[
  [0,  1.22,  0.00, 0.72,  1.15,  0.18],
  [1,  1.02,  0.68, 0.66, -0.95, -0.22],
  [8,  0.54,  1.12, 0.74,  0.90,  0.12],
  [5,  0.00,  1.30, 0.48,  1.42, -0.14],
  [0, -0.62,  1.10, 0.72, -1.18, -0.26],
  [1, -1.04,  0.64, 0.66,  1.05,  0.18],
  [8, -1.24,  0.00, 0.74, -0.88, -0.16],
  [5, -1.02, -0.66, 0.48, -1.35,  0.22],
  [0, -0.58, -1.12, 0.72,  1.20,  0.20],
  [1,  0.00, -1.26, 0.64, -1.12, -0.18],
  [8,  0.60, -1.08, 0.74, -0.96,  0.14],
  [5,  1.04, -0.62, 0.48,  1.32, -0.19],
];

function conformBack(piece,depth){
  const {position:p,normal:n}=piece.attributes;
  const finish=new Float32Array(2*p.count);
  piece.computeBoundingBox();
  const {min,max}=piece.boundingBox;
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getY(i))/radius;
    const raw=p.getZ(i);
    // Project relief depth inward (-Z in shield-local space) so figures stand
    // proud of the concave reverse surface and seat cleanly into the backing.
    const frontFace=(raw-min.z)/(max.z-min.z);
    const backMask=MathUtils.smoothstep(-n.getZ(i),.17,.76);
    const d=MathUtils.lerp(.012+depth*frontFace,-.010,backMask);
    p.setZ(i,backHeight(r)-d);
    finish[2*i+1]=.36+.56*MathUtils.smoothstep(d/depth,.01,.78);
  }
  piece.setAttribute('finish',new BufferAttribute(finish,2));
  piece.computeVertexNormals();
  return piece;
}

function addInnerHardware(parts){
  const mb=new MeshBuilder();
  // Cast gilded bronze porpax (central arm-strap) spanning horizontally across
  // the concave reverse boss, anchored by two embossed circular rosette plates.
  const zCentre=backHeight(0)-0.01;
  tube(mb,(t,out)=>{
    const x=-0.56+1.12*t;
    const arch=0.14*Math.sin(Math.PI*t);
    out[0]=x;
    out[1]=0;
    out[2]=backHeight(Math.abs(x)/radius)-0.018-arch;
  },t=>0.068+0.022*Math.sin(Math.PI*t),18,8,{aux:t=>[0.68+0.26*Math.sin(Math.PI*t),0,0,0]});

  // Two embossed anchor plates / rosette bosses with rivets
  for(const s of [-1,1]){
    const ax=s*0.58;
    const az=backHeight(Math.abs(ax)/radius)-0.012;
    mb.push().translate(ax,0,az);
    mb.scale(0.11,0.14,0.038).merge(new SphereGeometry(1,12,8),null,[0.88,0,0,0]);
    mb.pop();
    mb.push().translate(ax,0,az-0.028);
    mb.scale(0.042,0.042,0.024).merge(new SphereGeometry(1,8,6),null,[0.96,0,0,0]);
    mb.pop();
  }

  // Central inner boss ring hiding the smooth reverse dome
  const bossRing=new TorusGeometry(0.28,0.032,8,28).translate(0,0,zCentre-0.028);
  mb.merge(bossRing,null,[0.90,0,0,0]);
  const innerBossRing=new TorusGeometry(0.42,0.018,6,32).translate(0,0,backHeight(0.42/radius)-0.012);
  mb.merge(innerBossRing,null,[0.82,0,0,0]);

  // Chased inner rim fillet separating the concave Gigantomachy field from lip
  const rimFillet=new TorusGeometry(radius*0.895,0.026,8,56).translate(0,0,backHeight(0.895)-0.008);
  mb.merge(rimFillet,null,[0.86,0,0,0]);

  // Perimeter antilabe (grip cord) arc + 4 bronze anchor bracket loops
  const cordR=radius*0.855;
  const cordZ=backHeight(0.855)-0.038;
  for(let k=0;k<4;k++){
    const a=k*Math.PI*0.5+0.42;
    const cx=Math.cos(a)*cordR, cy=Math.sin(a)*cordR;
    mb.push().translate(cx,cy,cordZ+0.02);
    mb.scale(0.055,0.055,0.045).merge(new SphereGeometry(1,8,6),null,[0.92,0,0,0]);
    mb.pop();
  }
  tube(mb,(t,out)=>{
    const a=0.42+t*Math.PI*1.5;
    out[0]=Math.cos(a)*cordR;
    out[1]=Math.sin(a)*cordR;
    out[2]=cordZ-0.025*Math.sin(t*Math.PI*3)**2;
  },()=>0.022,42,6,{aux:t=>[0.48+0.20*Math.sin(t*Math.PI*12)**2,0,0,0]});

  const g=mb.geometry();
  const count=g.attributes.position.count;
  const finish=new Float32Array(2*count);
  const aux=g.attributes.aux;
  for(let i=0;i<count;i++){
    finish[2*i]=0;
    finish[2*i+1]=aux?aux.getX(i):0.82;
  }
  g.setAttribute('finish',new BufferAttribute(finish,2));
  g.deleteAttribute('aux');
  g.computeVertexNormals();
  parts.push(g);
}

function addOuterLegendDetails(parts){
  const mb=new MeshBuilder();
  const zAt=(x,y)=>height(Math.hypot(x,y)/radius);

  // 1. Raised medallion collar + 8 bold writhing snakes framing the central Gorgoneion
  const medR=0.58;
  const medRing=new TorusGeometry(medR,0.036,10,48).translate(0,0,zAt(medR,0)+0.018);
  mb.merge(medRing,null,[0.94,0,0,0]);
  const haloR=0.72;
  const haloRing=new TorusGeometry(haloR,0.018,8,48).translate(0,0,zAt(haloR,0)+0.012);
  mb.merge(haloRing,null,[0.80,0,0,0]);

  for(let k=0;k<8;k++){
    const a=k*(Math.PI/4)+0.22;
    const cs=Math.cos(a), sn=Math.sin(a);
    tube(mb,(t,out)=>{
      const rr=0.40+0.31*t;
      const wave=0.065*Math.sin(t*Math.PI*2.2+k*0.9);
      const x=cs*rr-sn*wave;
      const y=sn*rr+cs*wave;
      out[0]=x; out[1]=y;
      out[2]=zAt(x,y)+0.055+0.045*Math.sin(t*Math.PI);
    },t=>Math.max(0.012,0.034*(1-0.55*t*t)),10,6,{aux:t=>[0.64+0.30*t,0,0,0]});
  }

  // 2. Framed outer rim bead & rocky ground-ring framing the Amazonomachy field
  const rimBead=new TorusGeometry(radius*0.935,0.024,8,64).translate(0,0,zAt(radius*0.935,0)+0.014);
  mb.merge(rimBead,null,[0.92,0,0,0]);
  const groundR=radius*0.865;
  const groundRing=new TorusGeometry(groundR,0.015,6,64).translate(0,0,zAt(groundR,0)+0.009);
  mb.merge(groundRing,null,[0.68,0,0,0]);

  // 3. Phidias (Plutarch, Pericles 31.4): bald old bearded sculptor directly
  // below-left of Medusa raising a heavy boulder overhead with both hands.
  {
    const cx=-0.30, cy=-1.10;
    const z0=zAt(cx,cy)+0.015;
    // Sleek sculpted shoulders framing the lifted boulder (keeping the
    // underlying metope torso silhouette crisp instead of rounded/bulky).
    mb.push().translate(cx,cy+0.12,z0+0.042);
    mb.scale(0.145,0.062,0.042).merge(new SphereGeometry(1,12,8),null,[0.90,0,0,0]);
    mb.pop();
    // Bald rounded head + beard
    mb.push().translate(cx,cy+0.24,z0+0.072);
    mb.scale(0.078,0.088,0.068).merge(new SphereGeometry(1,12,8),null,[0.98,0,0,0]);
    mb.pop();
    mb.push().translate(cx,cy+0.16,z0+0.076);
    mb.scale(0.060,0.056,0.048).merge(new SphereGeometry(1,10,6),null,[0.74,0,0,0]);
    mb.pop();
    // Both arms raised high overhead clutching the boulder
    for(const s of [-1,1]){
      tube(mb,(t,out)=>{
        out[0]=cx+s*(0.11+0.05*Math.sin(Math.PI*t)-0.04*t);
        out[1]=cy+0.14+0.30*t;
        out[2]=z0+0.06+0.04*t;
      },t=>0.030-0.006*t,7,5,{aux:()=>[0.92,0,0,0]});
    }
    // Large rugged boulder lifted overhead with both hands
    mb.push().translate(cx-0.02,cy+0.49,z0+0.095);
    mb.scale(0.155,0.125,0.092).merge(new SphereGeometry(1,12,8),null,[0.88,0,0,0]);
    mb.pop();
  }

  // 4. Pericles (Plutarch, Pericles 31.4): helmeted Athenian warrior directly
  // below-right of Medusa, right forearm & spear raised obliquely across his face.
  {
    const cx=0.30, cy=-1.04;
    const z0=zAt(cx,cy)+0.015;
    // Helmeted head with tall Attic crest
    mb.push().translate(cx,cy+0.26,z0+0.068);
    mb.scale(0.074,0.086,0.064).merge(new SphereGeometry(1,12,8),null,[0.96,0,0,0]);
    mb.pop();
    tube(mb,(t,out)=>{
      out[0]=cx-0.04+0.10*t;
      out[1]=cy+0.34+0.08*Math.sin(Math.PI*t)-0.06*t;
      out[2]=z0+0.07;
    },t=>0.028*(1-0.4*t),7,5,{aux:()=>[0.92,0,0,0]});
    // Raised forearm crossing diagonally in front of the face
    tube(mb,(t,out)=>{
      out[0]=cx+0.13-0.25*t;
      out[1]=cy+0.10+0.20*t;
      out[2]=z0+0.115+0.025*Math.sin(Math.PI*t);
    },t=>0.032-0.006*t,8,6,{aux:()=>[0.96,0,0,0]});
    // Diagonal bronze spear gripped across the face/chest
    tube(mb,(t,out)=>{
      out[0]=cx-0.26+0.56*t;
      out[1]=cy+0.02+0.54*t;
      out[2]=z0+0.125;
    },()=>0.016,10,5,{aux:()=>[0.98,0,0,0]});
    // Spearhead tip
    mb.push().translate(cx+0.31,cy+0.57,z0+0.125);
    mb.scale(0.032,0.060,0.018).merge(new SphereGeometry(1,8,6),null,[1.0,0,0,0]);
    mb.pop();
  }

  const g=mb.geometry();
  const count=g.attributes.position.count;
  const finish=new Float32Array(2*count);
  const aux=g.attributes.aux;
  for(let i=0;i<count;i++){
    finish[2*i]=0;
    finish[2*i+1]=aux?aux.getX(i):0.88;
  }
  g.setAttribute('finish',new BufferAttribute(finish,2));
  g.deleteAttribute('aux');
  g.computeVertexNormals();
  parts.push(g);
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
    // Warm darker recessed gold on the concave reverse so the inner
    // Gigantomachy figures pop cleanly instead of mirroring the doorway.
    const isBack=v<-0.25;
    const face=isBack
      ? .34+.04*(1+v)-.08*MathUtils.smoothstep(r,.84,.92)
      : .54+.046*v-.113*MathUtils.smoothstep(r,.91,.95);
    const rim=.76+.206*Math.abs(v);
    finish[2*i+1]=MathUtils.lerp(face,rim,MathUtils.smoothstep(r,.95,.963));
  }
  field.setAttribute('finish',new BufferAttribute(finish,2));
  const parts=[field],face=gorgoneion(cast);
  if(face)parts.push(conform(face.scale(2.68,2.68,1.72).translate(0,0,.014)));
  for(const [id,x,y,h,turn,lean] of composition){
    const piece=figures[id].clone().rotateY(turn);
    piece.computeBoundingBox();
    const size=piece.boundingBox.getSize(new Vector3());
    piece.center().scale(h/size.y,h/size.y,h/size.y);
    piece.rotateZ(lean).translate(x,y,0);
    piece.computeVertexNormals();
    parts.push(conform(piece,.029+.061*h));
  }
  // Inner concave Gigantomachy frieze (facing -Z in shield-local coordinates)
  for(const [id,x,y,h,turn,lean] of innerGigantomachy){
    const piece=figures[id].clone().rotateY(turn+Math.PI);
    piece.computeBoundingBox();
    const size=piece.boundingBox.getSize(new Vector3());
    piece.center().scale(h/size.y,h/size.y,h/size.y);
    piece.rotateZ(lean).translate(x,y,0);
    piece.computeVertexNormals();
    parts.push(conformBack(piece,.042+.068*h));
  }
  addOuterLegendDetails(parts);
  addInnerHardware(parts);
  return mergeGeometries(parts).applyMatrix4(frame);
}
