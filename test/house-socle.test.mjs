import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3,DoubleSide,MeshBasicMaterial,Mesh} from 'three';
import {socleStones} from '../src/city/house-socle.js';
import {hewnHouseGeometry,distantHouseGeometry} from '../src/city/hewn-house.js';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {brickCourse,mudbrickWidth,wallBed,workshopBase} from '../src/materials/attic-earth.js';

const houses=buildHouseArchetypes();
const prng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

test('one continuous sill seats both jambs at either detail level, including raised and independent gates',()=>{
  const material=new MeshBasicMaterial({side:DoubleSide});
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.25);
  const counts={street:0,court:0,gate:0,side:0,raised:0};
  for(const [seed,house] of houses.entries()){
    if(seed===10||seed===11)continue; // Public shrine and fountain.
    const near=hewnHouseGeometry(house.socle,{seed,quality:[3,9].includes(seed)?.59:1,far:true});
    const stones=[near,distantHouseGeometry(near)].map(g=>new Mesh(g,material));
    const wood=new Mesh(house.wood,material);
    const {position:p,normal:n,uv}=house.recess.attributes;
    for(let i=0;i<p.count;i+=6){
      // Read openings independently of the stone builder. Exclude the
      // workshop's open bay, windows, upper gallery and courtyard floor.
      const y=p.getY(i),x=(p.getX(i)+p.getX(i+1))/2,z=(p.getZ(i)+p.getZ(i+1))/2;
      const width=Math.hypot(p.getX(i)-p.getX(i+1),p.getZ(i)-p.getZ(i+1));
      if(uv.getX(i)>=2||y>2.63||width<1||width>2.5)continue;
      const side=Math.abs(n.getX(i))>.99,sign=n.getZ(i);
      const label=`template ${seed} door at ${x}, ${y}, ${z}`;
      const seat=y+.005;
      function bearing(a,b,post=false){
        ray.ray.origin.set(a,y+.17,b);
        const atSeat=t=>Math.abs(t.point.y-seat)<1e-6;
        for(const stone of stones){
          const hits=ray.intersectObject(stone).filter(t=>t.face.normal.y>.999&&atSeat(t));
          assert.equal(hits.length,1,`${label} sill at ${a}, ${b}`);
        }
        if(post)assert.ok(ray.intersectObject(wood).some(t=>t.face.normal.y<-.999&&atSeat(t)),
          `${label} post foot at ${a}, ${b}`);
      }
      if(side){
        counts.side++;
        bearing(x+.093,z+.013);
        continue;
      }
      const wide=seed===9&&z>0,gate=seed===14&&x>0;
      if(wide||gate)counts.gate++;
      else if(Math.abs(z)>4.5)counts.street++;
      else counts.court++;
      if(y>2.6){assert.equal(seed,12);assert.equal(sign,-1);counts.raised++}
      // The .103 probe reproduces both former top faces. Include the
      // inner and stair-facing ends, clear of the chipped edge itself.
      const offsets=gate?[.103,.22]:wide?[.103,.28]:[-.09,.103,.245];
      for(const off of offsets)for(const u of [-.42,.009,.41])
        bearing(x+u,z+sign*off);
      for(const dir of [-1,1]){
        const along=gate?1.215:width/2+(wide?.066:.02);
        const out=gate?.148:wide?.08:.055;
        bearing(x+dir*along,z+sign*out,true);
      }
    }
  }
  assert.deepEqual(counts,{street:30,court:12,gate:2,side:4,raised:1});
});

