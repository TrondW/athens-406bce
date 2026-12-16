// Furnishing study for the four rooms west of the sanctuary. Positions
// follow the shared plan. The textiles and table settings are conjectural.
import * as T from 'three/webgpu';
import {MeshBuilder,boxC,ellipsoid,surface} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {bowl,couchFrame,diningTable,pebbleFloor,pebbleGeometry,pitcher} from './greek-dining.js';
export {pebbleFloor};

// Keep the rippled edge below the coping. A shallow meniscus catches
// light even when the animated normal map is unavailable offline.
export function drawWater(spring){
  const width=spring.width-.278,depth=spring.depth-.278;
  const geometry=new T.PlaneGeometry(width,depth,72,30);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=-pos.getY(i),r=Math.hypot(x-.72,z-.21);
    const edge=Math.min(width/2-Math.abs(x),depth/2-Math.abs(z));
    const h=.0023*Math.exp(-r)*Math.cos(39*r)+.0015*Math.sin(19*x-11*z)
      +.0011*Math.cos(37*z-5*x)+.0045*Math.exp(-100*edge);
    pos.setZ(i,h);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function precinctFittings(g,p,materials){
  const mb=Object.fromEntries(Object.keys(materials).map(key=>[key,new MeshBuilder()]));
  const {bronze,pavement,damp}=mb;
  p.couches.forEach((f,i)=>couchFrame(mb,f,i));
  p.tables.forEach((t,i)=>diningTable(mb,t,i%2===0));
  for(const {door} of p.rooms)for(const side of [-1,1]){
    // Flush bronze fixings set into the timber jamb and the two rail ends.
    for(const y of [.42,1.94]){
      for(const [x,z] of [[door+side*p.doorW/2,p.division+.268],
        [door+side*(p.doorW/2+.112),p.division-.35],
        [door+side*(p.doorW/2+.708),p.division-.35]]){
        bronze.push().translate(x,y,z);
        ellipsoid(bronze,.019,.019,.009,8,5);
        bronze.pop();
      }
    }
  }
  const a=p.trapeza;
  const base=-p.lift;
  for(const sign of [-1,1]){
    boxC(pavement,a.x+.403*sign,base+.01,a.z,.245,.154,.564,.009);
    boxC(pavement,a.x+.403*sign,base+.403,a.z,.134,.632,.48,.006);
  }
  boxC(pavement,a.x,base+.7695,a.z,a.width,.101,a.depth,.009);
  bowl(mb,a.x-.214,base+a.height,a.z+.05,1.14);
  bowl(mb,a.x+.237,base+a.height,a.z-.01,.87);
  // A stone for setting down a jug beside the reconstructed draw basin.
  const s=p.stand;
  boxC(pavement,s.x,base+s.height-.1175,s.z,s.width,.235,s.depth,.012);
  pitcher(mb,s.x,base+s.height,s.z);
  // The wet margin climbs a few centimetres above the water. Keep the
  // stain against the inner stone surfaces, under the top arrises.
  const pool=p.spring,level=base+pool.height-.083;
  const w=pool.width-.28,d=pool.depth-.28;
  for(let i=0;i<4;i++){
    const breadth=i%2?d:w,reach=(i%2?w:d)/2;
    damp.push().translate(pool.x,level,pool.z).rotateY(i*Math.PI/2);
    surface(damp,(u,v,out)=>{
      const x=(u-.5)*breadth;
      const edge=.026+.005*Math.cos(x*31+i)+.003*Math.sin(x*78);
      out[0]=x;
      out[1]=-.025+v*(edge+.025);
      out[2]=-reach+.002;
    },i%2?27:63,1);
    damp.pop();
  }
  for(const [name,builder] of Object.entries(mb)){
    const geo=builder.geometry();
    ensureStoneUV(geo);
    const mesh=new T.Mesh(geo,materials[name]);
    // Preserve the shrine prefix through spatial batching so the street
    // walk sampler excludes furniture, including the tops of the klinai.
    mesh.name='Asclepieion:shrine:'+name;
    mesh.userData.noMerge=true;
    mesh.castShadow=mesh.receiveShadow=true;
    g.add(mesh);
  }
  // All four floor meshes have real-world UVs. A single shared texture
  // gives about 3 cm per pebble regardless of the room's dimensions.
  const floor=new MeshBuilder();
  for(const r of p.rooms)boxC(floor,r.x,-.0125,r.z,p.span,.025,p.span);
  const mesh=new T.Mesh(pebbleGeometry(floor),pebbleFloor());
  mesh.name='Asclepieion:pebble';
  mesh.receiveShadow=true;
  mesh.userData.walkable=mesh.userData.noMerge=true;
  g.add(mesh);
}
