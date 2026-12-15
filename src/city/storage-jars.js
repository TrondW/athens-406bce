// Storage pithoi, scaled to the original stalls and cart beds. Compare
// Acropolis Museum, node 23425, for the ring foot, applied neck ring and
// broad lip. The larger capacities, lugs and fitted covers are interpretive.
import {
  Color, DataTexture, Float32BufferAttribute, InstancedMesh, LatheGeometry,
  LinearFilter, LinearMipmapLinearFilter, MeshStandardNodeMaterial, Object3D,
  QuadraticBezierCurve3, RedFormat, RepeatWrapping, TubeGeometry, Vector2, Vector3,
} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';

const tau=2*Math.PI;
const tones=[0xbd7047,0xd48e5d,0xb36240,0xc3805b,0xbb7356].map(c=>new Color(c));

// Brighten rubbed lips, darken the interior, and let firing marks move
// slightly around the outer wall. The foot stays on the support plane.
function throwClay(profile,segments){
  const g=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),segments);
  const p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const [radius,y,light=1,band=0]=profile[i%profile.length];
    const a=tau*(Math.floor(i/profile.length)%segments)/segments;
    // Small repeated impressions in the applied clay coils, interrupted
    // by the join. Pressure varies as the strip crosses the shoulder.
    const pressure=band*(.5+.5*Math.cos(13*a+Math.sin(a)*.61))**2;
    const offset=1+.0055*Math.sin(3*a+3*y)+.0038*Math.cos(5*a-4*y)-.019*pressure;
    const ripple=radius>0?.00165*Math.sin(a*2-y)*Math.min(1,y/.03):0;
    p.setXYZ(i,p.getX(i)*offset,y+ripple,p.getZ(i)*offset);
    const scorch=.15*Math.max(0,Math.sin(2*a+4*y))**3;
    const fire=light*(1-scorch-.24*pressure+.063*Math.sin(a*5+y*18)+.051*Math.cos(y*71));
    const dust=Math.max(0,.21-y)*radius*2;
    colors.push(fire,fire*(.92+dust),fire*(.91+dust));
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  // LatheGeometry splits the UV seam, but light should travel around it.
  const n=g.attributes.normal;
  const seam=new Vector3(),opposite=new Vector3();
  for(let i=0;i<profile.length;i++){
    const j=segments*profile.length+i;
    seam.fromBufferAttribute(n,i).add(opposite.fromBufferAttribute(n,j)).normalize();
    n.setXYZ(i,seam.x,seam.y,seam.z);
    n.setXYZ(j,seam.x,seam.y,seam.z);
  }
  return g;
}

export function pithosGeometry(capped){
  const body=throwClay([
    [0,.014,.29],[.111,.014,.31],[.126,0,.42],[.146,0,.46],[.15,.021,.74],[.148,.035,.85],
    [.171,.064],[.228,.127],[.273,.212],[.308,.316],[.326,.414],[.332,.497],
    [.33,.531,.76],[.341,.54,.95,.18],[.343,.558,1.11,1],[.329,.566,.76],
    [.323,.593],[.307,.635],[.265,.699],[.198,.759,.94],[.185,.765,.75],
    [.193,.774,.79],[.193,.785,1.07,.75],[.181,.794,.81],[.181,.839,.79],
    [.208,.843,.72],[.223,.851,.88],[.225,.872,1.03],[.215,.881,1.11],
    [.17,.882,1.07],[.158,.874,.83],[.156,.853,.6],[.156,.781,.48],
    [.185,.738,.32],[.266,.668,.22],[.305,.529,.17],[.285,.314,.18],
    [.226,.164,.21],[.115,.051,.17],[0,.048,.17],
  ],27);
  const parts=[body];
  for(const sign of [-1,1]){
    const curve=new QuadraticBezierCurve3(new Vector3(.293*sign,.618,-.068),
      new Vector3(.408*sign,.765,0),new Vector3(.293*sign,.618,.068));
    const lug=new TubeGeometry(curve,10,.023,7);
    const paint=[];
    for(let i=0;i<lug.attributes.position.count;i++){
      const t=lug.attributes.uv.getX(i);
      const shade=.5+.52*Math.sin(t*Math.PI);
      paint.push(shade,shade*.92,shade*.88);
    }
    lug.setAttribute('color',new Float32BufferAttribute(paint,3));
    parts.push(lug);
  }
  if(capped){
    parts.push(throwClay([[0,.866,.3],[.15,.866,.45],[.151,.881,.54],[.204,.882,.6],
      [.208,.895,.86],[.205,.906,.97],[.18,.913],[.145,.921,1.08],[.047,.938,1.02],
      [.027,.947,.81],[.023,.971,.91],[.041,.981],[.043,.995,1.08],[.03,1.002,1.02],[0,1.002]],27));
  }
  const g=mergeGeometries(parts,false);
  if(!capped)g.scale(1.07,.93,1.07);
  return g;
}

function earthenware(){
  // Shared fine inclusions and circumferential throwing marks. The field
  // wraps horizontally and is mip-filtered for the long street views.
  const n=256,bytes=new Uint8Array(n*n),rnd=mulberry32(406);
  for(let row=0;row<n;row++){
    const rib=17*Math.sin(row*1.33)+7*Math.sin(row*.78);
    for(let x=0;x<n;x++){
      const pit=rnd()<.032?62:0;
      bytes[row*n+x]=Math.round(131+rib+50*(rnd()-.5)-pit);
    }
  }
  const grit=new DataTexture(bytes,n,n,RedFormat);
  grit.wrapS=RepeatWrapping;
  grit.generateMipmaps=true;
  grit.minFilter=LinearMipmapLinearFilter;
  grit.magFilter=LinearFilter;
  grit.needsUpdate=true;
  const clay=new MeshStandardNodeMaterial({vertexColors:true,roughness:.79,bumpMap:grit,bumpScale:.0013});
  clay.name='pottery:market-pithoi';
  return clay;
}

export function storageJars(first,second){
  const material=earthenware(),batches=[[],[]],meshes=[];
  for(const item of first)batches[item.quaternion||item.sc<=.75?1:0].push(item);
  batches[1].push(...second);
  for(const [style,items] of batches.entries()){
    if(!items.length)continue;
    const mesh=new InstancedMesh(pithosGeometry(style===1),material,items.length);
    mesh.name='agora:storage-pithoi-'+(style?'sealed':'open');
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    const pose=new Object3D();
    for(const [i,item] of items.entries()){
      const {x,y,z,rx=0,ry=0,rz=0,sc=1,sx=sc,sy=sc,sz=sc}=item;
      pose.position.set(x,y,z);
      if(item.quaternion)pose.quaternion.copy(item.quaternion);
      else pose.rotation.set(rx,ry,rz);
      pose.scale.set(sx,sy,sz);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      const index=Math.abs(Math.floor(x*43+z*71))%tones.length;
      mesh.setColorAt(i,tones[index]);
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    meshes.push(mesh);
  }
  return meshes;
}
