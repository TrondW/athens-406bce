import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {DoubleSide,Matrix4,Mesh,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {classifyFinish,createGLFinishes} from '../src/materials/gl-finish.js';
import {buildAcropolisBraziers,buildAcropolisSummitDedications,buildSanctuaryExedraeAndBases,
  buildClassicalAthenianHerms,buildSanctuaryRecliningDionysus,waitForMuseumScans} from '../src/world/athens_sculptures.js';
import {stoneHerms,hermShaft,hermGarland} from '../src/arch/stone-herm.js';
import {festivalPaths} from '../src/arch/dionysos-stone.js';
import {distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAcropolisPavingTerraces} from '../src/world/athens_acropolis_detail.js';
import {summitContact} from '../src/world/summit-contact.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {smallerDedications,exedraArc,exedraSegments,exedrae} from '../src/world/summit-votives.js';
import {theatreExedra} from '../src/arch/sanctuary-seats.js';
import {markerStone,promachosStep,statueBase} from '../src/arch/summit-dedications.js';

const {fetch}=globalThis;
let group;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
  group=offlineMonument(buildAcropolisSummitDedications);
  await waitForMuseumScans();
  group.updateMatrixWorld(true);
}finally{globalThis.fetch=fetch}

const part=name=>group.getObjectByName('acropolis-ded:'+name);
const near=(a,b,tol=.00005)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b);
const matrix=(m,i)=>{
  const pose=new Matrix4();
  m.getMatrixAt(i,pose);
  return pose;
};
function hit(m,i,origin,dir=-1){
  const ray=new Raycaster(origin,new Vector3(0,dir,0),0,.6);
  const [first]=ray.intersectObject(m,false);
  assert.ok(first,m.name+' at '+origin.toArray());
  assert.equal(first.instanceId,i,m.name+' at '+origin.toArray());
  return first.point.y;
}

test('the twelve stele inscriptions are cut into the taper with one layer of stone per cell',()=>{
  const tablets=part('decree-stelae');
  assert.equal(tablets.count,12);
  assert.ok(!part('decree-stelae-inscriptions'));
  const gl=createGLFinishes({pbr:null}).convert(tablets.material,tablets);
  assert.ok(gl.vertexColors&&tablets.material.vertexColors);
  const g=tablets.geometry,{position:p,color:c}=g.attributes;
  assert.ok(g.index.count/3<3000);
  const width=.053*.347,lead=.065*.347,top=1.772;
  const local=i=>{
    const y=p.getY(i),f=1-.148*(y-.38)/1.66;
    return [p.getX(i)/f,y,p.getZ(i)/f];
  };
  const cells=new Set(),index=g.index.array;
  let area=0;
  for(let k=0;k<index.length;k+=3){
    const points=[local(index[k]),local(index[k+1]),local(index[k+2])];
    if(points.some(([x,y,z])=>Math.abs(x)>13*width+.00001||y<top-lead-.00001||y>top+.00001||z<.08))continue;
    points.forEach(([x,y,z],j)=>{
      assert.ok(z<=.098001&&z>=.0964);
      if(z<.0975){
        assert.ok(c.getX(index[k+j])<.4);
        cells.add(Math.floor(13+x/width));
      }
    });
    const [[x,y],[u,v],[r,s]]=points;
    area+=.5*Math.abs((u-x)*(s-y)-(r-x)*(v-y));
  }
  near(area,width*lead*26,.000001);
  assert.equal(cells.size,26);
});

