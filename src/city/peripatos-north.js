// The northern contour is an inferred earth bench. Preserve the surveyed
// route, the uphill shoulder and both junctions. Carry the downhill half
// on masonry rather than draping the cart tracks across a 1 in 2 bank.
import {MathUtils,Mesh} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {heightAt} from '../world/athens_heightfield.js';
import {slopeSurface,retainingStone} from './peripatos-stone.js';

export function retainNorthRim(geo,road){
  const {position:p,normal:n}=geo.attributes;
  const [west]=road.pts[1],[east,turnZ]=road.pts[4];
  if(!heightAt(...road.pts[2]))return null;
  const ground=slopeSurface(),half=road.width*.5;
  const path=[],levels=[];
  // westernClimb keeps the five-vertex rows on the northern arc,
  // then switches to a finer section at the opposite end of the ring.
  for(let i=2;i<p.count;i+=5){
    const x=p.getX(i),z=p.getZ(i);
    if(z>turnZ||x>east)break;
    if(x<west)continue;
    const weight=MathUtils.smoothstep(x,west,west+17)*
      (1-MathUtils.smoothstep(x,east-18,east));
    const u=(p.getX(i-1)-x)/half,v=(p.getZ(i-1)-z)/half;
    const high=Math.max(p.getY(i+1),ground(p.getX(i+1),p.getZ(i+1))+.088,
      // The bench is level across, so clear its middle and outer edge too.
      ground(x,z)+.12,ground(p.getX(i-1),p.getZ(i-1))+.15);
    // Two percent outward fall with a little wear at the crown.
    for(const j of [-1,0,1]){
      const h=high-(j===1 ? 0 : j===0 ? .054 : .09);
      p.setY(i+j,MathUtils.lerp(p.getY(i+j),h,weight));
    }
    // Hide the gravel skirt inside the wall. The vertical face would
    // otherwise project through the lower courses and darken the road.
    const skirt=half+.16;
    p.setXYZ(i-2,x+u*skirt,ground(x+u*skirt,z+v*skirt)-.45,z+v*skirt);
    path.push([x+u*skirt,z+v*skirt,u,v]);
    levels.push(p.getY(i-1)+.35*weight);
  }
  geo.computeVertexNormals();
  for(let i=2;i<p.count&&p.getZ(i)<=turnZ&&p.getX(i)<=east;i+=5){
    if(p.getX(i)<west)continue;
    for(const j of [-2,-1,1,2])n.copyAt(i+j,n,i);
  }
  // Reverse the run to put the dressed faces on the exposed side.
  path.reverse();
  levels.reverse();
  const coping=(i,t)=>MathUtils.lerp(levels[i-1],levels[i],t);
  return {ground,wall:{path,width:.46,height:.09,dressed:true,coping}};
}

export function addNorthBank(root,bank,material,obstacles){
  if(!bank)return;
  const geo=retainingStone(bank.ground,[bank.wall],obstacles);
  const face=new Mesh(geo,material);
  face.name='peripatos-north-retaining';
  face.userData.surveyLift=3;
  face.castShadow=face.receiveShadow=true;
  root.add(face);
}

// Small exposed beds, broken scree and wild oats on the uphill side.
// Keep the plants and rock scans in their existing instanced batches.
// A local seed avoids shifting any of the other city planting.
export function northScree(road,ground,stone,oats){
  const random=mulberry32(843761);
  const beds=[
    [[18,5.5],[48,4.2],[73,7.6],[82,4.1]],
    [[9,4.4],[32,6.8],[52,4.1],[87,5.6],[103,4.3],[116,8]],
    [[9,4.3],[24,6.3],[38,4.1],[43,7.6],[57,5.3],[77,4.2],[87,7.4],[98,5.2]],
  ];
  for(const [i,run] of beds.entries()){
    const [a,b]=road.pts[i+1],[c,d]=road.pts[i+2];
    const length=Math.hypot(c-a,d-b),u=(c-a)/length,v=(d-b)/length;
    const yaw=-Math.atan2(v,u);
    function plant(batch,s,w,scale){
      const x=a+s*u-w*v,z=b+s*v+w*u;
      const rock=batch===stone,tone=.72+random()*.31;
      batch.push({x,y:ground(x,z)-.04,z,yaw:yaw+(random()-.5)*(rock?1.1:6),
        sx:scale,sy:rock ? scale*.54 : scale,sz:scale*(rock ? .77 : 1),
        cr:tone,cg:tone,cb:tone*.95});
    }
    for(const [s,w] of run){
      const size=.74+random()*.66;
      plant(stone,s,w,size);
      for(let j=0;j<4;j++){
        const x=s+(j%2?1:-1)*size*(.68+j*.25),y=w+.85*(random()-.5);
        plant(stone,x,y,size*(.21+.4*random()));
        plant(oats,x,y-.4,.45+.53*random());
        plant(oats,x+.27,y+.56,.54+.72*random());
      }
    }
  }
}
