import test from 'node:test';
import {leafChart} from '../src/plants/leaf-chart.js';
import assert from 'node:assert/strict';
import {Box3,Ray,Triangle,CylinderGeometry,Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three';
import {RNG} from '../src/core/rng.js';
import {linear,species} from '../src/plants/species.js';
import {builder,crops,figTree} from '../src/world/civic-plants.js';
import {kit} from '../src/world/small-kit.js';

test('fig keeps its root and crown at distance across seeded variants',()=>{
  for(const seed of ['court fig','A','B','C']){
    const near=figTree(seed),far=figTree(seed,true);
    for(const g of [near,far]){
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
      g.computeBoundingBox();
      assert.equal(g.boundingBox.min.y,0);
      assert.ok(g.boundingBox.max.y>2&&g.boundingBox.max.y<6);
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    }
    assert.ok(far.index.count<near.index.count/8);
    assert.ok(near.boundingBox.min.distanceTo(far.boundingBox.min)<.4);
    assert.ok(near.boundingBox.max.distanceTo(far.boundingBox.max)<.4);
  }
});

test('every lobe of a fig leaf faces the supplied normal even at the lowest hang',()=>{
  const m=builder();
  for(let k=0;k<32;k++)for(let h=0;h<=24;h++)
    m.lobed([0,0,0],k*Math.PI/16,.23,species.fig.outline,-.43+1.14*h/24,[1,1,1]);
  const {index,attributes:{position,normal}}=m.finish('leaf');
  const v=i=>new Vector3().fromBufferAttribute(position,index.getX(i));
  for(let i=0;i<index.count;i+=3){
    const a=v(i),face=v(i+1).sub(a).cross(v(i+2).sub(a));
    assert.ok(face.dot(new Vector3().fromBufferAttribute(normal,index.getX(i)))>0,'fold '+i/3);
  }
});

test('kitchen beds retain crop order and the original per-plant random streams',()=>{
  const expected={cabbage:.107278618728742,leek:.5487850389908999,salad:.1735603674314916,
    climber:.43332625227048993,gourd:.587258318439126};
  assert.deepEqual(Object.keys(crops),Object.keys(expected));
  for(const [id,make] of Object.entries(crops)){
    const r=new RNG('study/'+id);
    make(builder(),r,0,0);
    assert.equal(r.random(),expected[id],id);
  }
});

test('each folded leek reaches the original seeded height and meets its sheath',()=>{
  // The previous seven flat blades ended .6 times their length above
  // the .09 m attachment. Their penultimate points were always lower.
  const rowSeed='plot/3.8x2.8/0/2/-3.550.24';
  for(const seed of ['study/leek',rowSeed,...Array.from({length:256},(_,i)=>i)]){
    const old=new RNG(seed),r=new RNG(seed),m=builder();
    old.range(0,Math.PI*2);
    let crown=0;
    for(let i=0;i<7;i++){
      old.range(-.3,.3);
      crown=Math.max(crown,.09+.6*old.range(.24,.42));
    }
    const x=-3.55,z=1.74;
    crops.leek(m,r,x,z);
    assert.equal(r.random(),old.random());
    const g=m.finish('leek'),p=g.attributes.position;
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.max.y-crown)<1e-6,'same seeded crown');
    assert.ok(g.boundingBox.min.y<=-.0269);
    assert.ok(g.index.count/3<=90);
    // Five lower points form a ring. The top closes on the same axis.
    const at=i=>new Vector3().fromBufferAttribute(p,i);
    assert.ok(at(0).distanceTo(new Vector3(x,.117,z))<1e-6);
    for(let i=1;i<11;i+=2){
      const a=at(i);
      assert.ok(a.y<=-.0269&&Math.abs(Math.hypot(a.x-x,a.z-z)-.011)<1e-6);
    }
    // Each blade starts across the shaft, has a visible longitudinal
    // crease, then rises to a point or folds down on its older end.
    let start=11;
    for(let j=0;j<7;j++){
      const root=at(start).lerp(at(start+1),.5);
      assert.ok(Math.hypot(root.x-x,root.z-z)<1e-6&&root.y>0&&root.y<at(0).y);
      const crease=at(start+3).distanceTo(at(start+2).lerp(at(start+4),.5));
      assert.ok(crease>.004&&crease<.01,'fold depth');
      const end=start+(j<3?11:8);
      if(j<3)assert.ok(at(end).y<at(start+5).y-.015);
      else assert.ok(at(end).y>at(start+5).y);
      start=end+1;
    }
    assert.equal(start,p.count);
  }
});

test('crop blades, stems and fruit have consistent winding and a buried base',()=>{
  for(const [id,make] of Object.entries(crops))for(let seed=0;seed<100;seed++){
    const m=builder();
    make(m,new RNG(seed),0,0);
    const g=m.finish(id),{index,attributes:{position,normal}}=g;
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y<0&&g.boundingBox.max.y>0,id);
    const v=(i,a=position)=>new Vector3().fromBufferAttribute(a,index.getX(i));
    for(let i=0;i<index.count;i+=3){
      const p=v(i),face=v(i+1).sub(p).cross(v(i+2).sub(p));
      assert.ok(face.dot(v(i,normal).add(v(i+1,normal)).add(v(i+2,normal)))>0,id+' '+seed+' '+i/3);
    }
  }
});

// Reproduce public-places.plot's rounded cross-section, including taper.
// The two climber roots are 30 cm off centre, well below the crest.
test('both cane roots penetrate the mound, the nodes stay on the stem and the fruit rests on earth',()=>{
  const down=new Vector3(0,-1,0),ray=new Raycaster();
  for(const length of [7.6,7.2,5.4,5,3.8,3.4,2.7,2.3]){
    const bed=kit('bed contact');
    bed.add(new CylinderGeometry(.56,.60,length,14,Math.ceil(length/.5)),[.105,.066,.040],
      [0,-.10,0],[0,0,Math.PI/2],[.42,1,1],.05);
    const mesh=new Mesh(bed.done(),new MeshBasicMaterial({side:DoubleSide}));
    const gap=(p,i)=>{
      ray.set(new Vector3(p.getX(i),1,p.getZ(i)),down);
      return .13+p.getY(i)-ray.intersectObject(mesh)[0].point.y;
    };
    for(const x of [-length/2+.22,0,length/2-.18]){
      const m=builder();
      crops.climber(m,new RNG('mound/'+x),x,0);
      const p=m.finish('canes').attributes.position;
      for(const j of [0,1,4,5,8,9,12,13])assert.ok(gap(p,j)<0,'root above soil');
      // Two crossed stems, then one crossed petiole and a lobed fan per node.
      for(let j=16;j<p.count;j+=8+1+species.gourd.outline.length)
        assert.ok((p.getY(j)+p.getY(j+1))/2<=1.55,'stalk beyond tip');
    }
    for(const x of [-length/2+.22,0,length/2-.4]){
      const m=builder();
      crops.gourd(m,new RNG('mound/'+x),x,0);
      const p=m.finish('gourd').attributes.position;
      let contact=Infinity;
      for(let j=p.count-36;j<p.count;j++)contact=Math.min(contact,gap(p,j));
      assert.ok(contact<=0&&contact>-.025,'fruit to mound '+contact);
    }
  }
});

test('two-sided oat and herb templates expose the lit side of their folded blades',async()=>{
  const {library}=await import('../src/plants/library.js');
  for(const id of ['mallow','sage','oats'])for(const f of library[id]){
    // The street mallow is a painted card, not a folded blade.
    if(!f.make||f.file==='plants/climbers.js')continue;
    const g=await f.make(),{index,attributes:{position,normal}}=g;
    const v=(i,a=position)=>new Vector3().fromBufferAttribute(a,index.getX(i));
    for(let i=0;i<index.count;i+=3){
      const p=v(i),face=v(i+1).sub(p).cross(v(i+2).sub(p));
      assert.ok(face.dot(v(i,normal).add(v(i+1,normal)).add(v(i+2,normal)))>0,id+' '+f.form+' '+i/3);
    }
    if(f.file!=='city/yard-herbs.js')continue;
    const [height,radius]=({mallow:[.723,.49],sage:[.5465,.49],oats:[.552,.4]})[id];
    g.computeBoundingBox();
    assert.ok(Math.abs(height-g.boundingBox.max.y)<.001,id);
    assert.ok(index.count/3<225);
    for(let j=0;j<position.count;j++)assert.ok(Math.hypot(position.getX(j),position.getZ(j))<radius);
  }
});
test('oat seed arms share both base corners with the bent culm even under foot pressure',async()=>{
  const {oatRibbons:{position,index}}=await import('../src/world/civic-plants.js');
  for(let stem=17*7;stem<position.length/3;stem+=26){
    for(let j=0;j<4;j++){
      const first=stem+6+j*5,foot=j?first:stem+4;
      const root=new Set([stem,stem+1]);
      for(let i=0;i<index.length;i+=3){
        const q=index.slice(i,i+3);
        if(q.some(k=>root.has(k)))q.forEach(k=>root.add(k));
      }
      assert.ok(root.has(foot)&&root.has(foot+1)&&root.has(first+4));
      assert.ok(index.includes(foot)&&index.includes(foot+1));
    }
  }
});