test('the seven level offering tables expose the dressed course above each graded court',()=>{
  const stone=part('offering-tables'),jug=part('offering-table-vessels');
  const surface=offlineMonument(()=>buildAcropolisPavingTerraces(summitContact(group,heightAt)));
  surface.updateMatrixWorld(true);
  const terrain=slopeSurface(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,4);
  const plan=[...smallerDedications()];
  stone.geometry.computeBoundingBox();
  jug.geometry.computeBoundingBox();
  for(let i=0;i<stone.count;i++){
    const pose=matrix(stone,i);
    assert.deepEqual(matrix(jug,i),pose);
    const {x:cx,z:cz}=new Vector3().setFromMatrixPosition(pose);
    const obstacle=plan.find(({pos:[x,z]})=>Math.hypot(x-cx,z-cz)<.0001);
    const upper=jug.geometry.boundingBox.clone().applyMatrix4(pose).max.y;
    assert.ok(heightAt(cx,cz)+obstacle.h>=upper);
    const footing=stone.geometry.boundingBox.clone().applyMatrix4(pose).min.y;
    for(let u=-4;u<=4;u++)for(let v=-3;v<=3;v++){
      const {x,y,z}=new Vector3(u*.183,.14,v*.141).applyMatrix4(pose);
      ray.ray.origin.set(x,y+1,z);
      const grade=Math.max(terrain(x,z),ray.intersectObject(surface)[0]?.point.y??-Infinity);
      assert.ok(grade>footing&&y-grade>.024&&y-grade<.22,'table '+i+' reveal '+(y-grade));
    }
  }
});

test('all sixteen shallow bowls rest on annular feet with hollow bosses and raised rims',()=>{
  for(const [support,vessel,bowls] of [
    ['offering-tables','offering-table-vessels',[[-.34,.06,.185],[.08,-.10,.156]]],
    ['stepped-bases','stepped-base-offerings',[[.32,.04,.185]]],
  ]){
    const stone=part(support),bronze=part(vessel);
    assert.equal(bronze.count,bowls.length===2?7:2);
    assert.equal(classifyFinish(bronze.material,bronze),'bronze');
    for(let i=0;i<bronze.count;i++){
      const pose=matrix(bronze,i);
      const point=(x,y,z)=>new Vector3(x,1.06+y,z).applyMatrix4(pose);
      const contact=(x,z)=>{
        near(hit(stone,i,point(x,.1,z)),point(x,0,z).y);
        near(hit(bronze,i,point(x,-.05,z),1),point(x,0,z).y);
      };
      for(const [x,z,d] of bowls){
        for(let j=0;j<8;j++){
          const a=j*Math.PI*.25+.037;
          contact(x+.2*d*Math.sin(a),z+.2*d*Math.cos(a));
        }
        const rim=hit(bronze,i,point(x+.492*d,.1,z));
        const boss=hit(bronze,i,point(x+.01*d,.1,z));
        const emboss=hit(bronze,i,point(x+.01*d,-.06,z),1);
        const floor=hit(bronze,i,point(x+.2*d,.1,z));
        assert.ok(rim>boss+.006&&boss>emboss+.001&&emboss>floor+.014);
      }
      if(bowls.length===2){
        contact(.36,.04);
        assert.ok(hit(bronze,i,point(.36,.45,.04))<point(.36,.09,.04).y);
      }else contact(-.02,0);
    }
  }
});

test('each turned summit herm receives the bearded stone carving on its collar',()=>{
  const shafts=part('sanctuary-herms'),heads=group.getObjectByName('Street:herm-heads');
  assert.equal(heads.count,3);
  const {geometry}=heads;
  geometry.computeBoundingBox();
  const p=geometry.attributes.position,tip=new Vector3();
  for(let j=0;j<p.count;j++)if(p.getZ(j)>tip.z)tip.fromBufferAttribute(p,j);
  for(let i=0;i<heads.count;i++){
    const pose=matrix(heads,i),seat=new Vector3().setFromMatrixPosition(pose);
    near(hit(shafts,i,seat.clone().add(new Vector3(0,.3,0))),seat.y);
    const bounds=geometry.boundingBox.clone().applyMatrix4(pose);
    assert.ok(bounds.min.y<seat.y&&bounds.min.y>seat.y-.02);
    const local=tip.clone().applyMatrix4(pose).applyMatrix4(matrix(shafts,i).invert());
    assert.ok(Math.abs(local.x)<.018&&local.z>.12&&local.y>1.81);
  }
});

