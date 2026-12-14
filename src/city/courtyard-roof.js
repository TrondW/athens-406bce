// Local metres. The four wings share their ridge and hip vertices. The
// inner eaves sit on the court beams, the outer eaves on cedar wall plates.
import {Quaternion,Vector3} from 'three/webgpu';

export function addCourtyardRoof({w,d,h,id}, {boxG,cylG,roofGeos,terraGeos,woodGeos,darkWoodGeos,pergolaGeos}) {
  const pastas = id === 'house-of-nikias';
  const edge = .68, hw = w/2, hd = d/2;
  const inner = {x:w*.225, z:d*.21, y:h+.144};
  const outer = {x:hw+edge, z:hd+edge, y:h+.078};
  const ridge = {x:(inner.x+outer.x)*.5, z:(inner.z+outer.z)*.5, y:h+.593};
  const depth = .174;

  function warp(geometry, map) {
    const p=geometry.attributes.position;
    for(let i=0; i<p.count; i++) p.setXYZ(i,...map(p.getX(i),p.getY(i),p.getZ(i)));
    geometry.computeVertexNormals();
    return geometry;
  }
  const up=new Vector3(0,1,0);
  function cover(a,b,r=.051) {
    const direction=b.clone().sub(a);
    const mid=a.clone().lerp(b,.5);
    const tile=cylG(r,r*1.035,direction.length()+.022,8,0,0,0);
    tile.applyQuaternion(new Quaternion().setFromUnitVectors(up,direction.normalize()));
    tile.translate(mid.x,mid.y,mid.z);
    terraGeos.push(tile);
  }

  for(const axis of ['z','x']) for(const sign of [-1,1]) {
    const side=axis==='x';
    const cross=side?'z':'x';
    const span=outer[cross];
    const pastasSide=pastas && side;
    const point=(run,y,u)=>side ? new Vector3(sign*run,y,u) : new Vector3(u,y,sign*run);
    const beam=(length,height,width,run,y,u)=>
      boxG(side?width:length,height,side?length:width,...point(run,y,u).toArray());

    // Nikias has a low tiled street-wall cap in place of the fourth wing.
    if(pastas && !side && sign>0) {
      roofGeos.push(boxG(2*inner.x+.09,.17,.98,0,h+.10,hd+.19,.12));
      pergolaGeos.push(boxG(2*inner.x+.03,.112,.29,0,h+.038,hd-.117));
      for(let x=-inner.x+.20;x<inner.x;x+=.52) {
        woodGeos.push(boxG(.094,.09,.90,x,h-.013,hd+.197,.12));
        cover(new Vector3(x,h+.245,hd-.29),new Vector3(x,h+.128,hd+.68));
      }
      for(const s of [-1,1]) for(const [a,b] of [[inner,ridge],[ridge,outer]]) {
        // Timber infill follows the underside of the two exposed gables.
        pergolaGeos.push(warp(boxG(2,2,.28,0,0,hd-.14),(x,y,z)=>{
          const end=x*s>0?b:a;
          return [s*end.x,y>0?end.y-.064:h-.03,z];
        }));
      }
      continue;
    }

    // Overlapped plates close the daylight between wall heads and eaves.
    const wall=outer[axis]-edge;
    const seat=outer.y+edge*(ridge.y-outer.y)/(outer[axis]-ridge[axis])-depth/2;
    const height=seat-h+.075;
    pergolaGeos.push(beam(2*(span-edge)+.018,height,.23,wall-.102,h+height*.5-.01,0));
    woodGeos.push(beam(2*(span-edge)+.078,.070,.30,wall-.103,h+.024,0));
    darkWoodGeos.push(beam(2*span,.15,.09,outer[axis]-.033,outer.y-.080,0));
    terraGeos.push(beam(2*span+.035,.084,.17,outer[axis]-.060,outer.y+.079,0));
    const innerMax=pastasSide ? span : inner[cross];
    darkWoodGeos.push(beam(inner[cross]+innerMax,.147,.11,inner[axis],
      inner.y-.070,(innerMax-inner[cross])*.5));

    cover(point(ridge[axis],ridge.y+.120,-ridge[cross]),
          point(ridge[axis],ridge.y+.120,pastasSide?span:ridge[cross]),.108);

    for(const [a,b] of [[inner,ridge],[ridge,outer]]) {
      // Miter each panel along the true hip. Warping along the run
      // leaves the original UV chart and a solid, closed underside.
      const slab=boxG(2,depth,2,0,0,0);
      roofGeos.push(warp(slab,(x,y,z)=>{
        const end=(side?x:z)*sign>0 ? b : a;
        const u=side?z:x;
        const along=(pastasSide && u>0 ? span : end[cross])*u;
        return point(end[axis],end.y+y,along).toArray();
      }));

      // The gable-ended wings of Nikias meet the front wall without a hip.
      if(!side) for(const s of [-1,1]) {
        cover(point(a[axis],a.y+.104,s*a[cross]),point(b[axis],b.y+.104,s*b[cross]),.076);
      }
      // Terminate tile rolls and rafter ends at the diagonal hip instead
      // of letting them protrude through the adjoining roof.
      const pitch=Math.atan2(b.y-a.y,b[axis]-a[axis]);
      const count=Math.round(2*span/.51);
      for(let i=0;i<count;i++){
        const u=span*((i+.5)*2/count-1);
        const t=pastasSide && u>0 ? 0 : Math.max(0,(Math.abs(u)-a[cross])/(b[cross]-a[cross]));
        if(t>=.92)continue;
        const start=a[axis]+t*(b[axis]-a[axis]), base=a.y+t*(b.y-a.y);
        cover(point(start,base+.093,u),point(b[axis],b.y+.093,u));
        const length=Math.hypot(b[axis]-start,b.y-base);
        const c=point((start+b[axis])*.5,(base+b.y)*.5-.136,u);
        woodGeos.push(boxG(side?length:.096,.126,side ? .096 : length,c.x,c.y,c.z,
          side?0:-sign*pitch,0,side?sign*pitch:0));
      }
    }
  }

  // Short clay water spouts discharge into the open court.
  for(const s of [-1,1]) if(s<0 || !pastas) for(const x of [-.72*inner.x,0,.72*inner.x]) {
    terraGeos.push(cylG(.050,.058,.34,8,x,inner.y-.036,s*(inner.z-.15),Math.PI/2));
  }
}