// Shared points alone miss a petiole meeting the middle of a stem.
// Connect touching triangles as well, including intersections where two
// ribbons cross. An edge within a micrometre covers Float32 rounding.
function unrootedFaces(g){
  const pos=g.attributes.position,triangles=[],parents=[],byPoint=new Map();
  const point=i=>new Vector3().fromBufferAttribute(pos,g.index?.getX(i)??i);
  const root=i=>{while(parents[i]!==i)i=parents[i]=parents[parents[i]];return i};
  const unite=(i,j)=>{i=root(i);j=root(j);parents[Math.max(i,j)]=Math.min(i,j)};
  const count=g.index?.count??pos.count,eps=1e-6;
  for(let i=0;i<count;i+=3){
    const id=triangles.length,points=[point(i),point(i+1),point(i+2)];
    parents.push(id);
    const box=new Box3().setFromPoints(points).expandByScalar(eps);
    triangles.push({id,points,box,triangle:new Triangle(...points)});
    for(const p of points){
      const key=p.toArray().join(',');
      if(byPoint.has(key))unite(id,byPoint.get(key));
      else byPoint.set(key,id);
    }
  }
  const soil=parents.length;
  parents.push(soil);
  for(const f of triangles)if(f.box.min.y<-eps)unite(f.id,soil);
  const ray=new Ray(),hit=new Vector3();
  const reaches=(a,b)=>a.points.some((p,i)=>{
    if(b.triangle.closestPointToPoint(p,hit).distanceToSquared(p)<eps*eps)return true;
    const q=a.points[(i+1)%3];
    ray.origin.copy(p);ray.direction.subVectors(q,p).normalize();
    return ray.intersectTriangle(b.triangle.a,b.triangle.b,b.triangle.c,false,hit)&&hit.distanceTo(p)<=p.distanceTo(q)+eps;
  });
  const bins=new Map();
  for(const a of triangles){
    const {min,max}=a.box;
    for(let x=Math.floor(min.x*10);x<=max.x*10;x++)
    for(let y=Math.floor(min.y*10);y<=max.y*10;y++)
    for(let z=Math.floor(min.z*10);z<=max.z*10;z++){
      const key=x+256*y+65536*z;
      if(!bins.has(key))bins.set(key,[]);
      const cell=bins.get(key);
      for(const b of cell)if(root(a.id)!==root(b.id)&&a.box.intersectsBox(b.box)&&
        (reaches(a,b)||reaches(b,a)))unite(a.id,b.id);
      cell.push(a);
    }
  }
  return triangles.filter(t=>root(t.id)!==root(soil));
}

test('square shrubs keep their measured envelopes, joined leaves and a lighter distant crown',async()=>{
  const {blossomModel}=await import('../src/world/blossom.js');
  for(const kind of ['oleander','pomegranate'])for(const seed of [0,1,2,3]){
    const [h,r]=species[kind].envelope[seed];
    const near=blossomModel(kind,seed),far=blossomModel(kind,seed,true);
    assert.ok(far.attributes.position.count<near.attributes.position.count*.5);
    const triangles=g=>(g.index?.count??g.attributes.position.count)/3;
    // Two leaves of natural length at each place, where one long one was.
    assert.ok(triangles(near)<21000);
    assert.ok(triangles(far)<triangles(near)*.5);
    // Each crossed stem has two starting corners in this shade. Every
    // surviving corner, down to the tiny pedicels, stays fixed in space.
    const at=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].join(',');
    const nearP=near.attributes.position,farP=far.attributes.position;
    const same=new Set(Array.from({length:nearP.count},(_,i)=>at(nearP,i)));
    const shade=linear(species[kind].shoot).map(v=>Math.fround(v*.72));
    const colours=far.attributes.color;
    let joints=0;
    for(let i=0;i<farP.count;i++){
      if(at(colours,i)!==shade.join(','))continue;
      assert.ok(same.has(at(farP,i)),kind+' shoot moves at distance');
      joints++;
    }
    assert.ok(joints>=(kind==='oleander'?14*12:15*15)*4);
    for(const g of [near,far]){
      const {position:p,normal:n}=g.attributes;
      const v=(i,a=p)=>new Vector3().fromBufferAttribute(a,g.index?.getX(i)??i);
      let radius=0;
      for(let i=0;i<p.count;i++){
        radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)));
      }
      for(let i=0;i<triangles(g)*3;i+=3){
        const face=v(i+1).sub(v(i)).cross(v(i+2).sub(v(i)));
        const normal=new Vector3();
        for(let j=i;j<i+3;j++)normal.add(v(j,n));
        assert.ok(face.dot(normal)>0,kind+' reversed face '+i/3);
      }
      g.computeBoundingBox();
      assert.ok(Math.abs(radius-r)<.001&&Math.abs(g.boundingBox.max.y-h)<.001);
      assert.ok(Math.abs(g.boundingBox.min.y+.05)<.0001);
      assert.equal(unrootedFaces(g).length,0,kind+' seed '+seed);
    }
  }
});

test('summer scrub and thyme retain their scale and carry every blade through the wind',async()=>{
  const {scrubShape}=await import('../src/world/basin-scrub.js');
  const {sprig}=await import('../src/world/pasture-scrub.js');
  const {cushion}=await import('../src/world/civic-plants.js');
  for(const [name,make,low,high,spread,limit] of [
    ['field',scrubShape,-.071,.730455,.363945,250],
    ['pasture',sprig,-.09,1.02454,.526751,200],
    ['thyme',cushion,-.02,.182746,.237652,900],
  ]){
    const g=make(),{index,attributes:{position:p,normal:n}}=g;
    assert.ok(index.count/3<limit);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    const rooted=new Set(),edges=Array.from({length:p.count},()=>[]);
    let radius=0;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<0){
        rooted.add(i);
        if(name==='thyme')assert.ok(Math.hypot(p.getX(i),p.getZ(i))*2/3<-p.getY(i));
        if(name==='pasture')assert.ok(p.getX(i)===0&&p.getZ(i)===0,'vertical distance fade');
      }
      radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)));
    }
    const face=new Triangle(),v=new Vector3(),normal=new Vector3();
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      face.setFromAttributeAndIndices(p,a,b,c);
      assert.ok(face.getArea()>1e-6,name+' sliver '+i/3);
      normal.set(0,0,0);
      for(const j of [a,b,c]){
        edges[j].push(a,b,c);
        normal.add(v.fromBufferAttribute(n,j));
      }
      assert.ok(face.getNormal(v).dot(normal)>0,name+' reversed face '+i/3);
    }
    // Positional contact alone can split when a vertex is bent by wind.
    for(const i of rooted)for(const j of edges[i])rooted.add(j);
    assert.equal(rooted.size,p.count,name+' loose vertices');
    g.computeBoundingBox();
    assert.ok(Math.abs(radius-spread)<.00001);
    assert.ok(Math.abs(g.boundingBox.min.y-low)<.00001&&Math.abs(g.boundingBox.max.y-high)<.00001);
  }
});

test('summer scrub has two continuous sprays and a plain white texel for stubble',async()=>{
  const {scrubSurface}=await import('../src/world/basin-scrub.js');
  const {map,alphaTest}=scrubSurface(),{width:w,height:h,data}=map.image;
  assert.ok(map.generateMipmaps&&alphaTest>0);
  for(const [u,v] of [[0,0],[.5,.5]]){
    const i=4*(w*u+w*h*v);
    assert.deepEqual(Array.from(data.slice(i,i+4)),[255,255,255,255]);
  }
  // Follow only opaque pixels *inside* each two-triangle UV footprint.
  for(const sign of [-1,1]){
    const pixels=new Set(),attached=new Set();
    let count=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=((i+.5)/w-.5)/.44,y=sign*((j+.5)/h-.5)/.46;
      const limit=Math.min(y/(.19/.46),(1-y)/(1-.19/.46));
      if(Math.abs(x)>limit)continue;
      count++;
      const p=i+j*w;
      if(data[p*4+3]<255*alphaTest)continue;
      pixels.add(p);
      if(y<.045)attached.add(p);
    }
    assert.ok(pixels.size>.40*count&&pixels.size<.8*count);
    for(const p of attached)for(const n of [p-1,p+1,p-w,p+w])if(pixels.has(n))attached.add(n);
    assert.equal(attached.size,pixels.size);
  }
  map.dispose();
});