test('court and roadside herms have fitted shoulders and offerings hooked over both arms',async()=>{
  const pillars=offlineMonument(buildClassicalAthenianHerms);
  await waitForMuseumScans();
  const shafts=pillars.getObjectByName('Street:herm-shafts');
  const leaves=pillars.getObjectByName('Street:herm-offerings');
  const faces=pillars.getObjectByName('Street:herm-heads');
  assert.equal(pillars.children.length,3);
  assert.equal(shafts.count,13);
  for(let i=0;i<shafts.count;i++){
    const pose=matrix(shafts,i),head=matrix(faces,i);
    assert.deepEqual(pose.elements,matrix(leaves,i).elements);
    const centre=new Vector3(0,1.825,0).applyMatrix4(pose);
    near(hit(shafts,i,centre.clone().add(new Vector3(0,.18,0))),centre.y);
    near(head.elements[13],centre.y);
  }
  const converted=createGLFinishes({pbr:null}).convert(leaves.material,leaves);
  assert.ok(converted.vertexColors&&converted.side===DoubleSide);
  for(const type of Object.values(stoneHerms)){
    const g=hermShaft(type),stone=new Mesh(g);
    near(g.boundingBox.max.y,type.seat);
    const width=y=>new Raycaster(new Vector3(.4,y,0),new Vector3(-1,0,0))
      .intersectObject(stone)[0].point.x;
    assert.ok(width(.41)>width(1.11)+.01);
    const {arm:[tip,y,h]}=type;
    near(width(y),tip);
    if(type!==stoneHerms.court&&type!==stoneHerms.roadside)continue;
    const offering=new Mesh(hermGarland(type));
    offering.material.side=DoubleSide;
    assert.ok(offering.geometry.index.count/3<660);
    for(const s of [-1,1]){
      const u=s*(tip-.048);
      const bed=hit(stone,undefined,new Vector3(u,y+h+.045,0));
      const leaf=hit(offering,undefined,new Vector3(u,y,0),1);
      near(bed,y+h);
      assert.ok(leaf<bed&&leaf>bed-.002);
    }
    const p=offering.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getX(i))<type.foot[0]*.9)assert.ok(p.getZ(i)>type.foot[1]*.91);
    }
  }
});

test('curved stone seats have continuous backs, level foot ledges and an open centre',()=>{
  const site=offlineMonument(buildSanctuaryExedraeAndBases);
  const seats=site.children.filter(g=>g.name==='sanctuary:exedra');
  assert.equal(seats.length,3);
  for(const [i,{pos:[x,z],r,rot}] of [...exedrae,theatreExedra].entries()){
    const seat=seats[i];
    assert.equal(seat.children.length,3);
    near(seat.position.x,x);
    near(seat.position.z,z);
    near(seat.rotation.y,rot);
    seat.updateMatrixWorld(true);
    const direction=new Vector3(0,-1,0);
    const top=(a,radius)=>{
      const pt=seat.localToWorld(new Vector3(radius*Math.sin(a),2,-radius*Math.cos(a)));
      const [h]=new Raycaster(pt,direction,0,4).intersectObject(seat);
      return h&&h.point.y-seat.position.y;
    };
    const pitch=exedraArc/exedraSegments;
    for(let j=0;j<exedraSegments;j++){
      const a=(j+.5-exedraSegments/2)*pitch;
      near(top(a,r-.34),.66);
      near(top(a,r-.81),.215);
      near(top(a,r+.119),1.52);
      assert.equal(top(a,1.70),undefined);
    }
    for(const side of [-1,1])
      assert.ok(top(side*(exedraArc/2-.03),r-.354)>.93);
    for(let j=1;j<exedraSegments*12;j++){
      const a=(j/12-exedraSegments/2)*pitch;
      const from=seat.localToWorld(new Vector3(0,1.25,0));
      const dir=new Vector3(Math.sin(a-rot),0,-Math.cos(a-rot));
      const [back]=new Raycaster(from,dir,0,r+.15).intersectObject(seat);
      assert.ok(back&&back.distance>r-.04&&back.distance<r);
    }
    if(i===2){
      // The earlier south-facing arc ran through the well, tripod
      // and one occupied bench. Test all three against its real stone.
      for(const part of seat.children){
        const p=part.geometry.attributes.position;
        for(let j=0;j<p.count;j++){
          const v=seat.localToWorld(new Vector3().fromBufferAttribute(p,j));
          for(const [u,w] of [[88,154],[88.9,150.9],[93,151],[98,155.5],[90,154]])
            assert.ok(Math.hypot(v.x-u,v.z-w)>1.55);
        }
      }
    }
  }
});

