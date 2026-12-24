// Packed stone and loam at the outside of each cheek. The top dives
// into the face, the toe into the soil. The narrow shaded joint keeps
// sunlight from leaking through the shadow-map bias at ground level.
import {declareFinish} from '../materials/finish.js';
import {BufferGeometry,Float32BufferAttribute,Color,Matrix4,InstancedMesh,MeshStandardMaterial} from 'three/webgpu';
import {filterStaticInstances} from '../world/tree-batches.js';

export function stairBedding(stairs,ground){
  const runs=[];
  for(const {cx,cz,rotY,halfW,halfD} of stairs){
    if(halfD<.44)continue;
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const sign of [-1,1]){
      const a=sign*c,b=sign*s;
      const x=cx+halfW*a,z=cz-halfW*b;
      const n=Math.ceil(halfD*2/2.2),step=halfD*2/n;
      const height=(d,u=0)=>ground(x+b*d+a*u,z+a*d-b*u);
      let lo=-halfD,h=height(lo);
      for(let i=0;i<n;i++){
        const hi=lo+step,k=height(hi),mid=(lo+hi)/2;
        const rise=(k-h)/step,level=(h+k)*.5;
        const across=(height(mid,.12)-height(mid))/.12;
        if(Math.abs(rise)<.6&&Math.abs(across)<.65&&Math.abs(height(mid)-level)<.016){
          runs.push({a,b,step,rise,level,across,x:x+b*mid,z:z+a*mid});
        }
        lo=hi;h=k;
      }
    }
  }
  if(!runs.length)return;
  const geometry=new BufferGeometry(),p=[],rgb=[],ix=[];
  for(let i=0;i<=8;i++){
    const t=i/8-.5,grit=Math.sin(i*14.71)*.005;
    // The packed soil tails off at each end. Keep the inner vertex in
    // the stone, then let gravel break through at an irregular distance.
    const width=Math.min(1,1.8-3.3*Math.abs(t));
    const chip=.5+.5*Math.cos(i*17.41);
    p.push(-.012,.051+grit,t,
      (.022+.016*chip)*width,.002+grit+.011*width,t,
      .058+width*(.031+4*grit),-.045,t);
    const value=.181+.094*chip;
    rgb.push(.056,.04,.025, value,.755*value,.53*value, .35,.27,.187);
    if(i)for(const k of [3*i-3,3*i-2])ix.push(k,k+3,k+4,k,k+4,k+1);
  }
  geometry.setAttribute('position',new Float32BufferAttribute(p,3));
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3));
  geometry.setIndex(ix);geometry.computeVertexNormals();
  const mat=declareFinish(new MeshStandardMaterial({name:'Stair bedding · packed loam',vertexColors:true,roughness:.96}),{kind:'earth',color:0x68533e});
  const mesh=new InstancedMesh(geometry,mat,runs.length),matrix=new Matrix4(),tone=new Color();
  mesh.name='neighborhoods:cheek-bedding';
  mesh.castShadow=mesh.userData.castShadow=false;
  mesh.receiveShadow=true;
  mesh.userData.streetDetailMaxDist=37;
  for(const [i,{a,b,step,rise,level,across,x,z}] of runs.entries()){
    matrix.set(a,0,b*step,x, across,1,rise*step,level, -b,0,a*step,z, 0,0,0,1);
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,tone.setScalar(.87+.19*Math.sin(x*8+z*5.1)));
  }
  filterStaticInstances(mesh,.17,false,33);
  return mesh;
}