test('summer scrub never paints the other meadow plants or disposes their material',async()=>{
  const {pastureScrub}=await import('../src/world/pasture-scrub.js');
  const {MeshStandardMaterial}=await import('three/webgpu');
  const meadow=new MeshStandardMaterial({side:DoubleSide,vertexColors:true});
  meadow.name='summer-meadow';
  meadow.userData.groundFlora=true;
  const mesh=pastureScrub(()=>1,()=>{},meadow);
  assert.equal(mesh.material.name,meadow.name);
  assert.equal(mesh.material.userData.groundFlora,true);
  assert.equal(meadow.map,null);
  assert.equal(meadow.alphaTest,0);
  let disposed=0;
  mesh.material.map.addEventListener('dispose',()=>disposed++);
  mesh.material.addEventListener('dispose',()=>disposed++);
  meadow.addEventListener('dispose',()=>disposed+=10);
  mesh.dispose();
  assert.equal(disposed,2);
  mesh.geometry.dispose();
  meadow.dispose();
});

test('distant sprays stay opaque at the fork down to the final mip',async()=>{
  const {scrubSurface}=await import('../src/world/basin-scrub.js');
  const {map,alphaTest}=scrubSurface();
  let {width:w,height:h,data}=map.image;
  let a=data.filter((v,i)=>i%4===3);
  for(;;){
    const x=w>>1,y=h>>1;
    const read=(i,j)=>a[Math.max(0,j)*w+Math.max(0,i)];
    const mid=(read(x-1,y-1)+read(x,y-1)+read(x-1,y)+read(x,y))/4;
    assert.ok(mid>255*alphaTest,'gap at '+w+' × '+h);
    if(h===1)break;
    const next=[];
    for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){
      const r=Math.min(i+1,w-1);
      next.push(Math.round((read(i,j)+read(r,j)+read(i,j+1)+read(r,j+1))/4));
    }
    a=next;w=Math.max(1,w>>1);h>>=1;
  }
  map.dispose();
});

test('pasture leaf and seed colours stay within range at maximum stand brightness',async()=>{
  const {sprig}=await import('../src/world/pasture-scrub.js');
  const g=sprig(),c=g.attributes.color;
  const {pasture,straw}=species.scrub;
  for(const tint of [...pasture,straw]){
    const rgb=linear(tint);
    assert.ok(c.array.every((v,i)=>v>=0&&v*rgb[i%3]*1.19<=1));
  }
  g.dispose();
});

test('the summit thyme keeps its mound on a single light mesh with small terminal pairs',async()=>{
  const {cushion}=await import('../src/world/civic-plants.js');
  const g=cushion(),p=g.attributes.position,face=new Triangle();
  let area=0,top=0,ends=0;
  assert.ok(g.index.count/3<=570&&p.count<950);
  for(let i=0;i<g.index.count;i+=3){
    face.setFromAttributeAndIndices(p,g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2));
    const a=face.getArea();
    area+=a;
    if(face.getMidpoint(new Vector3()).y>.104)top+=a;
    const {a:x,b:y,c:z}=face;
    const length=Math.max(x.distanceTo(y),y.distanceTo(z),z.distanceTo(x));
    if(length>=.004&&length<=.010&&x.y>0&&y.y>0&&z.y>0)ends++;
  }
  assert.ok(area>.23&&top>.07);
  assert.ok(ends>=32,'both leaves at each central tip');
  g.dispose();
});

test('the denser river clumps stay attached through the leaf shader’s wind cycle',async()=>{
  const {hardRush,loosestrife}=await import('../src/world/bank-herbs.js');
  const {ilissosSedge}=await import('../src/world/ilissos-margins.js');
  for(const [make,ymin,ymax,spread,limit] of [
    [hardRush,-.12,.994096,.32,110],
    [loosestrife,-.12,.93,.19,110],
    [ilissosSedge,-.085,.993035,1.17,120],
  ]){
    const g=make(),{position:p,normal:n,uv}=g.attributes,original=p.clone();
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.min.y-ymin)<1e-6&&Math.abs(g.boundingBox.max.y-ymax)<1e-6);
    assert.ok(g.index.count<=3*limit);
    let tips=0;
    for(let i=0;i<p.count;i++){
      assert.ok(Math.hypot(p.getX(i),p.getZ(i))<spread);
      // The groundFlora shader uses the clump normal on both faces.
      assert.ok(n.getY(i)>(make===ilissosSedge?.6:.59));
      if(uv?.getY(i)===1)tips++;
    }
    if(make===ilissosSedge)assert.equal(tips,29+2,'blades and both faces of the old spike');
    if(make===hardRush){
      let crossed=0;
      for(let i=0;i<g.index.count;i+=3){
        const y=[0,1,2].map(k=>p.getY(g.index.getX(i+k)));
        if(Math.min(...y)<.2&&Math.max(...y)>.2)crossed++;
      }
      assert.equal(crossed,8*6+13*2,'twenty-one culms at 20 cm');
    }
    assert.equal(unrootedFaces(g).length,0);
    // The anchor offset is a common phase shift. Sweep a complete
    // period, retaining the position-dependent motion of every corner.
    for(let j=0;j<16;j++){
      for(let i=0;i<p.count;i++){
        const x=original.getX(i),y=original.getY(i),z=original.getZ(i);
        const t=Math.min(1,Math.max(0,y/1.4));
        const sway=Math.sin(j*Math.PI/8+.61*x+.94*y+.81*z)*t*t*(3-2*t);
        p.setXYZ(i,x+.013*sway,y,z+.007*sway);
      }
      assert.equal(unrootedFaces(g).length,0,make.name+' wind phase '+j);
    }
    g.dispose();
  }
});

test('every visible lythrum petal and leaf pixel joins its stem or node',async()=>{
  const {library}=await import('../src/plants/library.js');
  const [g,{map,alphaTest}]=await library.loosestrife[0].make();
  assert.equal(alphaTest,.32,'match the live riparian material');
  const {uv}=g.attributes,{width:w,height:h,data}=map.image;
  let sockets=0,folds=0;
  for(let i=0;i<uv.count;i++){
    if(uv.getY(i)===332/512){
      sockets++;
      assert.equal(g.index.array.filter(k=>k===i).length,2,'fold or small axillary blade');
    }
    if(uv.getY(i)===502/512&&uv.getX(i)===.5)folds++;
  }
  assert.equal(sockets,40);
  assert.equal(folds,20);
  for(const centre of [96,256,416]){
    const visible=new Set(),linked=new Set(),leaf=centre===256;
    const start=leaf?332:0,end=leaf?502:h-1;
    for(let y=start;y<=end;y++)for(let x=centre-96;x<centre+96;x++){
      if(leaf&&Math.abs((x+.5-centre)/42)>(y+.5-start)/170)continue;
      const k=w*y+x;
      if(data[4*k+3]<alphaTest*255)continue;
      visible.add(k);
      if(y<=start+3&&Math.abs(centre-x)<4)linked.add(k);
    }
    assert.ok(visible.size>(leaf?3000:25000));
    for(const p of linked)for(const n of [p-1,p+1,p-w,p+w])if(visible.has(n))linked.add(n);
    assert.equal(linked.size,visible.size,'atlas island at '+centre);
  }
  g.dispose();
  map.dispose();
});

test('low Vitex pairs stay above soil and within all four original crowns',async()=>{
  const {vitex,vitexSurface}=await import('../src/world/vitex.js');
  const {library}=await import('../src/plants/library.js');
  const [study,look]=await library.vitex[0].make();
  assert.equal(look.map,vitexSurface().map,'the photograph needs the city cutout');
  assert.equal(look.alphaTest,vitexSurface().alphaTest);
  study.dispose();
  for(const [seed,radius,height] of [
    ['vitex/0',.724572,1.110847],['vitex/1',.824329,1.077246],
    ['vitex/2',.648512,1.087666],['vitex/river',.722080,1.151701],
  ]){
    const g=vitex(seed),{position:p,uv}=g.attributes;
    let reach=0,leaflets=0;
    for(let i=0;i<p.count;i++){
      reach=Math.max(reach,Math.hypot(p.getX(i),p.getZ(i)));
      if(uv.getX(i)<.5)assert.ok(p.getY(i)>.11);
      if(uv.getX(i)===.25&&uv.getY(i)<.04)leaflets++;
    }
    g.computeBoundingBox();
    assert.equal(leaflets,56*5);
    assert.ok(Math.abs(g.boundingBox.max.y-height)<1e-6);
    assert.ok(Math.abs(reach-radius)<1e-6);
    assert.ok(g.index.count/3<=844);
    g.dispose();
  }
});

