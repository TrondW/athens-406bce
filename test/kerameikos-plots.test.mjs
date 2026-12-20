import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,Vector3,Raycaster,Matrix4,PerspectiveCamera,Triangle} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildKerameikosTombs} from '../src/city/athens_neighborhoods.js';
import {burialFootprints,generatedKerameikosPlots,touchesGeneratedPlot} from '../src/city/kerameikos-plots.js';
import {drawApproaches} from '../src/city/house-approaches.js';
import {burialPlots,roadsidePlots,roadsideMarkers,plotGeometry,roadsideAltars,touchesBurialPlot,kerameikosFurnishings} from '../src/city/kerameikos-plots.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';

let geometries;
before(async()=>{
  const {fetch}=globalThis;
  try {
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch;}
  geometries=plotGeometry(heightAt);
});

test('burial bases shade their actual footprints without closing the family courts or public road',()=>{
  const n=1024,span=340,left=-995,top=-1012;
  const data=new Uint8Array(2*n*n);
  drawApproaches(data,n,span,left,top,burialFootprints(),[],[]);
  const soil=(x,z)=>data[2*(Math.floor((x-left)*n/span)+n*Math.floor((z-top)*n/span))];
  for(const {cx,cz,ry,d} of burialPlots){
    const dx=Math.sin(ry)*d/2,dz=Math.cos(ry)*d/2;
    assert.equal(soil(cx,cz),0);
    assert.equal(soil(cx+dx,cz+dz),0);
    assert.ok(soil(cx-dx,cz-dz)>160);
  }
  for(const {x,z} of [...roadsidePlots,...kerameikosFurnishings.columns])assert.ok(soil(x,z)>210);
  const {pts}=ANCIENT_ROADS.find(r=>r.id==='demosion_sema');
  const [[x,z],[u,v]]=pts;
  for(let i=0;i<200;i++){
    const a=x+(u-x)*i/200,b=z+(v-z)*i/200;
    if(a>left&&b>top)assert.equal(soil(a,b),0);
  }
});

test('the generated tombs leave the riverbanks, wall passage and Sacred Way clear',()=>{
  const group=offlineMonument(buildKerameikosTombs);
  const seen=new Set(),m=new Matrix4(),v=new Vector3();
  const plots=generatedKerameikosPlots();
  const courses=group.getObjectByName('neighborhoods:kerameikos-courses:all');
  assert.equal(courses.count,plots.length);
  assert.ok(courses.userData.filteredTrees&&courses.geometry.index.count/3<900);
  const {color,position}=courses.geometry.attributes;
  assert.equal(color.count,position.count);
  assert.ok(color.array.every(t=>t>.3&&t<1.06));
  const cover=new Matrix4();
  const road=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
  const river=ANCIENT_STREAMS.eridanos;
  group.traverse(mesh=>{
    if(!mesh.name.startsWith('neighborhoods:kerameikos-perib:'))return;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const [x,,z]=v.setFromMatrixPosition(m).toArray();
      const plot=plots.find(p=>Math.hypot(p.x-x,p.z-z)<.001);
      assert.ok(plot);
      courses.getMatrixAt(plots.indexOf(plot),cover);
      assert.ok(cover.equals(m));
      // The low-detail core continues to carry the marker when the
      // shallow joints and capstones stream out.
      mesh.geometry.computeBoundingBox();
      assert.ok(mesh.geometry.boundingBox.max.y>=1.76);
      seen.add(plot);
      assert.ok(touchesGeneratedPlot(x,z));
      for(const a of [-3.2,0,3.2])for(const b of [-2.2,0,2.2]){
        v.set(a,-1.10,b).applyMatrix4(m);
        const ground=atticaGround(v.x,v.z);
        assert.ok(ground-v.y>.22);
        assert.ok(v.set(a,.42,b).applyMatrix4(m).y-ground>.08);
      }
      if(distToPolylineWithTangent(x,z,river.pts).dist>10)continue;
      // Sample each edge of the widest buried course in world space.
      for(const sign of [-1,1])for(let k=-24;k<=24;k++)for(const [u,w] of [[sign,k/24],[k/24,sign]]){
        v.set(u*3.2,0,w*2.2).applyMatrix4(m);
        assert.ok(touchesGeneratedPlot(v.x,v.z,.001));
        const gap=distToPolylineWithTangent(v.x,v.z,river.pts).dist-river.width*.5-.93;
        assert.ok(gap>.55,'bank clearance '+gap+' m at '+[v.x,v.z]);
        assert.ok(distToPolylineWithTangent(v.x,v.z,THEMISTOCLEAN_WALL_RING,true).dist>2.1);
        assert.ok(distToPolylineWithTangent(v.x,v.z,road.pts).dist>road.width/2+.5);
      }
    }
  });
  assert.equal(seen.size,505);
  for(const [x,z] of [[-751.93,-729.75],[-734.51,-722.13]])assert.equal(touchesGeneratedPlot(x,z,.5),false);
  for(const [x,z] of [[-750,-735],[-790,-749]])assert.ok(touchesGeneratedPlot(x,z));
});

