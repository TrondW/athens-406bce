import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {ivyPiers,addHouseIvy,frontagePiers} from '../src/city/house-ivy.js';
import {workSites} from '../src/city/house-work.js';
import {upperClearance} from '../src/city/house-roofwork.js';
import {arborVine} from '../src/city/house-vines.js';
import {streetSide} from '../src/city/house-margins.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const {archetypes,placements,houseColliders,basementSpots,doorsteps,terraceItems,
  stairBases,hillsideBases}=prepareNeighborhoodPlan();

test('young ivy fits between shutters and stays on the plaster above the stone cap',()=>{
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(),0,.17);
  let count=0;
  for(const house of archetypes){
    const wall=new T.Mesh(house.wall,material),cap=new T.Mesh(house.socle,material);
    const {position:r}=house.recess.attributes;
    for(const b of ivyPiers(house,.54)){
      const s=Math.sin(b.a),c=Math.cos(b.a);
      ray.ray.direction.set(0,-1,0);
      for(const u of [-.18,0,.18]){
        ray.ray.origin.set(b.x+.066*s+u*c,b.y+.07,b.z+.066*c-u*s);
        const [seat]=ray.intersectObject(cap);
        assert.ok(seat&&Math.abs(seat.distance-.07)<.001);
      }
      ray.ray.direction.set(-s,0,-c);
      for(const u of [-.50,0,.50])for(const v of [.11,b.height]){
        ray.ray.origin.set(b.x+.12*s+u*c,b.y+v,b.z+.12*c-u*s);
        const [back]=ray.intersectObject(wall);
        // A plaster return projects 2 cm from one of the paired houses.
        assert.ok(back&&back.distance>=.099&&back.distance<=.121);
      }
      for(let j=0;j+5<r.count;j+=6){
        const x=(r.getX(j)+r.getX(j+2))*.5-b.x,z=(r.getZ(j)+r.getZ(j+2))*.5-b.z;
        if(Math.abs(x*s+z*c)>.2)continue;
        const width=Math.hypot(r.getX(j)-r.getX(j+2),r.getZ(j)-r.getZ(j+2));
        assert.ok(Math.abs(x*c-z*s)>width+.5);
      }
      count++;
    }
  }
  assert.ok(count>500);
});

test('two culled ivy plants, near and far, serve the residential districts and preserve open facades',()=>{
  const piers=frontagePiers(archetypes,placements);
  const clear=upperClearance(placements,houseColliders,basementSpots);
  const work=workSites(archetypes,placements,piers,clear,[...doorsteps,...terraceItems],stairBases.concat(hillsideBases));
  const root=new T.Group(),{occupied}=addHouseIvy(root,archetypes,placements,piers,work);
  assert.ok(work.length>=1200);
  for(const {p,b} of work){
    const spot=occupied.get(p);
    if(spot)assert.ok(Math.hypot(spot.x-b.x,spot.z-b.z)>=1.94);
  }
  let facing=0,eligible=0;
  for(const [i,h] of archetypes.entries()){
    if(!ivyPiers(h,.54).length)continue;
    const sites=placements[i].filter(p=>occupied.has(p));
    assert.ok(sites.length<=placements[i].length);
    if(sites.length)eligible++;
    for(const p of sites){
      const lane=streetSide(p.x,p.z,p.rotY),{a}=occupied.get(p);
      if(lane&&Math.sin(a)*lane.u+Math.cos(a)*lane.v>3)facing++;
    }
  }
  assert.ok(eligible>=14);
  assert.ok(occupied.size>2000&&occupied.size<4600&&facing>420,occupied.size+' '+facing);
  // Two plants, each with a light form past about 15 m.
  assert.equal(root.children.length,4);
  for(const m of root.children.filter(m=>m.name.endsWith('-far')))assert.ok(m.geometry.index.count/3<450);
  const {map}=root.children[0].material;
  assert.equal(map,root.children[1].material.map);
  assert.ok(map.generateMipmaps&&map.image.width<=256);
  const {width,height,data}=map.image;
  // The left half is a lobed leaf cut out of clear ground, with a pale midrib.
  // The right half is solid, for stems and soil. No leaf is a paper kite (B203).
  let midrib=0,blade=0,solid=0,inner=0;
  for(let y=height/4|0;y<height*3/4;y++){
    midrib+=data[(y*width+width/4)*4];
    blade+=data[(y*width+width/4+8)*4];
  }
  for(let y=0;y<height;y++)for(let x=0;x<width/2;x++){inner+=data[(y*width+x)*4+3]>128;solid+=data[(y*width+x+width/2)*4+3]===255}
  assert.ok(midrib>blade*1.12);
  assert.equal(solid,width/2*height);
  assert.ok(inner>.25*solid&&inner<.7*solid&&root.children[0].material.alphaTest>0,'share of the leaf '+inner/solid);
  for(const mesh of root.children){
    assert.ok(mesh.userData.filteredTrees&&mesh.geometry.index.count/3<(mesh.name.endsWith('-far')?450:11500),mesh.name+" "+mesh.geometry.index.count/3);
    mesh.geometry.computeBoundingBox();
    const {min,max}=mesh.geometry.boundingBox;
    assert.ok(min.x>-.78&&max.x<.78&&min.z>.01&&max.z<.26&&max.y<=2.88);
    // Follow the stem and the two basal shoots down to the soil. The round
    // stem itself may be struck first; the pocket must lie under all three
    // and extend into the stone joint.
    const plant=new T.Mesh(mesh.geometry,mesh.material),p=mesh.geometry.attributes.position;
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.065);
    for(const x of [-.09,0,.09]){
      ray.ray.origin.set(x,.065,x?.053:.064);
      assert.ok(ray.intersectObject(plant).some(({point,face:{a,b,c}})=>point.y>.02&&point.y<.05&&Math.min(p.getY(a),p.getY(b),p.getY(c))<-.06),mesh.name+' '+x);
    }
  }
});

test('grape canes wrap both posts and carry green leaves below both ends of the rails',()=>{
  const triangle=new T.Triangle();
  for(const [w,d,h=2.15] of [[3.98,1.76],[2.4,2.2],[7.992,2.042,2.35],[5.6,2.6]]){
    const geo=arborVine(w,d,0,0,0,h);
    const {position:p,color:c,normal}=geo.attributes;
    const {index}=geo;
    // Life-sized leaves (15 cm at most) need more of them than the old 40 cm ones.
    assert.ok(index.count/3<5700&&normal.array.every(Number.isFinite));
    for(let i=0;i<index.count;i+=3){
      triangle.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2));
      assert.ok(triangle.getArea()>1e-6);
    }
    const posts=[new Set(),new Set()],drops=[0,0,0,0];
    let dark=0,light=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const u=Math.abs(x)-(w*.5-.12),v=z-(d*.5-.12);
      if(y>.9&&y<h&&Math.abs(Math.hypot(u,v)-.123)<.025)
        posts[+(x>0)].add(2*(u>0)+(v>0));
      if(c.getY(i)<1.38*c.getX(i))continue;
      if(c.getY(i)>.34)light++;
      if(c.getY(i)<.17)dark++;
      if(u>.08&&y<h-.35&&Math.abs(z)>d*.5-.24)drops[2*(x>0)+(z>0)]++;
    }
    assert.ok(posts.every(p=>p.size===4));
    assert.ok(drops.every(n=>n>12));
    assert.ok(dark>100&&light>100);
  }
});