test('the river flowers keep a continuous axis and leaf socket when the atlas shrinks',async()=>{
  const {library}=await import('../src/plants/library.js');
  const [g,{map,alphaTest}]=await library.loosestrife[0].make();
  const {data,width:size,height}=map.image;
  assert.equal(size,512);
  assert.equal(height,size);
  assert.equal(alphaTest,.32);
  assert.ok(map.generateMipmaps);
  let alpha=data.filter((_,i)=>i%4===3);
  // Mirror clamped bilinear sampling at each mip. Interpolating two
  // passing levels also keeps the axis visible between those levels.
  for(let w=size;w>=1;w>>=1){
    const clamp=i=>Math.max(0,Math.min(w-1,i));
    const at=(x,y)=>alpha[clamp(y)*w+clamp(x)];
    function sample(u,v){
      const x=u*w/size-.5,y=v*w/size-.5,i=Math.floor(x),j=Math.floor(y);
      const t=x-i,r=y-j;
      const row=j=>(1-t)*at(i,j)+t*at(i+1,j);
      return ((1-r)*row(j)+r*row(j+1))/255;
    }
    assert.ok(sample(256,256)>=alphaTest,'stem at '+w);
    for(const [axis,start,end] of [[96,0,432],[416,0,432],[256,332,460]]){
      // Include texel centres where the slope changes, plus both ends.
      for(let v=start;v<=end;v+=.5){
        const a=sample(axis,v);
        assert.ok(a>=alphaTest,'gap on '+axis+' at row '+v+', mip '+w+', opacity '+a);
      }
    }
    if(w>=16){
      for(const edge of [0,191,320,511]){
        assert.ok(sample(edge,32)<alphaTest,'clear margin around spike '+edge+' at '+w);
      }
    }
    const next=new Uint8Array(w*w/4);
    for(let j=0;j<w;j+=2)for(let i=0;i<w;i+=2)
      next[j/2*w/2+i/2]=Math.round((at(i,j)+at(i+1,j)+at(i,j+1)+at(i+1,j+1))/4);
    alpha=next;
  }
  g.dispose();
  map.dispose();
});

test('hanging vine keeps five seeded canes and connects each leaf and fruit stalk',async()=>{
  const {vineCurtainGrowth,buildVineCurtainGeo}=await import('../src/plants/curtains.js');
  const growth=vineCurtainGrowth();
  const {canes,leaves,fruit}=growth;
  assert.deepEqual(growth,vineCurtainGrowth());
  assert.deepEqual(canes.map(path=>path.at(-1).map(Math.round)),[[92,418],[158,403],[265,455],[282,457],[415,381]]);
  assert.equal(leaves.length,90);
  assert.equal(fruit.length,6);
  assert.ok(canes.every(path=>path[0][1]===0&&path.length===10));
  // Check each node on the actual supporting segment. A leaf merely
  // within the bounding box of a cane can still hang in air.
  function onWood({x,y}){
    return canes.some(path=>path.slice(1).some(([u,v],i)=>{
      const [a,b]=path[i];
      return y>=b&&y<=v&&Math.abs(a+(y-b)*(u-a)/(v-b)-x)<1e-8;
    }));
  }
  for(const leaf of leaves){
    assert.ok(onWood(leaf));
    const {x,y,lx,ly,angle,size,light}=leaf;
    assert.ok(Math.hypot(lx-x,ly-y)<size*1.25);
    assert.ok(size>0&&light>=0&&light<=1);
    for(const [u,v] of species.vine.outline){
      const a=u*(.76+.38*light);
      const X=lx+size*(a*Math.cos(angle)-v*Math.sin(angle));
      const Y=ly+size*(a*Math.sin(angle)+v*Math.cos(angle));
      assert.ok(Math.min(X,Y,512-X,512-Y)>512*.01,'leaf clipped by UV margin');
    }
  }
  const {grapeCurtains}=await import('../src/world/retained-ivy.js');
  const sites=grapeCurtains(()=>0);
  for(const bunch of fruit){
    assert.ok(onWood(bunch));
    const leaf=leaves.find(l=>l.x===bunch.x&&l.y===bunch.y);
    assert.ok(leaf&&!leaf.tendril,'cluster and tendril at one node');
    assert.ok((leaf.lx-leaf.x)*(bunch.bx-bunch.x)<0,'bunch belongs opposite leaf');
    assert.equal(bunch.berries.length,26);
    const connected=new Set();
    // The stalk ends at bx, by+5. The vertical segment from by runs
    // through the shoulder. All ellipses share the same aspect ratio.
    for(const b of bunch.berries){
      assert.ok(Math.min(b.x,b.y,512-b.x,512-b.y)>Math.max(b.rx,b.ry)+512*.01);
      const y=Math.max(bunch.by,Math.min(bunch.by+5,b.y));
      if(Math.hypot((b.x-bunch.bx)/b.rx,(b.y-y)/b.ry)<1)connected.add(b);
      for(const [,,,,,sx,sy] of sites){
        const width=2*b.rx*2900*sx/(512*.98),height=2*b.ry*2650*sy/(512*.98);
        assert.ok(width>9&&width<22&&height>10&&height<24,'berry size on a wall');
        assert.ok(width/height>.81&&width/height<1.12,'berry stretched by support');
      }
    }
    for(const a of connected)for(const b of bunch.berries){
      if(Math.hypot((a.x-b.x)/(a.rx+b.rx),(a.y-b.y)/(a.ry+b.ry))<1)connected.add(b);
    }
    assert.equal(connected.size,bunch.berries.length,'berry detached from cluster');
  }
  const g=buildVineCurtainGeo(),uv=g.attributes.uv;
  assert.equal(g.index.count,24);
  for(let j=0;j<6;j++){
    assert.ok(Math.abs(uv.getX(j)+uv.getX(j+6)-1)<1e-6);
    assert.equal(uv.getY(j),uv.getY(j+6));
  }
  g.dispose();
});

// Resolve connected faces so a bright cap alone cannot hide a loose fruit.
// The only component that spans the basket is its dark supporting layer.
test('market fruit stays seated, coloured and at the original height in both versions',async()=>{
  const {basketFill}=await import('../src/city/market-wares.js');
  const crops=[
    ['olive',.610994756,9090,9090,230],
    ['fig',.664499700,6834,2214,50],
    ['pomegranate',.695588887,2834,1154,20],
  ];
  for(const [kind,top,full,small,minimum] of crops){
    let pieceCount;
    for(const compact of [false,true]){
      const g=basketFill(kind,{compact}),again=basketFill(kind,{compact});
      const {position:p,normal:n,color}=g.attributes,indices=g.index.array;
      assert.ok(indices.length/3<=(compact?small:full),kind);
      for(const a of [p,n,color,g.attributes.uv])assert.ok(a.array.every(Number.isFinite));
      assert.deepEqual(indices,again.index.array);
      assert.deepEqual(color.array,again.attributes.color.array);
      assert.deepEqual(p.array,again.attributes.position.array);
      g.computeBoundingBox();
      assert.equal(g.boundingBox.min.y,Math.fround(.4465));
      assert.equal(g.boundingBox.max.y,Math.fround(top));
      const parent=Array.from({length:p.count},(_,i)=>i);
      const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
      const v=parent.map(i=>new Vector3().fromBufferAttribute(p,i));
      const faces=new Map();
      for(let i=0;i<indices.length;i+=3){
        const a=indices[i],b=indices[i+1],c=indices[i+2];
        assert.ok(new Triangle(v[a],v[b],v[c]).getArea()>1e-11);
        parent[root(b)]=parent[root(c)]=root(a);
      }
      for(const i of parent.keys()){
        assert.ok(Math.abs(new Vector3().fromBufferAttribute(n,i).length()-1)<.001);
        const id=root(i);
        if(!faces.has(id))faces.set(id,[]);
        faces.get(id).push(i);
      }
      const base=root(v.findIndex(q=>q.y===g.boundingBox.min.y)),bed=[];
      for(let i=0;i<indices.length;i+=3){
        if(root(indices[i])===base)
          bed.push(new Triangle(v[indices[i]],v[indices[i+1]],v[indices[i+2]]));
      }
      faces.delete(base);
      assert.ok(faces.size>=minimum);
      if(pieceCount!==undefined)assert.equal(faces.size,pieceCount);
      pieceCount=faces.size;
      const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3(),tones=new Set();
      for(const ids of faces.values()){
        const xyz=ids.map(i=>v[i]).sort((a,b)=>a.y-b.y);
        const seated=xyz.some(q=>{
          ray.origin.set(q.x,1,q.z);
          return bed.some(({a,b,c})=>ray.intersectTriangle(a,b,c,false,hit)&&hit.y-q.y>.0001);
        });
        assert.ok(seated,kind+' loose at '+xyz[0].toArray());
        const pigment=ids.reduce((s,i)=>s+color.getY(i)/color.getX(i),0)/ids.length;
        tones.add(pigment.toFixed(2));
      }
      assert.ok(tones.size>=4,kind+' needs varied skins');
      g.dispose();again.dispose();
    }
  }
});