test('the carved reliefs key into each marble field with feet on the ledge and no free edges',()=>{
  const group=offlineMonument(buildKerameikosTombs);
  const plots=generatedKerameikosPlots();
  const expected=plots.reduce((n,p)=>n+(p.isNaiskos?1:2),0);
  const meshes=group.children.filter(m=>m.name.includes('kerameikos-relief:'));
  assert.equal(meshes.length,2);
  assert.equal(meshes.reduce((n,m)=>n+m.count,0),expected);
  const matrix=new Matrix4(),point=new Vector3(),tri=new Triangle();
  for(const m of meshes){
    const g=m.geometry,p=g.attributes.position;
    assert.ok(m.userData.filteredTrees&&!m.castShadow);
    assert.ok(g.index.count/3<6000);
    const edges=new Map();
    for(let i=0;i<g.index.count;i+=3){
      for(let j=0;j<3;j++){
        const a=g.index.getX(i+j),b=g.index.getX(i+(j+1)%3);
        tri[['a','b','c'][j]].fromBufferAttribute(p,a);
        const id=Math.min(a,b)*p.count+Math.max(a,b);
        edges.set(id,(edges.get(id)??0)+1);
      }
      assert.ok(tri.getArea()>1e-10);
    }
    for(const [id,count] of edges){
      if(count===2)continue;
      assert.equal(count,1);
      assert.ok(p.getZ(Math.floor(id/p.count))<0&&p.getZ(id%p.count)<0);
    }
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(min.x>-.36&&max.x<.36&&min.y>=0&&max.y<1.47&&max.z>.105);
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,matrix);
      const {x,z}=point.setFromMatrixPosition(matrix);
      const plot=plots.find(p=>Math.hypot(p.x-x,p.z-z)<.3);
      assert.ok(plot);
      const dx=x-plot.x,dz=z-plot.z,c=Math.cos(plot.rotY),s=Math.sin(plot.rotY);
      const scale=Math.hypot(matrix.elements[4],matrix.elements[5],matrix.elements[6])/(plot.isNaiskos?1.53:1.053);
      assert.ok(Math.abs(c*dx-s*dz)<.0002);
      const face=(s*dx+c*dz)/scale;
      assert.ok(Math.abs(plot.isNaiskos?face+.23:Math.abs(face)-.105)<.0002);
    }
    const camera=new PerspectiveCamera(60,1.78,.06,500);
    camera.position.copy(point).add(new Vector3(0,1,10));
    camera.updateMatrixWorld();
    const total=m.count;
    selectForGL(m,camera,null);
    assert.ok(m.count>0&&m.count<total);
    camera.position.y+=100;
    camera.lookAt(point);
    camera.updateMatrixWorld();
    selectForGL(m,camera,null);
    assert.equal(m.count,0);
  }
});

test('the full public road clears every burial platform, marker and enclosure',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='demosion_sema');
  function clear(x,z,r=0){
    const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)/2-r;
    assert.ok(gap>.5,'clearance '+gap+' m at '+[x,z]);
  }
  for(const [x,z] of roadsideAltars)clear(x,z,1.02);
  for(const [x,z] of roadsideMarkers)clear(x,z,.70);
  for(const {x,z,rotY} of kerameikosFurnishings.columns){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const u of [-1.1,1.1])for(const v of [-1.1,1.1])clear(x+u*c+v*s,z-u*s+v*c);
  }
  for(const {x,z,rotY} of roadsidePlots){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const u of [-3.75,3.75])for(const v of [-2.45,2.45])clear(x+u*c+v*s,z-u*s+v*c);
  }
  for(const g of geometries){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)clear(p.getX(i),p.getZ(i));
  }
});

