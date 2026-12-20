import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute,Group,Mesh} from 'three';
import {planEdgeDrifts,planGroundTile,buildGroundTile,TILE} from '../src/world/ground-dressing-plan.js';
import {vergeSurface} from '../src/world/ground-dressing-edges.js';
import {seatGroundTile} from '../src/world/ground-dressing.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt,isCivicOrWaterExcluded} from '../src/city/athens_master_plan.js';

test('gravel and grass follow the outside edge on Tripods, in Melite and on the north ring',()=>{
  for(const [x,z] of [[242,-95],[-445,-315],[-210,-595]]){
    const cloud=[];
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const opts={ix:Math.floor(x/TILE)+i,iz:Math.floor(z/TILE)+j,seed:406};
      const pieces=planEdgeDrifts(opts);
      assert.deepEqual(planEdgeDrifts(opts),pieces);
      cloud.push(...pieces);
    }
    const near=cloud.filter(p=>Math.hypot(x-p.x,z-p.z)<12);
    assert.ok(near.length>50&&near.length<300);
    assert.ok(near.some(p=>p.kind==='grit')&&near.some(p=>p.kind==='tuft'));
    assert.equal(new Set(cloud.map(p=>p.x+','+p.z)).size,cloud.length);
    for(const p of cloud){
      assert.ok(!isCivicOrWaterExcluded(p.x,p.z));
      for(const road of ANCIENT_ROADS){
        const gap=distToPolylineWithTangent(p.x,p.z,road.pts).dist-roadWidthAt(road,p.x,p.z)*.5;
        assert.ok(gap>=.34+p.radius);
      }
    }
  }
});

test('footing chips hug the wall and the approach mask removes whole fragments',()=>{
  const footing={cx:-200,cz:-603,halfW:4,halfD:4,rotY:-.1};
  const tile={ix:-11,iz:-31,seed:406,edges:true,footings:[footing]};
  const loose=planEdgeDrifts({...tile,footings:[]});
  assert.ok(planEdgeDrifts(tile).length>loose.length);
  const ground=()=>66;
  const samples={surface:ground,heightAt:ground,walkableHeightAt:ground};
  assert.equal(seatGroundTile(buildGroundTile(tile),{...samples,swept:()=>true},0,0),null);
  const geometry=seatGroundTile(buildGroundTile(tile),samples,0,0);
  assert.ok(geometry.attributes.position.array.every(Number.isFinite));
});

test('residential herbs and rubble leave both arms of the Melite fork and the lane surfaces clear',()=>{
  for(const [x,z] of [[-535,-114],[240,-340],[-210,-595]]){
    const roots=new Set();
    let herbs=0,rocks=0,triangles=0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const tile={ix:Math.floor(x/TILE)+i,iz:Math.floor(z/TILE)+j,seed:406,edges:true};
      const base=3*(planGroundTile(tile).length+planEdgeDrifts(tile).length);
      const {points,anchors}=buildGroundTile(tile);
      for(let p=base;p<anchors.length;p+=3){
        const u=anchors[p],v=anchors[p+1],start=anchors[p-1]??0,end=anchors[p+2];
        const key=u+','+v;
        assert.ok(!roots.has(key));
        roots.add(key);
        assert.ok(!isCivicOrWaterExcluded(u,v));
        let radius=0,low=Infinity,high=-Infinity;
        for(let k=start;k<end;k+=3){
          radius=Math.max(radius,Math.hypot(points[k],points[k+2]));
          low=Math.min(low,points[k+1]); high=Math.max(high,points[k+1]);
        }
        assert.ok(low<0&&high>0);
        for(const road of ANCIENT_ROADS){
          const gap=distToPolylineWithTangent(u,v,road.pts).dist-roadWidthAt(road,u,v)*.5;
          assert.ok(gap>radius);
        }
        triangles+=(end-start)/9;
        if(high>.08)herbs++;else rocks++;
      }
    }
    assert.ok(herbs>40&&rocks>60&&triangles<20000);
  }
});

test('the workshops in Melite have patches at the sides and gaps along both kerbs',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='street_of_marble_workers');
  const start=road.pts.findIndex(([x,z])=>x===-445&&z===-315);
  const [x,z]=road.pts[start],[u,v]=road.pts[start+1];
  const length=Math.hypot(u-x,v-z),tx=(u-x)/length,tz=(v-z)/length;
  const occupied=[new Set(),new Set()],outer=[0,0];
  for(let ix=-24;ix<=-22;ix++)for(let iz=-16;iz<=-14;iz++){
    const tile={ix,iz,seed:406,edges:true};
    const {anchors}=buildGroundTile(tile);
    // Inspect both the chip drifts and herbs together. Overlapping
    // irregular distributions can still combine into a continuous row.
    for(let i=3*planGroundTile(tile).length;i<anchors.length;i+=3){
      const dx=anchors[i]-x,dz=anchors[i+1]-z;
      const t=dx*tx+dz*tz,n=dx*tz-dz*tx,side=n>0?0:1;
      const gap=Math.abs(n)-roadWidthAt(road,x+dx,z+dz)*.5;
      if(t<1||t>31||gap>6)continue;
      if(gap<1.2)occupied[side].add(Math.floor((t-1)/3));
      if(gap>2.1)outer[side]++;
    }
  }
  for(const side of [0,1]){
    assert.ok(occupied[side].size>=2&&occupied[side].size<=7);
    assert.ok(outer[side]>=10);
  }
});

test('a translucent sloped verge never suspends the underside of a stone or the roots of a tuft',()=>{
  const group=new Group(),soil=(x,z)=>10+.027*x-.01*z;
  const g=new BufferGeometry();
  const pts=[[-5,-5],[5,-5],[-5,5],[5,5]].flatMap(([x,z])=>[x,soil(x,z)+.051+.003*x,z]);
  g.setAttribute('position',new Float32BufferAttribute(pts,3));
  g.setIndex([0,2,1,1,2,3]);
  group.add(new Mesh(g));
  const surface=vergeSurface(group,soil);
  assert.equal(surface(10,12),soil(10,12));
  for(const x of [-4,0,2.3])assert.ok(Math.abs(surface(x,-1)-soil(x,-1)-.051-.003*x)<1e-6);
  const points=new Float32Array([-.05,-.012,0,.05,-.012,0,0,.035,.04, 0,0,0,0,.003,.05,.04,.001,0]);
  const data={anchors:[1,-1,9,2,2,18],points,colours:new Float32Array(points.length)};
  const result=seatGroundTile(data,{surface,soil,heightAt:soil,walkableHeightAt:soil},0,0);
  const p=result.attributes.position;
  for(const j of [0,1])assert.ok(p.getY(j)<soil(p.getX(j),p.getZ(j)));
  assert.ok(p.getY(2)>surface(p.getX(2),p.getZ(2)));
  for(const j of [3,4,5])assert.ok(p.getY(j)<soil(p.getX(j),p.getZ(j))+.004);
});