test('the three inscribed bases hold the offerings above their lips without floating labels',()=>{
  const site=offlineMonument(buildSanctuaryExedraeAndBases);
  site.updateMatrixWorld(true);
  let count=0;
  site.traverse(mesh=>{
    if(!mesh.isMesh)return;
    assert.notEqual(mesh.geometry.type,'PlaneGeometry');
    if(mesh.name!=='sanctuary:dedication-die')return;
    count++;
    const base=mesh.parent;
    const goods=base.getObjectByName('sanctuary:dedication-offerings');
    assert.ok(mesh.material.vertexColors);
    const {position:p,color:c}=mesh.geometry.attributes;
    let cut=0;
    const half=mesh.geometry.boundingBox.max.z;
    for(let j=0;j<p.count;j++)if(c.getX(j)<.3){
      assert.ok(p.getZ(j)<half-.001&&p.getZ(j)>half-.005);
      cut++;
    }
    assert.ok(cut>100);
    for(const [x,z] of [[-.02,0],[.356,.04]]){
      const start=base.localToWorld(new Vector3(x,1.14,z));
      const testRay=dir=>new Raycaster(start.clone().add(new Vector3(0,-dir*.03,0)),new Vector3(0,dir,0),0,.06);
      const [contact]=testRay(1).intersectObject(goods,false);
      const [support]=testRay(-1).intersectObjects(base.children.filter(m=>m!==goods),false);
      near(contact.point.y,start.y);
      near(support.point.y,start.y);
    }
  });
  assert.equal(count,3);
});

test('the inscribed step and stone bases have continuous faces around recessed cuts',()=>{
  const offerings=part('stepped-bases');
  assert.ok(offerings.material.vertexColors&&createGLFinishes({pbr:null})
    .convert(offerings.material,offerings).vertexColors);
  const bases=[
    [promachosStep(),5.254,5.254,.18,0],
    [offerings.geometry,1.52,1.02,1.06,.693-.065*.56],
    ...[[1.52,1.52,1.72,'lemnia'],[1.48,1.48,1.72,'athena'],[3.45,1.70,1.48,'theatre']]
      .map(([w,d,h,name])=>[statueBase({w,d,h},name),w,d,h,.609*h]),
  ];
  for(const [geometry,w,d,h,centre] of bases){
    near(geometry.boundingBox.max.y,h);
    if(centre===0)near(geometry.boundingBox.max.x,2.627);
    const {position:p,color:c}=geometry.attributes;
    let cuts=0;
    for(let i=0;i<p.count;i++){
      if(c.getX(i)>.33)continue;
      assert.ok(p.getZ(i)>d/2-(centre===0?.01062:.0101)&&p.getZ(i)<d/2-.0018);
      assert.ok(Math.abs(p.getY(i)-centre)<.11);
      cuts++;
    }
    assert.ok(cuts>105);
    const mesh=new Mesh(geometry);
    const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1),0,.13);
    let valleys=0;
    for(let i=0;i<240;i++){
      ray.ray.origin.set(w*(i/240-.5)*.874,centre+.01367,d/2+.08);
      const hits=ray.intersectObject(mesh);
      // The small bases have a letter joint at x = 0. The three
      // inscribed blocks on the large square have separate origins.
      assert.equal(hits.length,i===120&&centre!==0?2:1);
      near(hits[0].distance,hits.at(-1).distance,.000001);
      if(hits[0].distance>.08025)valleys++;
    }
    assert.ok(valleys>3);
  }
});

