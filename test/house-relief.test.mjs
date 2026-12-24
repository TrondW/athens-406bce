import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildAthensNeighborhoods,buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {pitchedBays,clayCourses} from '../src/city/house-tiles.js';
import {shutterFaces,shutterJoinery} from '../src/city/house-shutters.js';
import {hangingLinen,linenShade} from '../src/city/house-linen.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import {selectForGL} from '../src/world/tree-batches.js';

const houses=buildHouseArchetypes();

test('courtyard shades settle between the rafters and are fastened at all four corners',()=>{
  for(const bays of [1,2,4]){
    const {position:p,uv}=linenShade(4,2,.18,.12,bays).attributes;
    const troughs=new Set();
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      if(v!==.5)continue;
      if(Number.isInteger(u*bays))assert.ok(Math.abs(p.getY(i))<1e-5);
      if(Number.isInteger(u*bays+.5)&&p.getY(i)<-.15)troughs.add(u);
    }
    assert.equal(troughs.size,bays);
  }
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.07);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  let panels=0;
  for(const {cloth,wood} of houses){
    if(!cloth)continue;
    const frame=new T.Mesh(wood,material),{position:p,uv}=cloth.attributes;
    // Only shades have the quarter-depth first row. Skip laundry.
    for(let j=0;j<p.count;j+=6){
      if(uv.getX(j)!==0||uv.getY(j)!==0||uv.getX(j+1)!==0||uv.getY(j+1)!==.25)continue;
      const row=6*Math.round(1/uv.getX(j+2));
      for(const k of [j,j+row-3,j+3*row+1,j+4*row-1]){
        ray.ray.origin.fromBufferAttribute(p,k).y+=.045;
        const [hit]=ray.intersectObject(frame);
        assert.ok(hit&&hit.distance>=.033&&hit.distance<=.046);
      }
      panels++;
    }
  }
  assert.equal(panels,17);
});

test('the high sides of lean-to roofs close against plaster, including the uphill and bakery wings',()=>{
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const [index,x,h,rise,z] of [
    [0,-5.3,4,2.55*.82*.32,.225],[1,-5.1,4.6,2.75*.82*.32,.225],
    [2,-4.8,4.1,2.55*.82*.32,.225],[4,-5.1,4.4,2.65*.82*.32,.225],
    [5,-4.6,4.5,2.6*.82*.32,.225],[12,-5,5,.82,.25],
    [13,.2,4.45,.92,-2.3],
  ]){
    const wall=new T.Mesh(houses[index].wall,material);
    for(const f of [.04,.5,.97]){
      const ray=new T.Raycaster(new T.Vector3(x-.09,h+rise*f,z),new T.Vector3(1,0,0),0,.17);
      assert.ok(ray.intersectObject(wall).length,'wall '+index);
    }
  }
});

test('hanging linen folds over the suspended cord, including a diagonal courtyard span',()=>{
  for(const [x1,z1] of [[1.15,0],[4.1,5.3]]){
    const {rope,linen}=hangingLinen({x0:-1.15,z0:0,x1,z1,y:3});
    const line=rope.attributes.position,{position:p,uv}=linen.attributes;
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.05);
    const mesh=new T.Mesh(rope,new T.MeshBasicMaterial({side:T.DoubleSide}));
    const length=Math.hypot(x1+1.15,z1);
    const heights=[];
    for(let i=0;i<p.count;i++)if(uv.getY(i)===0){
      const v=new T.Vector3().fromBufferAttribute(p,i);
      const along=((v.x+1.15)*(x1+1.15)+v.z*z1)/(length*length);
      ray.ray.origin.set(-1.15+along*(x1+1.15),v.y+.014,along*z1);
      const [hit]=ray.intersectObject(mesh);
      assert.ok(hit&&hit.distance<.024,'cord detached from the fold');
      heights.push(v.y);
    }
    assert.ok(line.count>100&&heights.length>50);
    assert.ok(Math.max(...heights)-Math.min(...heights)>.04);
  }
});

