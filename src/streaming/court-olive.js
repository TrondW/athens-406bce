import {CylinderGeometry,Float32BufferAttribute,Vector3} from 'three';
import {RNG} from '../core/rng.js';
import {growOlive} from '../flora/olive.js';
import {GeoBuilder,tube} from '../flora/util.js';

// Keep the room batches in their native float layout. Fold the canopy's
// self-occlusion into the leaf colours so neither renderer needs alpha cutouts.
export function plantSurface(builder){
  const g=builder.toGeometry({normals:false});
  g.setAttribute('uv',new Float32BufferAttribute(builder.uv.subarray(0,builder.n*2),2));
  if(builder.col){
    const colors=builder.col.subarray(0,builder.n*3);
    for(let i=0;i<colors.length;i++)colors[i]*=builder.ao[Math.floor(i/3)];
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    delete g.userData.colorItem4;
  }
  g.computeVertexNormals();
  return g;
}

// Use the same paired leaves and tapering shoots as the outdoor olives.
// A small canopy and the cut sprigs by the wall share one leaf mesh.
export function courtOlive(x,z,seed,rod){
  const rng=new RNG(seed),wood=new GeoBuilder({color:false,sway:false}),leaves=new GeoBuilder({sway:false});
  const point=(u,y,v)=>new Vector3(x+u,y,z+v);
  const stem=[point(0,.53,0),point(.003,.654,0),point(-.039,.79,.045),
    point(-.051,.94,.031),point(.023,1.125,-.007),point(.028,1.233,.012)];
  tube(wood,stem,[.058,.044,.039,.042,.038,.028],10,{
    rough:(i,j)=>1+.12*Math.cos(j*1.88496+i*.64),cap:true,
  });
  // The roots spread into the soil below the mouth of the jar.
  for(let i=0;i<5;i++){
    const a=i*2.39996;
    const reach=(r,y)=>point(r*Math.cos(a),y,r*Math.sin(a));
    tube(wood,[stem[1],reach(.045,.597),reach(.084,.572),reach(.099,.55)],
      [.018,.015,.008,.002],6);
  }
  const shoots={wood,leaves,rng,level:2,detail:.6,density:.428,leafScale:1.13,droop:.55};
  for(let i=0;i<7;i++){
    const a=i*2.39996+rng.range(-.25,.25),spread=i===6?.12:rng.range(.45,1.24);
    const start=stem[i<3?4:5];
    const dir=new Vector3(Math.cos(a)*spread,1,Math.sin(a)*spread);
    growOlive({...shoots,start,dir,length:rng.range(.641,.872),radius:rng.range(.012,.021)});
  }
  if(rod)for(const sign of [-1,1]){
    const {x,y,z,w}=rod;
    const start=new Vector3(x+sign*(w/2+.054),y-.036,z+.013);
    const dir=new Vector3(.54*sign,-1,.27);
    growOlive({...shoots,start,dir,length:.289,radius:.006,level:3,density:1.3,leafScale:1.08});
  }
  const earth=new CylinderGeometry(.114,.111,.022,24).translate(x,.563,z);
  const p=earth.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)-x,b=p.getZ(i)-z;
    p.setY(i,p.getY(i)+.004*Math.cos(a*88)*Math.sin(b*55));
  }
  earth.computeVertexNormals();
  return {branches:plantSurface(wood),foliage:plantSurface(leaves),earth};
}