// The old exposed calyx was only a skirt, invisible down the fruit axis.
test('five dry sepal tips enclose a cup in both market pomegranate meshes',async()=>{
  const {basketFill}=await import('../src/city/market-wares.js');
  const {Color}=await import('three');
  for(const compact of [false,true]){
    const g=basketFill('pomegranate',{compact});
    const {position:p,normal:n,color}=g.attributes,idx=g.index.array;
    if(compact){
      // Brightest existing honey-gold multiplier on the small loads.
      const tint=new Color(0xc7a15b);
      for(let i=0;i<p.count;i++)
        assert.ok(color.getY(i)*tint.g<=1,'overbright green in the skin');
    }
    const vector=(a,i)=>new Vector3().fromBufferAttribute(a,i);
    // The twenty complete pieces come after the concealed shoulders.
    const size=compact?22:52,triangles=compact?40:100;
    for(let f=1;f<=20;f++){
      const start=p.count-f*size,end=start+size;
      const foot=vector(p,start),eye=vector(p,end-(compact?6:1));
      const axis=eye.clone().sub(foot).normalize();
      const tips=new Set(),edges=new Map();
      for(let i=idx.length-f*triangles*3,j=0;j<triangles;i+=3,j++){
        const ids=[idx[i],idx[i+1],idx[i+2]];
        for(let k=0;k<3;k++){
          const a=ids[k],b=ids[(k+1)%3];
          assert.ok(a>=start&&a<end);
          const key=Math.min(a,b)+' '+Math.max(a,b);
          edges.set(key,(edges.get(key)||0)+(a<b?1:-1));
        }
        const points=ids.map(i=>vector(p,i));
        const face=new Triangle(...points).getNormal(new Vector3());
        if(!points.some(v=>v.clone().sub(eye).dot(axis)>.006))continue;
        const normals=ids.reduce((q,i)=>q.add(vector(n,i)),new Vector3());
        assert.ok(face.dot(normals)>0,'inverted sepal shading');
        if(face.dot(axis)>0)
          points.forEach((q,k)=>{if(q.sub(eye).dot(axis)>.006)tips.add(ids[k])});
      }
      assert.equal(tips.size,5,'five front-facing tips around the mouth');
      assert.ok([...edges.values()].every(k=>k===0),'open edge on fruit '+f);
    }
    g.dispose();
  }
});

test('the hidden fruit support reaches the weave of both tall baskets',async()=>{
  const {basketFill,produceBasket}=await import('../src/city/market-wares.js');
  const {LatheGeometry,Vector2}=await import('three');
  // District vessel profile, buildWickerBasketGeo in athens_living_props.
  const profile=[[0,0],[.19,0],[.24,.20],[.30,.44],[.33,.52],[.31,.56],
    [.27,.54],[.24,.44],[.18,.14],[0,.14]].map(([x,y])=>new Vector2(x,y));
  const mat=new MeshBasicMaterial({side:DoubleSide});
  const vessels=[produceBasket(),new LatheGeometry(profile,16)].map(g=>new Mesh(g,mat));
  const ray=new Raycaster();
  for(const kind of ['olive','fig','pomegranate'])for(const compact of [false,true]){
    const g=basketFill(kind,{compact}),p=g.attributes.position;
    const contacts=[0,0];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z);
      if(d<.249||p.getY(i)>.49)continue;
      ray.set(new Vector3(0,p.getY(i),0),new Vector3(x/d,0,z/d));
      for(const [k,mesh] of vessels.entries()){
        const hits=ray.intersectObject(mesh);
        assert.ok(hits.length>=2);
        if(hits[0].distance<d)contacts[k]++;
        assert.ok(hits.at(-1).distance>d,'fruit through the weave');
      }
    }
    assert.ok(contacts.every(k=>k>=3),kind+' has no support');
    g.dispose();
  }
  for(const mesh of vessels)mesh.geometry.dispose();
  mat.dispose();
});

// Envelope limits come from the five original seeded meshes. The shader
// bends a vertex by height squared, so a nearby but unshared tip can slip.
test('civic grass keeps the seeded heights, material inputs and per-instance budgets',async()=>{
  const models=await import('../src/world/civic-plants.js');
  const checks=[
    ['strawClump','Smilo and dead annual grass',-.092905,.622994,.428571,333],
    ['strawFar','Smilo at a distance',-.047300,.324214,.428705,20],
    ['sward','Dry sward',-.046872,.104112,.457252,74],
    ['barley','Wall barley',-.020000,.248799,.327237,204],
    ['trampledMat','Bermuda grass and knotgrass',-.006076,.033661,.559193,219],
  ];
  for(const [key,name,low,top,radius,budget] of checks){
    const g=models[key](),{position:p,normal:n,color:c}=g.attributes;
    assert.equal(g.name,name);
    assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position']);
    assert.ok(g.index.count/3<=budget);
    assert.ok(c.array.every(x=>x>=0&&1.16*x<=1));
    assert.ok(p.array.every(Number.isFinite));
    g.computeBoundingBox();
    const box=g.boundingBox;
    assert.ok(Math.abs(box.min.y-low)<1e-6&&Math.abs(box.max.y-top)<1e-6,key);
    const v=new Vector3();
    for(let i=0;i<p.count;i++){
      assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=radius,key);
      assert.ok(Math.abs(v.fromBufferAttribute(n,i).length()-1)<1e-5,key);
    }
    assert.ok(g.index.array.every(i=>i<p.count));
  }
});

test('grass blades, spent ears and panicle branches share a rooted path through the wind',async()=>{
  const models=await import('../src/world/civic-plants.js');
  for(const key of ['strawClump','strawFar','sward','barley','trampledMat']){
    const g=models[key](),{position,normal}=g.attributes;
    const xyz=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i));
    const edges=xyz.map(()=>[]),roots=new Set();
    const face=new Triangle(),light=new Vector3(),v=new Vector3();
    // civic-growth seats the origin 8 mm down and rejects grades at
    // 0.2 m rise across 0.3 m. Each part needs a root at a conservative
    // 1.45 scale even when the surface falls away from the centre.
    for(const [i,p] of xyz.entries()){
      if(p.y<0&&1.45*(p.y+Math.hypot(p.x,p.z)*2/3)<.008)roots.add(i);
    }
    for(let i=0;i<g.index.count;i+=3){
      const ids=[0,1,2].map(k=>g.index.getX(i+k));
      const points=ids.map(j=>xyz[j]);
      light.set(0,0,0);
      for(const j of ids){
        edges[j].push(...ids);
        light.add(v.fromBufferAttribute(normal,j));
      }
      face.set(...points);
      assert.ok(face.getNormal(v).dot(light)>0,key+' winding');
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        const wind=points.map(p=>{
          const d=3.4*.196*Math.max(0,p.y)**2;
          return new Vector3(p.x+Math.cos(a)*d,p.y,p.z+Math.sin(a)*d);
        });
        assert.ok(face.set(...wind).getArea()>1e-6,key+' collapsed face');
      }
    }
    for(const j of roots)for(const k of edges[j])roots.add(k);
    assert.equal(roots.size,position.count,key+' detached vertices');
  }
});

test('the 20-face smilo proxy retains leaf cover from every side at the 17 m handoff',async()=>{
  const {strawClump,strawFar}=await import('../src/world/civic-plants.js');
  const near=strawClump(),far=strawFar();
  // Compare area of projected triangles before occlusion, clipped
  // to flat soil at the handoff. Field images check the actual outline.
  const t=(Math.hypot(17,1.688)-12)/8,ground=.008/(1-t*t*(3-2*t));
  function projected(g,yaw){
    const p=g.attributes.position,v=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
    const tri=new Triangle(),normal=new Vector3();
    let sum=0;
    for(let i=0;i<g.index.count;i+=3){
      tri.setFromAttributeAndIndices(p,g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2));
      const [a,b,c]=[tri.a.y,tri.b.y,tri.c.y].sort((x,y)=>x-y);
      if(c<=ground)continue;
      const fraction=a>=ground?1:b<=ground?(c-ground)**2/((c-a)*(c-b)):
        1-(ground-a)**2/((b-a)*(c-a));
      sum+=fraction*tri.getArea()*Math.abs(tri.getNormal(normal).dot(v));
    }
    return sum;
  }
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/16,ratio=projected(far,angle)/projected(near,angle);
    assert.ok(ratio>.65&&ratio<1.35,'projected cover ratio '+ratio);
  }
});

