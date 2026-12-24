// Conjectural cast ornament for selected secondary dedications. The two
// side faces address pedestrians travelling in opposite directions. The
// road-facing tablet and the individually modelled prize stay untouched.
import {CatmullRomCurve3,Color,InstancedMesh,Matrix4,TubeGeometry,Vector3} from 'three/webgpu';
import {MeshBuilder} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {declareRole} from '../core/roles.js';

function relief(){
  const m=new MeshBuilder();
  const {cos,sin}=Math,PI=Math.PI;
  // A creased, slightly lifted tip catches different light from the rib.
  function leaf(x,y,angle,l,w,root){
    const c=cos(angle),s=sin(angle);
    const point=(u,v,h)=>[x+c*u-s*v,y+s*u+c*v,h];
    const outline=[point(0,0,root),point(w,.42*l,.008),point(.71*w,.7*l,.014),
      point(0,l,.022),point(-.74*w,.7*l,.014),point(-w,.42*l,.008)];
    const mid=point(0,l*.5,.033);
    for(let i=0;i<outline.length;i++)m.triP(outline[i],outline[(i+1)%outline.length],mid);
  }
  for(const side of [-1,1]){
    const stem=t=>new Vector3(.345*side*sin(t),-.371*cos(t),.007);
    const curve=new CatmullRomCurve3(Array.from({length:21},(_,i)=>stem(-.29+.148*i)));
    m.merge(new TubeGeometry(curve,22,.012,5));
    for(let j=0;j<14;j++){
      const a=.012+.184*j,{x,y}=stem(a);
      for(const d of [-1,1]){
        const tilt=.61+.075*sin(j*5.3+side);
        leaf(x,y,side*(a-PI*.5+tilt*d),.122+.012*cos(j*1.85+d),.021,.009);
      }
    }
  }
  const geo=m.geometry();
  geo.deleteAttribute('aux');
  ensureStoneUV(geo);
  return geo;
}

export function addChoregicSprays(root,sites,bronze){
  const mounted=sites.filter(({x,z,prize,shrine})=>!prize&&!shrine&&Math.sin(x*2.83+z*1.13)>.30);
  if(!mounted.length)return;
  const mesh=new InstancedMesh(relief(),bronze,2*mounted.length);
  mesh.name='tripods:side-wreaths';declareRole(mesh,{front:'none'});
  mesh.receiveShadow=true;
  mesh.castShadow=mesh.userData.castShadow=true;
  mesh.userData.streetDetailMaxDist=60;
  const pose=new Matrix4(),tone=new Color(),scale=new Vector3();
  let i=0;
  for(const {x,y,z,yaw,k} of mounted)for(const side of [-1,1]){
    const angle=yaw+side*Math.PI/2,size=k*(.70+.10*Math.sin(x+z));
    pose.makeRotationY(angle).scale(scale.set(size,size,1))
      .setPosition(x+.7*k*Math.sin(angle),y+1.46*k,z+.7*k*Math.cos(angle));
    mesh.setMatrixAt(i,pose);
    mesh.setColorAt(i++,tone.setRGB(...Math.cos(x*3.12+z)>.42?[.9,1.25,1.1]:[2.1,1.6,.85]));
  }
  filterStaticInstances(mesh,.035,true,58,true);
  root.add(mesh);
}
