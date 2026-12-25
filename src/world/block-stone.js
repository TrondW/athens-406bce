import {IcosahedronGeometry,Vector3} from 'three';
export function blockStone(rng,detail=2){
  const g=new IcosahedronGeometry(1,detail),p=g.attributes.position,v=new Vector3(),cuts=[];
  for(let i=0;i<8;i++)cuts.push([new Vector3(...rng.sphere()).normalize(),rng.range(.62,.86)]);
  cuts.push([new Vector3(0,1,0),.66],[new Vector3(0,-1,0),.66]);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);for(const [c,d] of cuts){const o=v.dot(c)-d;if(o>0)v.addScaledVector(c,-o*.93)}p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g;
}
