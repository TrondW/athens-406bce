// Bronze prize, in local metres. The base type is attested by the late
// fifth century. The relief, fluting, bosses and proportions are imagined.
// https://www.atticinscriptions.com/papers/aiuk-2/#page=23
import {BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,TubeGeometry,Vector3} from 'three/webgpu';

// From the underside, up the belly, around the rolled rim and down into
// the bowl. Keep the interior clear of even the deepest exterior groove.
// Radius, elevation and depth of relief.
const profile=[
  [0,.86,0],[.18,.882,.002],[.36,.96,.011],[.50,1.08,.016],
  [.55,1.155,.018],[.58,1.24,.019],[.592,1.32,.017],[.589,1.36,.008],
  [.573,1.395,0],[.542,1.45,0],[.55,1.474,0],[.604,1.489,0],
  [.618,1.507,0],[.602,1.527,0],[.551,1.523,0],[.519,1.477,0],
  [.512,1.438,0],[.541,1.38,0],[.552,1.31,0],[.54,1.235,0],
  [.47,1.1,0],[.34,.992,0],[.18,.919,0],[0,.90,0],
];
const distant=[0,2,3,5,7,9,12,14,16,18,20,21,23].map(i=>profile[i]);

export function tripodBowl(detail=false){
  const rows=detail?profile:distant;
  const lobes=18, segments=lobes*(detail?6:3);
  const p=[],uv=[],faces=[];
  // The bronze finish uses object coordinates. Weld the last meridian
  // to the first so the reflection is continuous across the whole bowl.
  const ring=(row,i)=>1+(row-1)*segments+i%segments;
  const last=rows.length-1, inside=ring(last,0);
  for(const [row,[radius,y,depth]] of rows.entries()){
    if(row===0||row===last){
      p.push(0,y,0);uv.push(.5,row/last);
      continue;
    }
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments;
      const r=radius+depth*Math.cos(lobes*a);
      p.push(Math.cos(a)*r,y,Math.sin(a)*r);
      uv.push(i/segments,row/last);
      const left=ring(row,i),right=ring(row,i+1);
      // Positive angles move from +X to +Z. The outside of the bowl
      // therefore runs up the profile before going around the ring.
      if(row===1)faces.push(0,left,right);
      else {
        const a0=ring(row-1,i),a1=ring(row-1,i+1);
        faces.push(a0,left,a1,a1,left,right);
      }
      if(row===last-1)faces.push(left,inside,right);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

// One continuous sweep from the pad to the rivet. The upper end sits
// inside the handle boss and the other end inside the foot.
export function tripodLeg(detail=false){
  const path=new CatmullRomCurve3([
    [.46,.06],[.385,.39],[.39,.61],[.435,.87],
    [.53,1.08],[.61,1.23],[.622,1.34],[.58,1.453],
  ].map(([r,h])=>new Vector3(r,h,0)));
  const g=new TubeGeometry(path,detail?20:6,.04,detail?12:8,false);
  const {position,normal,uv}=g.attributes;
  for(let i=0;i<position.count;i++){
    const t=uv.getX(i);
    const taper=.014-.021*t+.006*Math.cos(4*Math.PI*t);
    position.setXYZ(i,position.getX(i)+taper*normal.getX(i),
      position.getY(i)+taper*normal.getY(i),position.getZ(i)+taper*normal.getZ(i));
  }
  return g;
}
