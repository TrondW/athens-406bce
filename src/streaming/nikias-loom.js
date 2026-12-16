// The small loom in Nikias's court. Coordinates are relative to the feet
// of the frame, before the whole loom turns towards the light.
import {CylinderGeometry, PlaneGeometry, TorusGeometry, Vector3, Quaternion} from 'three';

const up=new Vector3(0,1,0);
function yarn(a,b){
  const direction=b.clone().sub(a);
  const line=new CylinderGeometry(.0027,.0027,direction.length(),5,1,true);
  line.applyQuaternion(new Quaternion().setFromUnitVectors(up,direction.normalize()));
  const mid=a.clone().lerp(b,.5);
  return line.translate(mid.x,mid.y,mid.z);
}

export function nikiasLoom(width){
  const weights=[],warp=[],ties=[];
  const span=width-.16;
  // Let the last pick dip a little between the bunches of warp.
  function point(u,v){
    const x=(u-.5)*span;
    const y=.844+.936*v-(1-v)*(.011*Math.cos(24*Math.PI*u)+.009*Math.sin(7*u));
    const z=.053-.119*v+.008*Math.sin(Math.PI*v)*Math.sin(27*u);
    return new Vector3(x,y,z);
  }
  // Only the first 368 pixels of the existing 512 px textile are cloth.
  // Keep the diamond pattern, with the madder bands as separate strips
  // in the existing dyed wool batch. The loose warp is actual geometry.
  function panel(from,to){
    const g=new PlaneGeometry(1,1,96,Math.max(1,Math.round(8*(to-from))));
    const {position,uv}=g.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=from+uv.getY(i)*(to-from);
      const p=point(u,v);
      position.setXYZ(i,p.x,p.y,p.z);
      uv.setXY(i,(17+478*u)/512,(145+366*v)/512);
    }
    g.computeVertexNormals();
    return g;
  }
  const cloth=[panel(0,.08),panel(.14,.86),panel(.93,1)];
  const stripes=[panel(.08,.14),panel(.86,.93)];
  for(let i=0;i<12;i++){
    const x=span*((i+.5)/12-.5),side=i%2?1:-1;
    const y=.253+side*.019+.006*Math.sin(i*2.3);
    const z=.070+side*.022;
    // Squared fired-clay weights with a bound neck, hanging free below
    // the shed rod. Separate the two banks fore and aft of both rods.
    weights.push(new CylinderGeometry(.017,.042,.086,4,1,false,Math.PI/4).translate(x,y-.043,z));
    ties.push(new TorusGeometry(.019,.0035,5,12).rotateX(Math.PI/2).translate(x,y-.008,z));
    for(let j=0;j<4;j++){
      const u=(i*4+j+.5)/48;
      const a=point(u,0);
      const b=new Vector3(a.x,.72,.04+side*.027);
      const c=new Vector3(a.x,.52,z);
      const d=new Vector3(x+(j-1.5)*.005,y-.007,z);
      warp.push(yarn(a,b),yarn(b,c),yarn(c,d));
    }
  }
  return {cloth,stripes,weights,warp,ties};
}