test('each trained vine rises from a planter and has folded, nondegenerate leaves',()=>{
  let count=0;
  for(const {vine,roof,socle} of houses){
    if(!vine)continue;
    const {position:p,color}=vine.attributes;
    assert.ok(color.count===p.count&&vine.index.count/3<5800);
    const triangle=new T.Triangle(),tip=new T.Vector3();
    let low=Infinity;
    for(let i=0;i<vine.index.count;i+=3){
      triangle.a.fromBufferAttribute(p,vine.index.getX(i));
      triangle.b.fromBufferAttribute(p,vine.index.getX(i+1));
      triangle.c.fromBufferAttribute(p,vine.index.getX(i+2));
      assert.ok(triangle.getArea()>1e-6);
      if(triangle.a.y<low){low=triangle.a.y;tip.copy(triangle.a)}
    }
    const ray=new T.Raycaster(tip.clone().add(new T.Vector3(0,.22,0)),new T.Vector3(0,-1,0),0,.225);
    const [hit]=ray.intersectObjects([roof,socle].map(g=>new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))));
    assert.ok(hit&&hit.point.y>tip.y,'vine does not reach inside its planter');
    count++;
  }
  assert.equal(count,6);
});

test('covers run up the gables and stop under both hip returns, leaving flat terraces clear',()=>{
  let count=0;
  for(const [i,{roof}] of houses.entries()){
    const bays=pitchedBays(roof);
    assert.ok(bays.length>0);
    if(i>=16)assert.equal(bays.length,1,'only the small door awning is pitched');
    const g=clayCourses(roof,i+406);
    const {position:p,normal:n,color,uv}=g.attributes;
    assert.ok(g.index.count/3<20000);
    assert.equal(p.count,n.count);
    assert.equal(p.count,color.count);
    assert.equal(p.count,uv.count);
    const pt=new T.Vector3();
    let first=0;
    for(const {origin,u,v,n,width,length,inset,start:corner,count:corners} of bays){
      assert.ok(Math.abs(n.length()-1)<.0001&&n.y>.3&&v.y>0);
      const chart=roof.attributes.clayPanel;
      const pans=chart.getX(corner+1),rows=chart.getY(corner+2);
      assert.ok(Number.isInteger(pans)&&pans>=2);
      assert.ok(Number.isInteger(rows)&&rows>=1);
      assert.equal(corners,Math.abs(width-2*inset)<.001?3:6);
      for(let k=corner;k<corner+corners;k++){
        assert.equal(chart.getZ(k),corner+1);
        assert.ok(Math.abs(roof.attributes.uv.getX(k)-chart.getX(k)*width/pans)<.0001);
        assert.ok(Math.abs(roof.attributes.uv.getY(k)-chart.getY(k)*length/rows)<.0001);
      }
      const start=first;
      let peak=0;
      while(first<p.count){
        const x=uv.getX(first),y=uv.getY(first);
        pt.fromBufferAttribute(p,first).sub(origin);
        if(Math.abs(x-pt.dot(u))>.0001||Math.abs(y-pt.dot(v))>.0001||Math.abs(pt.dot(n))>.095)break;
        assert.ok(y>=-.067&&y<=length+.001&&x>=inset*y/length-.001&&x<=width-inset*y/length+.001);
        peak=Math.max(peak,pt.dot(n));
        first++;
      }
      assert.ok(first>start&&peak>.067);
      count++;
    }
    assert.equal(first,p.count);
    const triangle=new T.Triangle();
    for(let k=0;k<g.index.count;k+=3){
      triangle.a.fromBufferAttribute(p,g.index.getX(k));
      triangle.b.fromBufferAttribute(p,g.index.getX(k+1));
      triangle.c.fromBufferAttribute(p,g.index.getX(k+2));
      assert.ok(triangle.getArea()>1e-7);
    }
  }
  assert.ok(count>110);
});