// These dimensions come from the old fifteen plantings. The five seeds
// are selected in public-places. Each triplet reads left to right.
const doorTops=[
  [.5360410,.5704485,.4929424],[.5619168,.6311436,.5778262],
  [.6346086,.5604318,.5058867],[.5384602,.5410665,.6416372],[.5412309,.5232967,.5352309],
];
const doorRadii=[
  [.2479051,.2557641,.2279140],[.2968728,.2788137,.2817160],
  [.2996712,.2895231,.2540545],[.2351906,.2505716,.3030693],[.2966671,.2245241,.2646943],
];

test('door groups keep the fifteen clay profiles, heights and original random streams',async()=>{
  const {blossomModel,doorPlant}=await import('../src/world/blossom.js');
  for(const [seed,tops] of doorTops.entries()){
    const r=new RNG('pots/'+seed),old=kit('pots/'+seed);
    const g=blossomModel('pots',seed),{position:p,normal:n,color:c}=g.attributes;
    assert.equal(g.index,null);
    assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position']);
    assert.ok(p.count/3<=4400);
    assert.deepEqual(p.array,blossomModel('pots',seed,true).attributes.position.array);
    let start=1080;
    for(const [slot,x] of [-.36,.08,.46].entries()){
      const w=r.range(.12,.18),h=w*r.range(1.3,1.8),kind=(seed+2*slot)%5;
      old.turn([[0,0],[w*.62,0],[w,h],[w*1.12,h],[w*.9,h*.9],[0,h*.88]],[.46,.20,.093],[x,0,0],[],12);
      for(let j=0;j<34;j++){
        r.random();
        if(kind!==4&&j%2===0)for(let k=0;k<4;k++)r.random();
      }
      const plant=doorPlant(seed,slot).translate(x,.88*h,0).toNonIndexed();
      const end=start+plant.attributes.position.count;
      assert.deepEqual(p.array.subarray(3*start,3*end),plant.attributes.position.array);
      let height=0;
      for(let i=start;i<end;i++){
        height=Math.max(height,p.getY(i));
        assert.ok(Math.hypot(p.getX(i)-x,p.getZ(i))<=doorRadii[seed][slot]);
      }
      assert.ok(Math.abs(height-tops[slot])<1e-6);
      start=end;
    }
    assert.equal(start,p.count);
    const jars=old.done().attributes;
    assert.deepEqual(p.array.subarray(0,3240),jars.position.array);
    assert.deepEqual(n.array.subarray(0,3240),jars.normal.array);
    for(let i=0;i<1080;i+=30){
      assert.deepEqual(c.array.subarray(i*3,(i+24)*3),jars.color.array.subarray(i*3,(i+24)*3));
      assert.ok(c.getX(i+26)<c.getX(i+24),'darker soil in the middle');
    }
    // Put the ceramic bottoms just below y=0 for the triangle contact test.
    assert.equal(unrootedFaces(g.translate(0,-.0005,0)).length,0);
  }
});

test('every stock, rose and basil shoot meets the soil and lights correctly at both study distances',async()=>{
  const {doorPlant}=await import('../src/world/blossom.js');
  const names=['Rose cutting','Basil','Hoary stock','Rose cutting','Basil'];
  for(let seed=0;seed<5;seed++)for(let slot=0;slot<3;slot++){
    const near=doorPlant(seed,slot),far=doorPlant(seed,slot,true);
    assert.ok(far.index.count<near.index.count/2);
    for(const g of [near,far]){
      assert.equal(g.name,names[(seed+2*slot)%5]);
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
      assert.equal(unrootedFaces(g).length,0);
      const {position:p,normal:n,color:c}=g.attributes;
      assert.ok(c.array.every(x=>x>=0&&x<=1));
      const box=new Box3().setFromBufferAttribute(p);
      assert.ok(box.min.y<-.006&&box.min.y>-.025);
      assert.ok(Math.abs(box.max.y-near.boundingBox.max.y)<1e-6);
      const at=(i,a)=>new Vector3().fromBufferAttribute(a,g.index.getX(i));
      for(let i=0;i<g.index.count;i+=3){
        const a=at(i,p),cross=at(i+1,p).sub(a).cross(at(i+2,p).sub(a));
        assert.ok(cross.lengthSq()>1e-14);
        assert.ok(cross.dot(at(i,n).add(at(i+1,n)).add(at(i+2,n)))>0,g.name+' face '+i/3);
      }
    }
  }
});


// A path to the jar can also be a stem or blade going through fired clay.
// Test the actual sloped cap and both sides of the lip independently.
test('only basal stalks pierce the soil and no leaf cuts the clay of any jar',async()=>{
  const {pots,doorPlant}=await import('../src/world/blossom.js');
  function faces(g,limit=g.index.count){
    const point=i=>new Vector3().fromBufferAttribute(g.attributes.position,g.index?.getX(i)??i);
    const out=[];
    for(let i=0;i<limit;i+=3){
      const vertices=[point(i),point(i+1),point(i+2)];
      const triangle=new Triangle(...vertices);
      if(triangle.getArea()>1e-12)out.push({id:i/3,vertices,box:new Box3().setFromPoints(vertices)});
    }
    return out;
  }
  const ray=new Ray(),hit=new Vector3();
  function crosses(a,b){
    return a.vertices.some((p,i)=>{
      const q=a.vertices[(i+1)%3];
      ray.origin.copy(p);
      ray.direction.subVectors(q,p).normalize();
      return ray.intersectTriangle(...b.vertices,false,hit)&&hit.distanceTo(p)<=p.distanceTo(q)+1e-9;
    });
  }
  for(let seed=0;seed<5;seed++){
    const jars=pots(seed),pieces=faces(jars,1080);
    const p=jars.attributes.position;
    for(const [slot,x] of [-.36,.08,.46].entries()){
      const soil=p.getY(360*slot+26);
      for(const far of [false,true]){
        const plant=doorPlant(seed,slot,far).translate(x,soil,0);
        const key=[seed,slot,plant.name,far?'far':'near'].join(' ');
        const deep=new Set(),atSoil=new Set();
        for(const face of faces(plant)){
          if(face.box.min.y<soil-.006)deep.add(face.id);
          for(const part of pieces){
            if(!face.box.intersectsBox(part.box)||!(crosses(face,part)||crosses(part,face)))continue;
            assert.equal(Math.floor(part.id/120),slot,key+' crosses another jar');
            assert.ok(part.id%10>=8,key+' blade '+face.id+' through clay '+part.id);
            atSoil.add(face.id);
          }
        }
        const shoots={'Basil':10,'Hoary stock':9,'Rose cutting':7};
        assert.equal(deep.size,shoots[plant.name]*(far?2:4),key+' root faces');
        assert.deepEqual(atSoil,deep,key+' on the growing medium');
      }
    }
  }
});

// Wall plants are flattened for the shared small-kit material. Matching
// Float32 vertices alone must lead from every face to a root. A leaf
// brushing another branch is not a substitute for a petiole.
function supportedFaces(g,ground=0){
  const {position:p,normal:n,color:c}=g.attributes;
  const count=(g.index?.count??p.count)/3;
  const soil=count,links=Int32Array.from({length:count+1},(_,i)=>i);
  const root=i=>{while(links[i]!==i)i=links[i]=links[links[i]];return i};
  const join=(i,j)=>{i=root(i);j=root(j);links[Math.max(i,j)]=Math.min(i,j)};
  const first=new Map(),feet=new Set();
  const a=new Vector3(),b=new Vector3(),d=new Vector3(),u=new Vector3(),v=new Vector3();
  for(let f=0;f<count;f++){
    u.set(0,0,0);
    for(let k=0;k<3;k++){
      const i=g.index?.getX(3*f+k)??3*f+k;
      const q=(k===0?a:k===1?b:d).fromBufferAttribute(p,i);
      const key=q.x+','+q.y+','+q.z;
      if(q.y<=ground){join(f,soil);feet.add(key)}
      if(first.has(key))join(f,first.get(key));else first.set(key,f);
      u.add(v.fromBufferAttribute(n,i));
    }
    b.sub(a).cross(d.sub(a));
    if(!(b.lengthSq()>4e-24&&b.dot(u)>=-1e-14))assert.fail('Collapsed or backward face '+f);
  }
  assert.ok(c.array.every(q=>q>=0&&q<=1));
  const base=root(soil);
  for(let i=0;i<count;i++)if(root(i)!==base)assert.fail('Unattached face '+i);
  return feet;
}