test('seven closed courts have a clear floor where the stairs ended short of a landing',()=>{
  // Historical model coordinates from the independent construction check,
  // not inferred stair positions at an excavated house. Include the cheek
  // beside each flight and the former gap to the higher base on template 12.
  const runs=[[1,2.165,3.10],[3,4.655,5],[4,3.95,2.9],[6,5.174,2.45],
    [9,4.168,4.35],[12,3.75,2.10],[14,-1.25,5]];
  const material=new MeshBasicMaterial({side:DoubleSide});
  const mesh=g=>new Mesh(g,material);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1.85);
  for(const [seed,x,z] of runs){
    const house=houses[seed],half=seed===12?.575:.525;
    const near=hewnHouseGeometry(house.socle,{seed,quality:[3,9].includes(seed)?.59:1,far:true});
    const other=['wall','roof','wood','cloth','recess'].map(k=>house[k]).filter(Boolean).map(mesh);
    for(const geometry of [near,distantHouseGeometry(near)]){
      const base=mesh(geometry),shell=[base,...other];
      // At five cross sections per former tread probe both edges, the
      // inside of the run and the side wall. A downward ray alone can
      // start inside a tall block, so also test from the floor upwards.
      for(const dx of [-half+.018,-.34,.013,.34,half-.018,half+.08]){
        for(let j=0;j<(seed===12?27:20);j++){
          const dz=(j+.5)*.135;
          const tag=`template ${seed} ${geometry===near?'near':'far'} at ${x+dx}, ${z-dz}`;
          ray.ray.origin.set(x+dx,2.50,z-dz);
          ray.ray.direction.y=-1;
          const [floor]=ray.intersectObjects(shell);
          assert.ok(floor?.object===base && floor.face.normal.y>.999 &&
            Math.abs(floor.point.y-.70)<1e-5,`court floor ${tag}`);
          ray.ray.origin.y=.701;
          ray.ray.direction.y=1;
          assert.equal(ray.intersectObjects(shell).length,0,`court clearance ${tag}`);
        }
      }
    }
  }
});

test('the two bonds form a level bed with sloping stone joints and occasional stacks of small stones',()=>{
  const width=8.67,height=.30;
  let stacked=false,sloping=false,whole=false;
  for(let seed=0;seed<47;seed++){
    const pieces=socleStones(width,height,prng(7183*seed+25));
    assert.deepEqual(pieces,socleStones(width,height,prng(7183*seed+25)));
    let area=0;
    // Check each interval in horizontal section. Area alone can hide
    // an overlap compensating for a void elsewhere.
    for(const [[a,y],[b,y2],[c,h],[d,h2]] of pieces){
      assert.ok(a<b && d<c && y<h && y===y2 && h===h2);
      assert.ok(Math.min(a,d)>=0 && Math.max(b,c)<=width);
      area+=(b-a+c-d)*(h-y)/2;
      if(h-y<height*.4&&b-a<.35)stacked=true;
      if(Math.abs(a-d)>.06)sloping=true;
      if(h-y===height)whole=true;
    }
    assert.ok(Math.abs(area-width*height)<1e-10);
    for(let j=0;j<30;j++){
      const at=height*j/30;
      const spans=pieces.filter(q=>q[0][1]<=at&&at<q[2][1])
        .map(([[a,y],[b],[c,h],[d]])=>{
          const t=(at-y)/(h-y);
          return [a+(d-a)*t,b+(c-b)*t];
        });
      let cursor=0;
      for(const [lo,hi] of spans){
        assert.ok(Math.abs(cursor-lo)<1e-10);
        cursor=hi;
      }
      assert.ok(Math.abs(cursor-width)<1e-10);
    }
  }
  assert.ok(stacked&&sloping&&whole);
});

test('all 16 domestic templates have a nominal 45 cm bearing, with separate stones only at close range',()=>{
  assert.equal(wallBed,.45);
  assert.equal(mudbrickWidth,.45);
  assert.equal(brickCourse,.084);
  assert.equal(workshopBase,.30);
  for(const [seed,{socle}] of houses.entries()){
    const offsets=socle.userData.houseCourses??[];
    const domestic=seed!==10&&seed!==11;
    assert.equal(offsets.length>0,domestic);
    const p=socle.attributes.position;
    for(const start of offsets){
      const spans=[0,1,2].map(axis=>{
        const values=Array.from({length:36},(_,j)=>p.getComponent(start+j,axis));
        return Math.max(...values)-Math.min(...values);
      });
      assert.ok(Math.abs(Math.min(spans[0],spans[2])-wallBed)<1e-5);
      assert.ok(spans[1]>.29&&spans[1]<.33);
    }
    const close=hewnHouseGeometry(socle,{seed,far:true});
    const far=distantHouseGeometry(close);
    const stoneVertices=({attributes:{hew}})=>{
      let count=0;
      for(let i=0;i<hew.count;i++){
        if(hew.getZ(i)>=5)count++;
      }
      return count;
    };
    const count=stoneVertices(close);
    assert.equal(count>0,domestic);
    assert.equal(count%90,0); // thirty triangles in each closed, cut stone
    assert.equal(stoneVertices(far),0);
    assert.equal(far.attributes.position.count,p.count);
  }
});

