import {BoxGeometry,BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,PlaneGeometry,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Shallow tray with a rounded rectangular base. Sample equal lengths
// along the rim so the stakes stay evenly spaced around the corners.
const corners=[[.274,0],[.274,.113],[.261,.178],[.211,.206],[.109,.206],
  [0,.206],[-.109,.206],[-.211,.206],[-.261,.178],[-.274,.113]];
const curve=new CatmullRomCurve3([...corners,...corners.map(([x,z])=>[-x,-z])]
  .map(([x,z])=>new Vector3(x,0,z)),true);
const stakes=36,samples=stakes*2;
const rim=curve.getSpacedPoints(samples);
const outward=rim.map((_,i)=>{
  const tangent=rim[(i+1)%samples].clone().sub(rim[(i+samples-1)%samples]).normalize();
  return new Vector3(tangent.z,0,-tangent.x);
});

function course(y,r,h,side=0){
  const points=[],uv=[],indices=[];
  const profile=[[0,-h],[r,-h*.34],[r,h*.34],[0,h],[-r,h*.34],[-r,-h*.34]];
  const n=profile.length;
  for(let i=0;i<=samples;i++){
    const shift=side*.007*Math.cos(i*Math.PI/2);
    const delta=.0017*Math.sin(i*Math.PI*5/stakes);
    for(const [j,[dr,dy]] of profile.entries()){
      const scale=1+.57*y;
      const v=rim[i].clone().multiplyScalar(scale).addScaledVector(outward[i],shift+dr);
      points.push(v.x,y+dy+delta*Math.min(1,Math.max(0,(y-.012)*30)),v.z);
      uv.push(i/samples,(y+dy)*2);
      if(i<samples){
        const a=i*n+j,b=i*n+(j+1)%n;
        indices.push(a,b,a+n,b,b+n,a+n);
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function reedTray(){
  const base=new RoundedBoxGeometry(.548,.021,.406,2,.010).translate(0,.0215,0);
  const mat=new PlaneGeometry(.514,.386,32,24).rotateX(-Math.PI/2);
  const p=mat.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,.032+(i%2)*.002);
  mat.computeVertexNormals();
  const bands=[];
  for(let i=0;i<10;i++)bands.push(course(.029+i*.0144,.0029,.0069,i%2?1:-1));
  const hoops=[course(.012,.009,.012),course(.175,.009,.009),course(.19,.01,.008)];
  const ribs=[];
  for(let i=0;i<samples;i+=2){
    const v=rim[i],out=outward[i];
    const rib=new BoxGeometry(.014,.178,.008)
      .rotateY(Math.atan2(out.x,out.z)).translate(0,.099,0);
    const p=rib.attributes.position;
    for(let j=0;j<p.count;j++){
      const scale=1+.57*p.getY(j);
      p.setXYZ(j,p.getX(j)+v.x*scale,p.getY(j),p.getZ(j)+v.z*scale);
    }
    rib.computeVertexNormals();
    ribs.push(rib);
  }
  return {base,mat,bands,hoops,ribs};
}