// Orthographic front view with a 25 mm sample spacing. Count covered
// cells only once, so a stack of coincident leaves cannot pass this test.
// Of a leaf cut from a chart (plants/leaf-chart.js) only the blade counts.
function wallCover(g,uv=g.attributes.uv,kind='vine',chart=uv&&leafChart(kind).image){
  const p=g.attributes.position,pixels=new Uint8Array(256*160),mask=new Uint8Array(64*40);
  const x=i=>p.getX(i)*40+128,y=i=>p.getY(i)*40;
  for(let i=0;i<p.count;i+=3){
    const a=x(i),b=y(i),c=x(i+1),d=y(i+1),e=x(i+2),f=y(i+2);
    const side=Math.sign((c-a)*(f-b)-(d-b)*(e-a));
    if(side===0)continue;
    const area=(c-a)*(f-b)-(d-b)*(e-a),solid=(u,v)=>{
      if(!uv)return true;
      const s=((c-u)*(f-v)-(d-v)*(e-u))/area,t=((e-u)*(b-v)-(f-v)*(a-u))/area,w=1-s-t;
      const at=k=>Math.max(0,Math.min(.9999,s*uv.array[2*i+k]+t*uv.array[2*i+2+k]+w*uv.array[2*i+4+k]));
      return chart.data[((at(1)*chart.height|0)*chart.width+(at(0)*chart.width|0))*4+3]>114;
    };
    for(let v=Math.floor(Math.min(b,d,f))+.5;v<=Math.max(b,d,f);v++)
    for(let u=Math.floor(Math.min(a,c,e))+.5;u<=Math.max(a,c,e);u++){
      if(side*((c-a)*(v-b)-(d-b)*(u-a))>=0&&side*((e-c)*(v-d)-(f-d)*(u-c))>=0&&
        side*((a-e)*(v-f)-(b-f)*(u-e))>=0&&solid(u,v))pixels[(v|0)*256+(u|0)]=1;
    }
  }
  for(let v=0;v<160;v++)for(let u=0;u<256;u++)mask[(v>>2)*64+(u>>2)]+=pixels[v*256+u];
  return mask;
}

test('wall canes hold every leaf and retain their silhouette at the detail change',async()=>{
  const {blossomModel}=await import('../src/world/blossom.js');
  const tops={
    pea:[2.686551,3.328094,2.622540,3.301276,2.695829],
    rose:[2.718520,3.298335,2.701214,3.324508,2.702477],
    bindweed:[2.722645,3.305602,2.706762,3.332534,2.699531],
    vine:[2.579952,3.231672,2.593175,3.121126,2.637129],
    ivy:[2.564568,3.190288,2.595628,3.146442,2.607829],
  };
  for(const [kind,levels] of Object.entries(tops))for(const [seed,height] of levels.entries()){
    const near=blossomModel(kind,seed),far=blossomModel(kind,seed,true);
    for(const g of [near,far]){
      assert.equal(g.index,null);
      assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position',...kind==='ivy'||kind==='vine'?['uv']:[]]);
      g.computeBoundingBox();
      assert.equal(g.boundingBox.min.y,0);
      assert.ok(g.boundingBox.min.z>-.022,kind+' '+seed+' wall clearance');
      assert.ok(Math.abs(g.boundingBox.max.y-height)<.000002,kind+' '+seed+' height');
    }
    const feet=supportedFaces(near),farFeet=supportedFaces(far);
    assert.ok(farFeet.size>=9);
    for(const q of farFeet)assert.ok(feet.has(q),kind+' '+seed+' moved at the root');
    const n=near.attributes.position.count/3,f=far.attributes.position.count/3;
    // Shown within 30 m only. Natural leaf sizes need up to a tenth more faces.
    assert.ok(n<=60000&&f<.19*n,kind+' '+seed+' face budget');
    const a=wallCover(near,near.attributes.uv,kind==='ivy'?'ivy':'vine'),b=wallCover(far,far.attributes.uv,kind==='ivy'?'ivy':'vine');
    let common=0,whole=0,nearArea=0,farArea=0;
    for(let i=0;i<a.length;i++){
      common+=Math.min(a[i],b[i]);whole+=Math.max(a[i],b[i]);
      nearArea+=a[i];farArea+=b[i];
    }
    assert.ok(nearArea>1.45*1600,kind+' '+seed+' leaf area');
    assert.ok(common/whole>.54,kind+' '+seed+' crown changed');
    assert.ok(farArea/nearArea>.73&&farArea/nearArea<1.24,kind+' '+seed+' distant cover');
  }
});

// The two shared door forms face both ways across 1,989 front
// entrances. The nearest axes are 1.0398 m right and 1.584 m left.
// Include tall and low doors, distant tips and the whole triangle,
// even where a vertex alone would miss the centre of a passage.
test('climbers at doors keep a clear approach from either side',async()=>{
  const {blossomModel}=await import('../src/world/blossom.js');
  for(const kind of ['rose','pea','ivy','vine','bindweed'])
    for(const seed of [1,3])for(const far of [false,true]){
      const g=blossomModel(kind,seed,far);
      g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      assert.ok(min.x>-1.18&&max.x<.635,kind+' '+seed+' door clearance');
    }
});

// Orthographic view along -Z at 1 cm per sample. Account for leaves
// in front of petals. Counting petal faces misses a broad opaque card
// that blooms pink as soon as the distant model appears.
function pinkArea(g){
  const {position:p,color:c}=g.attributes;
  const z=new Float32Array(640*400).fill(-Infinity);
  const petals=new Uint8Array(z.length);
  for(let i=0;i<p.count;i+=3){
    const a=320+100*p.getX(i),b=100*p.getY(i);
    const u=320+100*p.getX(i+1)-a,v=100*p.getY(i+1)-b;
    const l=320+100*p.getX(i+2)-a,h=100*p.getY(i+2)-b;
    const det=u*h-v*l;
    if(Math.abs(det)<1e-10)continue;
    const right=Math.min(640,a+Math.max(0,u,l)),high=Math.min(400,b+Math.max(0,v,h));
    const left=Math.max(0,Math.floor(a+Math.min(0,u,l)))+.5;
    const low=Math.max(0,Math.floor(b+Math.min(0,v,h)))+.5;
    for(let y=low;y<high;y++)for(let x=left;x<right;x++){
      const s=((x-a)*h-(y-b)*l)/det,t=((y-b)*u-(x-a)*v)/det;
      if(s<0||t<0||s+t>1)continue;
      const w=1-s-t,at=(y|0)*640+(x|0);
      const d=w*p.getZ(i)+s*p.getZ(i+1)+t*p.getZ(i+2);
      if(d<=z[at])continue;
      z[at]=d;
      const R=w*c.getX(i)+s*c.getX(i+1)+t*c.getX(i+2);
      const G=w*c.getY(i)+s*c.getY(i+1)+t*c.getY(i+2);
      const B=w*c.getZ(i)+s*c.getZ(i+1)+t*c.getZ(i+2);
      petals[at]=R>G*1.5&&B>G*1.15?1:0;
    }
  }
  return petals.reduce((n,x)=>n+x,0);
}

test('distant pea flowers keep the area of the close racemes',async()=>{
  const {blossomModel}=await import('../src/world/blossom.js');
  for(let seed=0;seed<5;seed++){
    const a=pinkArea(blossomModel('pea',seed)),b=pinkArea(blossomModel('pea',seed,true));
    assert.ok(a>0&&b>0&&b/a>.67&&b/a<1.45,'pea '+seed+' close '+a+' distant '+b);
  }
});

// First 984 vertices come from the original two beams, four posts and
// seven crosspieces. Include the old kit stream and every timber colour.
function originalTrellis(kind,width){
  const k=kit('arbour/'+kind+width),w=width/2-.12,pole=[.20,.125,.066],h=3.05;
  for(const x of [-w,w]){
    for(const z of [-1.5,1.5])k.rod([x,-.9,z],[x,h,z],.062,pole,7,.05);
    k.rod([x,h,-1.8],[x,h,1.8],.052,pole,6);
  }
  for(let i=0;i<7;i++){
    const z=-1.65+i*3.3/6;
    k.rod([-w-.22,h+.07,z],[w+.22,h+.09,z],.034,pole,6);
  }
  return k.done();
}