test('the paired house has side openings only on its outer faces',()=>{
  const {normal,position}=houses[6].recess.attributes;
  const faces=new Set();
  for(let i=0;i<position.count;i++)if(Math.abs(normal.getX(i))>.99){
    const x=position.getX(i);
    assert.ok(Math.abs(x)>8);
    faces.add(Math.sign(x));
  }
  assert.equal(faces.size,2);
});

test('an open clay vent sits in the workshop roof in place of a tall solid shaft',()=>{
  const roof=new Mesh(houses[8].roof,new MeshBasicMaterial({side:DoubleSide}));
  const x=-10.2*.3;
  // Locate the rolled rim on the rear roof and check the trace through
  // the centre reaches the roof plane below it.
  const p=roof.geometry.attributes.position;
  const rims=[];
  for(let i=0;i<p.count;i++){
    if(Math.abs(p.getX(i)-x-.18)<1e-4 && p.getZ(i)<-1)rims.push([p.getY(i),p.getZ(i)]);
  }
  assert.ok(rims.length>0);
  const [y,z]=rims.sort((a,b)=>b[0]-a[0])[0];
  const ray=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0));
  assert.ok(ray.intersectObject(roof)[0].point.y<y-.12);
  ray.ray.origin.x+=.15;
  assert.ok(Math.abs(ray.intersectObject(roof)[0].point.y-y)<1e-5);
});

test('each large historical court has a single side support and an open centre',()=>{
  const mat=new MeshBasicMaterial({side:DoubleSide});
  for(const [id,width,wing,depth] of [[3,16,3.25,2.08],[9,15.6,3.6,1.54]]){
    const house=houses[id],x=-width/2+wing*.82+depth-.052;
    const seat=new Mesh(house.socle,mat),wood=new Mesh(house.wood,mat);
    const ray=new Raycaster(new Vector3(x,1.5,.55),new Vector3(0,-1,0),0,1);
    const [stone]=ray.intersectObject(seat),[post]=ray.intersectObject(wood);
    assert.ok(stone&&post&&Math.abs(stone.point.y-.91)<1e-5);
    assert.ok(Math.abs(post.point.y-stone.point.y)<1e-5);
    ray.ray.origin.set(0,5,.55);
    ray.far=4.29;
    assert.equal(ray.intersectObjects([seat,wood,new Mesh(house.cloth,mat),new Mesh(house.wall,mat)]).length,0);
    const p=house.cloth.attributes.position;
    // Template 3 also has a high canopy over the rear balcony.
    let sideShade=0;
    for(let i=0;i<p.count;i++)if(p.getY(i)<4){
      assert.ok(p.getX(i)<x+.14);
      sideShade++;
    }
    assert.ok(sideShade>0);
  }
});

test('the gallery posts sit on individual stone pads and meet a continuous timber beam',()=>{
  const mat=new MeshBasicMaterial({side:DoubleSide});
  const house=houses[15],seat=new Mesh(house.socle,mat),wood=new Mesh(house.wood,mat);
  const ray=new Raycaster(new Vector3(0,2,5.48),new Vector3(0,-1,0),0,1.8);
  for(const x of [-.34,-.11,.11,.34]){
    ray.ray.origin.x=x*11.2;
    ray.ray.direction.y=-1;
    const [base]=ray.intersectObject(seat),[foot]=ray.intersectObject(wood);
    assert.ok(base&&foot&&Math.abs(base.point.y-.90)<1e-5);
    assert.ok(Math.abs(foot.point.y-base.point.y)<1e-5);
    ray.ray.direction.y=1;
    const [post,beam]=ray.intersectObject(wood);
    assert.ok(post&&beam&&Math.abs(post.point.y-3.57)<1e-5);
    assert.ok(Math.abs(post.point.y-beam.point.y)<1e-5);
    assert.equal(ray.intersectObject(seat).length,0);
  }
  ray.ray.origin.x=0;
  assert.ok(Math.abs(ray.intersectObject(wood)[0].point.y-3.57)<1e-5);
});
