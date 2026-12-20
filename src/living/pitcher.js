import {BufferGeometry, Float32BufferAttribute} from 'three/webgpu';

// Fitted in sandal-centred coordinates. Dimensions in mm. The handle
// crosses the palm vertically, with room under the return for the index
// finger. Both ends terminate in the wall, outside the pouring channel.
const bowl=[
  [0,757],[24,757],[31,754],[36,754],[38,756],[37.5,759],[32,761],[29,765],
  [28,770],[29,779],[32,784],[36,787],[36,789],[39,791],[49,804],[59,823],
  [66,846],[69,868],[69.5,887],[67.5,901],[62,915],[52,927],[38,937],
  [31,944],[27,953],[27,955],[28,957],[28,959],[25,960],[23,967],[22,979],
  [22,1005],[24,1016],[29,1024],[37,1029],[39,1031],[39,1034],[37,1035],
  [33,1033],[26,1027],[21,1018],[19,1006],[19,978],[23,955],[28,943],
  [49,924],[59,912],[65,898],[66,874],[63,848],[56,825],[45,805],[31,790],
  [19,786],[0,786],
];
// y, z, transverse radius and depth. Flatten the metal under the thumb.
const strap=[
  [900,356,0,0],[900,355,14,11],[900,351,13,10],[903,342,10,8],
  [909,335,9,8],[917,331,9,8],[928,329,9.5,9],[941,328,11,10.5],
  [958,328,11.9,11.9],[1019,328,11.9,11.9],[1026,329,11.5,10],
  [1030,332,11,8.5],[1034.8,338,10,7],[1035.6,345,9,6],[1034,366,8,6],
  [1033,379,9.5,6],[1031,384,11,6],[1030,387,13,5],[1030,388,0,0],
];

export function fittedPitcher(source){
  const xyz=[],uv=[],index=[],colors=[],normals=[];
  // No duplicate seam. The poles of each closed surface use a single
  // vertex so the bases have neither open borders nor zero-area faces.
  function turn(rows,segments,point){
    let prev;
    for(let j=0;j<rows.length;j++){
      const count=j===0||j===rows.length-1?1:segments;
      const start=xyz.length/3;
      for(let i=0;i<count;i++){
        const a=2*Math.PI*i/segments;
        const [x,y,z]=point(rows[j],j,Math.sin(a),Math.cos(a));
        xyz.push(.001*(x-108),.001*y,.001*z);
        uv.push(i/segments,j/(rows.length-1));
        colors.push(1,1,1);
      }
      if(j)for(let i=0;i<segments;i++){
        const next=(i+1)%segments;
        if(j>1)index.push(prev+i,prev+next,count===1?start:start+i);
        if(count>1)index.push(start+i,j===1?prev:prev+next,start+next);
      }
      prev=start;
    }
  }
  turn(bowl,28,([r,y],j,s,c)=>[r*s,y,422+r*c]);
  turn(strap,16,([y,z,r,h],j,s,c)=>{
    const a=strap[Math.max(0,j-1)],b=strap[Math.min(strap.length-1,j+1)];
    const dy=b[0]-a[0],dz=b[1]-a[1],v=h*c/Math.hypot(dy,dz);
    return [r*s,y-dz*v,z+dy*v];
  });
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setIndex(index);
  g.computeVertexNormals();
  normals.push(...g.attributes.normal.array);
  // The imported hair ornament and two pins share the same bronze
  // material. Keep their original pigmentation, positions and normals.
  const {position:p,normal:n,uv:t,color:c}=source.attributes;
  const keep=new Map();
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<1.22)continue;
    keep.set(i,xyz.length/3);
    xyz.push(p.getX(i),p.getY(i),p.getZ(i));
    normals.push(n.getX(i),n.getY(i),n.getZ(i));
    uv.push(t.getX(i),t.getY(i));
    colors.push(c?.getX(i)??1,c?.getY(i)??1,c?.getZ(i)??1);
  }
  for(const i of source.index.array)if(keep.has(i))index.push(keep.get(i));
  for(const [name,data,size] of [['position',xyz,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
    g.setAttribute(name,new Float32BufferAttribute(data,size));
  g.setIndex(index);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