test('lane arbours keep the original frame, tips and a connected roof above the walking line',async()=>{
  const {blossomModel}=await import('../src/world/blossom.js');
  const tops={
    vine:[[3.43366885,3.5220418],[3.42809296,3.49485731],[3.42964435,3.45668149],[3.4382813,3.46906829]],
    rose:[[3.50501513,3.52886009],[3.5626452,3.56100988],[3.51094103,3.48754835],[3.54130149,3.4998672]],
    pea:[[3.52992249,3.5606544],[3.51826191,3.48843217],[3.54283524,3.5241158],[3.52853012,3.53482533]],
  };
  for(const [kind,levels] of Object.entries(tops))for(const [i,width] of [2.6,3,3.4,3.6].entries()){
    const timber=originalTrellis(kind,width),label=kind+' '+width;
    const w=Math.fround(width/2-.12);
    assert.equal(timber.attributes.position.count,984);
    let first,initialFeet;
    for(const far of [false,true]){
      const g=blossomModel('arbour-'+kind,width,far);
      assert.equal(g.index,null);
      assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position',...kind==='vine'?['uv']:[]]);
      // The timber takes nothing from the chart.
      const leafMap=g.attributes.uv&&{array:g.attributes.uv.array.subarray(984*2)};g.deleteAttribute('uv');
      const p=g.attributes.position;
      assert.ok(p.count/3<=(far?9000:47000),label+' face budget');
      for(const [name,v] of Object.entries(g.attributes)){
        assert.deepEqual(v.array.subarray(0,984*3),timber.attributes[name].array,label+' '+name);
        v.array=v.array.subarray(984*3);
        v.count=v.array.length/3;
      }
      const feet=supportedFaces(g);
      assert.equal(feet.size,9,label+' root cross-sections');
      if(far)assert.deepEqual(feet,initialFeet,label+' base changed');
      else initialFeet=feet;
      for(const [x,z] of [[-w,-1.5],[w,1.5],[-w,1.5]])
        assert.ok(feet.has(x+',0,'+z),label+' lost its stock');
      const box=new Box3().setFromBufferAttribute(p);
      assert.equal(box.min.y,0);
      assert.ok(Math.abs(box.max.y-levels[i][+far])<.000001,label+' canopy height');
      const front=wallCover(g,leafMap);
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
        if(Math.abs(x)<.62&&y<2.60)assert.fail(label+' low over lane');
        p.setXYZ(j,x,z+2,y);
      }
      const under=wallCover(g,leafMap);
      // 1600 before the vine and pea leaves were brought to their natural size.
      assert.ok(under.reduce((a,b)=>a+b,0)>width*1.98*1560,label+' missing shade '+(under.reduce((a,b)=>a+b,0)/(width*1.98)).toFixed(0));
      if(!far){first=[front,under];continue}
      for(const [j,view] of [front,under].entries()){
        let a=0,b=0,common=0,total=0;
        for(let k=0;k<view.length;k++){
          const u=first[j][k],v=view[k];
          common+=Math.min(u,v);total+=Math.max(u,v);
          a+=u;b+=v;
        }
        assert.ok(common/total>(j?.79:.70),label+' outline changed');
        assert.ok(b/a>.82&&b/a<1.21,label+' distant cover '+(b/a).toFixed(2));
      }
    }
  }
});

// Regression probes from the first entrance screen, expressed in local
// canopy coordinates. The doorway opens toward the centre of the lane.
// A test fixture can move independently of the mutable city plan.
test('trained side shoots leave previously clear doorway approaches open',async()=>{
  const {arbour}=await import('../src/world/blossom.js');
  // Span, lateral position, longitudinal position, threshold above origin.
  // The next column selects the detail levels to test. The optional last
  // column checks a lower threshold inside an existing contact.
  const samples={
    pea:[
      // A low flower crossed this high threshold in the first pass.
      [2.6,1.3,.4043,.926538,'both',1.9],
      [2.6,-2.14937,0.77144,0.78628,'both'],
      [3.6,1.8,2.37547,1.30322,'both'],
      [3.4,-1.7,2.28153,0.39829,'both'],
      [2.6,1.57212,-2.18889,0.88875,'both'],
      [2.6,1.58877,0.56327,0.45673,'both'],
      [2.6,2.1429,2.19617,0.19083,'both'],
      [2.6,2.21985,-0.41367,0.25618,'both'],
      [3.6,1.8,-2.08378,0.50747,'both'],
      [3.6,-2.60856,-0.37771,0.30721,'both'],
      [3.6,1.8,2.25993,0.4891,'both'],
    ],
    rose:[
      [3.6,-1.8,0.89443,0.27558,'both'],
      [3.4,1.7,-2.22658,0.73224,'both'],
      [3.4,2.53129,-0.97933,0.47474,'near'],
      [3.6,2.59391,2.15997,1.45407,'far'],
      [3.6,1.8,0.11503,0.55393,'far'],
      [3.6,1.8,2.56154,0.35909,'both'],
      [3.6,2.63731,-0.42692,0.278,'both'],
    ],
    vine:[
      [3.4,2.51471,-0.39697,0.68123,'both'],
      [3.4,-1.7,-2.09483,0.24088,'near'],
      [3.4,2.52021,0.59973,0.28127,'far'],
    ],
  };
  const tri=new Triangle();
  for(const [kind,sites] of Object.entries(samples))for(const w of [2.6,3.4,3.6]){
    for(const far of [false,true]){
      const probes=sites.filter(([span,,,,level])=>
        span===w&&(level==='both'||level===(far?'far':'near'))
      ).map(([,x,z,y,,height=2.05])=>{
        const end=x-Math.sign(x)*.92;
        return new Box3(new Vector3(Math.min(x,end),y,z-.30),new Vector3(Math.max(x,end),y+height,z+.30));
      });
      if(!probes.length)continue;
      const g=arbour(kind,w,far),p=g.attributes.position;
      for(let i=0;i<p.count;i+=3){
        tri.a.fromBufferAttribute(p,i);tri.b.fromBufferAttribute(p,i+1);tri.c.fromBufferAttribute(p,i+2);
        for(const b of probes)if(b.intersectsTriangle(tri))assert.fail(kind+' '+w+' obstructs '+b.min.toArray());
      }
    }
  }
});

// Every leaf on this folded card shares the same growing point on the
// cane. Test the visible shoot after each successive box filter as well
// as on the full-size map. See the separate WebGL trilinear walk.
test('grape shoot and lateral stalks stay attached as their texture shrinks',async()=>{
  const {grapeLeafMap}=await import('../src/city/vineyard.js');
  const texture=grapeLeafMap();
  assert.equal(texture,grapeLeafMap());
  assert.equal(texture.generateMipmaps,true);
  const {data,width,height}=texture.image;
  assert.equal(width,height);
  assert.ok(width>=512&&!(width&(width-1)));
  const nodes=[[.5,0],[.502,.145],[.486,.269],[.51,.408],[.502,.575],[.532,.665]];
  const lateral=[[.326,.175],[.651,.319],[.331,.479]];
  const axes=nodes.slice(1).map((q,i)=>[nodes[i],q]);
  for(const [i,q] of lateral.entries())axes.push([nodes[i+1],q]);
  let alpha=data.filter((_,i)=>i%4===3);
  const cutoff=.35*255;
  let n=0,feather=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=alpha[y*width+x];
    if(a>=cutoff){
      n++;
      assert.ok(x>0&&x<width-1&&y<height-1);
      if(!y)assert.ok(Math.abs(x+.5-width*.5)<.02*width);
      if(a<255)feather++;
    }
  }
  assert.ok(n>.18*width*height&&n<.35*width*height);
  assert.ok(feather>width,'anti-aliased edge');
  // Trace the rendered texels from the actual attachment UV. A single
  // floating tooth or leaf should fail even when all centre lines pass.
  const first=Math.floor(width/2),seen=new Uint8Array(width*height);
  assert.ok(alpha[first]>=cutoff);
  const queue=new Uint32Array(n);
  seen[first]=1;
  queue[0]=first;
  let end=1;
  for(let i=0;i<end;i++){
    const k=queue[i];
    // Both side edges have already been checked for full clearance.
    for(const v of [k-1,k+1,k-width,k+width]){
      if(alpha[v]>=cutoff&&!seen[v]){
        seen[v]=1;
        queue[end++]=v;
      }
    }
  }
  assert.equal(end,n,'a visible island does not meet the stem');
  for(let size=width;size;size>>=1){
    // An edge-on card can still span dozens of screen pixels along
    // the shoot. Preserve a gap until only a single texel is left.
    if(size>=2)assert.ok(alpha.some(a=>a<cutoff),'opaque card at '+size+' px');
    const clamp=t=>Math.min(size-1,Math.max(0,t));
    const at=(x,y)=>alpha[clamp(y)*size+clamp(x)];
    function sample(u,v){
      const x=u*size-.5,y=v*size-.5,i=Math.floor(x),j=Math.floor(y);
      const s=x-i,t=y-j;
      const lo=(1-s)*at(i,j)+s*at(i+1,j);
      const hi=(1-s)*at(i,j+1)+s*at(i+1,j+1);
      return lo*(1-t)+hi*t;
    }
    for(const [[x,y],[u,v]] of axes)for(let k=0;k<=1024;k++){
      const a=sample(x+(u-x)*k/1024,y+(v-y)*k/1024);
      assert.ok(a>=cutoff,'stalk clipped at '+size+' px');
    }
    if(size===1)break;
    const next=new Uint8Array(size*size/4);
    for(let j=0;j<size;j+=2)for(let i=0;i<size;i+=2)
      next[j*size/4+i/2]=Math.round((at(i,j)+at(i+1,j)+at(i,j+1)+at(i+1,j+1))*.25);
    alpha=next;
  }
});