test('all twenty-one feline feet bear on the raised lip and all seven seats on the marble cap',()=>{
  const supports=part('tripod-pedestals'),stands=part('bronze-delphic-tripods');
  assert.equal(supports.count,7);
  assert.equal(stands.count,7);
  for(let i=0;i<stands.count;i++){
    const pose=matrix(stands,i);
    for(let j=0;j<3;j++){
      const a=j*Math.PI*2/3;
      const point=(r,y)=>new Vector3(r*Math.cos(a),y,r*Math.sin(a)).applyMatrix4(pose);
      for(const r of [.312,.344,.375]){
        near(hit(supports,i,point(r,.05)),point(r,0).y);
        near(hit(stands,i,point(r,-.06),1),point(r,0).y);
        near(hit(stands,i,point(r,.05),1),point(r,.09856).y);
      }
      for(const r of [.263,.414])near(hit(stands,i,point(r,.158)),point(r,.10).y);
    }
  }
  const bronze=new Mesh(stands.geometry);
  const pad=a=>{
    const radial=new Vector3(Math.cos(a),0,Math.sin(a));
    const origin=new Vector3(.34,.117,0).addScaledVector(radial,.10);
    const [first]=new Raycaster(origin,radial.negate(),0,.091).intersectObject(bronze);
    return .1-first.distance;
  };
  for(const i of [-3,-1,1,3])for(const offset of [-1,1]){
    assert.ok(pad(i*Math.PI/16)>pad((i+offset)*Math.PI/16)+.004);
  }
});

test('tripod bowls have no open radial joins at the rim, foot or gadroons',()=>{
  const stand=new Mesh(part('bronze-delphic-tripods').geometry);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.42);
  for(let j=0;j<144;j++){
    const a=(j+.073)*Math.PI/72;
    for(const r of [.083,.274,.499]){
      ray.ray.origin.set(r*Math.cos(a),1.61,r*Math.sin(a));
      const [hit]=ray.intersectObject(stand);
      assert.ok(hit&&hit.point.y>1.274,'gap at '+[r,a]);
      if(r>.49)assert.ok(hit.point.y>1.589);
    }
  }
  assert.ok(stand.geometry.index.count<3*10500);
});

test('street and summit markers have a buried socket, tapered shaft and two pitched faces',()=>{
  for(const cluster of [false,true]){
    const g=markerStone(cluster),mesh=new Mesh(g);
    near(g.boundingBox.max.x,.46);
    near(g.boundingBox.max.z,cluster?.31:.28);
    near(g.boundingBox.max.y,cluster?2.29:2.51);
    assert.ok(g.boundingBox.min.y<-.49);
    const crown=x=>new Raycaster(new Vector3(x,3,.085),new Vector3(0,-1,0)).intersectObject(mesh)[0].point.y;
    near(crown(-.29),crown(.29));
    assert.ok(crown(.05)>crown(.29)+.12);
    const width=y=>new Raycaster(new Vector3(.51,y,.01),new Vector3(-1,0,0)).intersectObject(mesh)[0].point.x;
    assert.ok(width(.51)>width(1.86)+.024);
    assert.ok(g.index.count/3<260);
  }
});