test('each shutter leaf carries its own joinery in the tilted frame of its original hinge',()=>{
  for(const house of houses){
    const frames=shutterFaces(house),g=shutterJoinery(house);
    const {uv}=house.recess.attributes;
    let leaves=0;
    for(let i=0;i<uv.count;i+=6)if(uv.getX(i)>1.5)leaves+=2;
    assert.equal(frames.length,leaves);
    if(!leaves){assert.equal(g,null);continue;}
    const p=g.attributes.position,pt=new T.Vector3();
    const size=p.count/leaves;
    for(const [i,{w,h,matrix}] of frames.entries()){
      assert.ok(Math.abs(matrix.determinant()-1)<.00001);
      const inverse=matrix.clone().invert();
      const box=new T.Box3();
      for(let j=0;j<size;j++)box.expandByPoint(pt.fromBufferAttribute(p,i*size+j).applyMatrix4(inverse));
      assert.ok(box.min.x>-w/2&&box.max.x<w/2&&box.min.y>-h/2&&box.max.y<h/2);
      assert.ok(box.min.z<0&&box.min.z>-.008&&box.max.z>.016&&box.max.z<.046);
    }
  }
});

test('the full city filters nearby relief by house, including a rebased camera at a different doorway',async()=>{
  const {document,Image,fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null}),createElementNS:()=>({addEventListener(){}})};
    globalThis.Image=class {};
    const {group,houseCount}=buildAthensNeighborhoods();
    const covers=group.children.filter(m=>m.name.includes('-covers:'));
    const shutters=group.children.filter(m=>m.name.includes('-shutters:'));
    const vines=group.children.filter(m=>m.name.includes('-vine:'));
    assert.equal(vines.length,7);
    for(const m of vines){
      assert.equal(classifyFinish(m.material,m),'leaf');
      assert.ok(m.material.vertexColors&&m.userData.filteredTrees);
    }
    assert.equal(covers.reduce((sum,m)=>sum+m.count,0),houseCount);
    // One resident's rear leaves fold back. Repeating the ordinary close
    // boards on this plot would seal the fitted entrance a second time.
    const closed=shutters.filter(m=>!m.name.endsWith(':kollytos'));
    const open=shutters.filter(m=>m.name.endsWith(':kollytos'));
    assert.equal(closed.length,16);
    assert.equal(open.length,1);
    assert.equal(open[0].count,1);
    assert.match(open[0].name,/^neighborhoods:arch3-shutters:/);
    assert.ok(open[0].geometry.attributes.position.count<
      closed.find(m=>m.name.startsWith('neighborhoods:arch3-shutters:')).geometry.attributes.position.count);
    const pose=new T.Matrix4();
    open[0].getMatrixAt(0,pose);
    assert.ok(Math.hypot(pose.elements[12]+215.176,pose.elements[14]-303.508)<.001);
    const camera=new T.PerspectiveCamera(65,1.78,.08,500);
    const matrix=new T.Matrix4();
    for(const [set,kind] of [[covers,'roof'],[shutters,'wood']]){
      for(const m of set){
        assert.equal(classifyFinish(m.material,m),kind);
        assert.ok(m.material.vertexColors&&m.instanceColor&&m.userData.filteredTrees);
        assert.equal(m.castShadow,false);
      }
      const mesh=set[0],total=mesh.count;
      mesh.getMatrixAt(total-1,matrix);
      const original=new T.Vector3().setFromMatrixPosition(matrix);
      group.position.copy(original).negate();
      group.updateMatrixWorld();
      camera.position.set(0,2,9);camera.updateMatrixWorld();
      selectForGL(mesh,camera,null);
      assert.ok(mesh.count>0&&mesh.count<total);
      mesh.getMatrixAt(mesh.count-1,matrix);
      assert.ok(original.equals(new T.Vector3().setFromMatrixPosition(matrix)));
      camera.position.y=180;
      camera.lookAt(0,0,0);
      camera.updateMatrixWorld();
      selectForGL(mesh,camera,null);
      assert.equal(mesh.count,0);
      camera.rotation.set(0,0,0);
    }
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});