test('burial platforms clear adjacent tombs, column plinths and the three paved aprons',()=>{
  const plots=generatedKerameikosPlots().map(p=>({...p,w:6.4*p.sx,d:4.4*p.sz}));
  const others=[
    ...roadsidePlots.map(p=>({...p,w:7.5,d:4.9})),
    ...burialPlots.map(p=>({x:p.cx,z:p.cz,rotY:p.ry,w:p.w+.65,d:p.d+.65})),
    ...kerameikosFurnishings.columns.map(p=>({...p,w:2.2,d:2.2})),
  ];
  const paths=[
    {pts:[[-708,-792],[-680,-760],[-652,-732]],width:14},
    {pts:[[-768,-724],[-740,-695],[-710,-668]],width:12},
    {pts:[[-755,-710],[-718,-746],[-692,-774]],width:8.2},
    ...ANCIENT_ROADS.filter(r=>['demosion_sema','sacred_way'].includes(r.id)),
  ];
  function free(a,b){
    const x=a.x-b.x,z=a.z-b.z,c=Math.cos(a.rotY),s=Math.sin(a.rotY);
    const u=Math.abs(Math.cos(a.rotY-b.rotY)),v=Math.abs(Math.sin(a.rotY-b.rotY));
    return Math.abs(c*x-s*z)>(a.w+u*b.w+v*b.d)*.5+.5 ||
      Math.abs(s*x+c*z)>(a.d+u*b.d+v*b.w)*.5+.5;
  }
  for(const p of plots){
    for(const q of others){
      if(Math.abs(p.x-q.x)>15||Math.abs(p.z-q.z)>15)continue;
      assert.ok(free(p,q)||free(q,p),'overlap at '+[p.x,p.z,q.x,q.z]);
    }
    others.push(p);
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    for(const u of [-p.w/2,p.w/2])for(const v of [-p.d/2,p.d/2]){
      const x=p.x+u*c+v*s,z=p.z-u*s+v*c;
      assert.ok(touchesBurialPlot(x,z,.01));
      for(const path of paths)
        assert.ok(distToPolylineWithTangent(x,z,path.pts).dist>path.width/2+.5);
    }
  }
});

test('furnishings clear the road, graves and walking area at both ends of the Dipylon',()=>{
  const {benches,basins,carts,stall,herms,jars}=kerameikosFurnishings;
  function clear(id,[x,z],r){
    const road=ANCIENT_ROADS.find(r=>r.id===id);
    const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)/2-r;
    assert.ok(gap>.35,'clearance '+gap+' m at '+[x,z]);
    assert.equal(touchesBurialPlot(x,z,r),false);
    for(const [u,v] of [...roadsideMarkers,...roadsideAltars])assert.ok(Math.hypot(u-x,v-z)>r+1);
  }
  for(const h of herms)clear('panathenaic_way',h.pos,.6);
  clear('panathenaic_way',jars,2);
  for(const b of benches)clear('demosion_sema',b,1.2);
  for(const b of basins)clear('demosion_sema',b,.57);
  for(const {x,z} of carts)clear('demosion_sema',[x,z],2.1);
  clear('demosion_sema',[stall.x,stall.z],2.5);
});

test('burial beds follow the ground and every enclosure leaves a walkable opening',()=>{
  const [wall,cap,bed]=geometries.map(g=>new Mesh(g));
  const p=bed.geometry.attributes.position;
  let toes=0;
  for(let i=0;i<p.count;i++){
    const rise=p.getY(i)-heightAt(p.getX(i),p.getZ(i));
    if(rise<0){
      assert.ok(Math.abs(rise+.03)<.001&&p.getY(i)<atticaGround(p.getX(i),p.getZ(i)));
      toes++;
    }else assert.ok(Math.abs(rise-.045)<.001);
  }
  assert.ok(toes>=burialPlots.length*5);
  for(const {cx,cz,ry,d} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry);
    for(const u of [-2,-1,0,1,2]){
      const x=cx+u*c+d/2*s,z=cz-u*s+d/2*c;
      const ray=new Raycaster(new Vector3(x,heightAt(x,z)+2,z),new Vector3(0,-1,0));
      const hits=ray.intersectObjects([wall,cap]);
      if(Math.abs(u)<=1){
        assert.equal(hits.length,0);
        const entry=ray.intersectObject(bed)[0];
        assert.ok(entry&&Math.abs(entry.point.y-atticaGround(x,z))<.04);
      }
      else{
        assert.equal(hits[0]?.object,cap);
        assert.ok(hits.some(hit=>hit.object===wall));
      }
    }
  }
});

test('the orchard boundary cannot cross a grave or its doorway',()=>{
  for(const {cx,cz,ry,d} of burialPlots){
    assert.ok(touchesBurialPlot(cx,cz,1.9));
    const v=d/2+1.4;
    assert.ok(touchesBurialPlot(cx+Math.sin(ry)*v,cz+Math.cos(ry)*v,1.9));
  }
  for(const {x,z} of roadsidePlots)assert.ok(touchesBurialPlot(x,z,1.9));
  assert.equal(touchesBurialPlot(-668,-885,1.9),false);
});