test('theatre braziers stand on paving pads and both courts retain the charcoal heat mask',()=>{
  const fires=offlineMonument(buildAcropolisBraziers);
  const gl=createGLFinishes({pbr:null});
  for(const suffix of ['','-theatre']){
    const coals=fires.getObjectByName('acropolis:brazier-coals'+suffix);
    const ash=gl.convert(coals.material,coals);
    assert.ok(ash.vertexColors&&ash.emissiveMap===coals.material.emissiveMap);
    assert.equal(ash.userData.glFinish,'ember');
    assert.equal(coals.count,suffix?2:8);
    const {min,max}=coals.geometry.boundingBox;
    assert.ok(min.y>.13&&max.y<.38);
  }
  const pads=fires.getObjectByName('acropolis:brazier-pads-theatre');
  const bronze=fires.getObjectByName('acropolis:brazier-tripods-theatre');
  const stations=[[68,146.5],[107.6,143.8]];
  assert.equal(pads.count,2);
  for(const [i,[x,z]] of stations.entries()){
    const pad=matrix(pads,i),foot=matrix(bronze,i);
    const p=new Vector3().setFromMatrixPosition(pad);
    near(p.x,x);near(p.z,z);
    for(let j=0;j<24;j++){
      const point=new Vector3(.52*Math.cos(j),-1,.52*Math.sin(j)).applyMatrix4(pad);
      const grade=heightAt(point.x,point.z);
      assert.ok(point.y<grade&&grade<p.y);
    }
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3;
      const point=new Vector3(.34*Math.cos(a),-1.05,.34*Math.sin(a)).applyMatrix4(foot);
      near(hit(pads,i,point.clone().add(new Vector3(0,.04,0))),point.y);
      near(hit(bronze,i,point.clone().add(new Vector3(0,-.04,0)),1),point.y,.002);
    }
  }
});

test('the reclining cast bears on the altar between both rolls and clears the festival paths',async t=>{
  const bytes=readFileSync(new URL('../external_assets/scans/dionysus_reclining.glb',import.meta.url));
  const scan=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,
    bytes.byteOffset+bytes.byteLength),'');
  let done;
  t.mock.method(GLTFLoader.prototype,'load',(url,ready)=>{
    assert.equal(url,'/external_assets/scans/dionysus_reclining.glb');
    done=ready;
  });
  const site=offlineMonument(buildSanctuaryRecliningDionysus);
  site.updateMatrixWorld(true);
  const at=name=>site.getObjectByName('sanctuary:'+name);
  const statue=at('reclining-figure'),support=at('inscribed-pedestal');
  const fallback=statue.geometry.attributes.position;
  const contact=new Set();
  for(let i=0;i<fallback.count;i++){
    if(fallback.getY(i)<0)contact.add(Math.sign(fallback.getX(i)));
  }
  assert.equal(contact.size,2);
  done(scan);
  await waitForMuseumScans();
  const fig=statue.geometry,{min,max}=fig.boundingBox;
  assert.notEqual(fig.attributes.position,fallback);
  near(min.y,-.008);
  near(max.x-min.x,2.70);
  assert.ok(max.y>1.89&&max.y<1.94);
  assert.ok(min.z>-.76&&max.z<.76);
  const rolls=at('stone-bolsters').geometry.attributes.position;
  for(let i=0;i<rolls.count;i++)assert.ok(Math.abs(rolls.getX(i))>max.x+.08);
  // The broad flattened rock is down, head to the spectator's right.
  const p=fig.attributes.position;
  for(let j=0;j<p.count;j++)if(p.getY(j)>max.y-.15)assert.ok(p.getX(j)>.38);
  for(let i=-4;i<=9;i++)for(let j=-3;j<=1;j++){
    const v=site.localToWorld(new Vector3(i*.1,statue.position.y,j*.1));
    const cast=hit(statue,undefined,v.clone().add(new Vector3(0,-.1,0)),1);
    const bed=hit(support,undefined,v.clone().add(new Vector3(0,.1,0)));
    near(bed,v.y);
    assert.ok(cast<bed-.002&&cast>bed-.0081);
  }
  for(const x of [-2.4,2.4])for(const z of [-1.4,1.4]){
    const v=site.localToWorld(new Vector3(x,0,z));
    for(const path of festivalPaths)
      assert.ok(distToPolylineWithTangent(v.x,v.z,path.pts).dist>path.width/2+.4);
    const grade=heightAt(v.x,v.z)+.09;
    assert.ok(v.y-.87<grade&&v.y+.286>grade);
  }
  assert.equal(site.children.length,5);
});
