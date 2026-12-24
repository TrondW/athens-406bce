import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Raycaster,Vector3} from 'three';
import {maidenGeometry,offlineMonument} from '../pipeline/monument-models.mjs';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {marbleMaterial} from '../src/materials/marble.js';
import {erechtheionBase,erechtheionPlan,maidenHeight} from '../src/arch/erechtheion-plan.js';
import {maidenMoulding} from '../src/arch/erechtheion.js';
import {doorway} from '../src/arch/erechtheion-door.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {selectLocation} from '../tools/city-scenes.mjs';

const {world}=await prepareWorld();
const caryatidScan=await maidenGeometry();
const hall=offlineMonument(()=>buildErechtheion({caryatidScan}));
hall.updateMatrixWorld(true);
const plan=erechtheionPlan();
const base=hall.position.y;
const walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' should be '+b);
const at=(x,y,z)=>hall.localToWorld(new Vector3(x,y,z));
const first=(p,q)=>new Raycaster(p,q.clone().sub(p).normalize()).intersectObject(hall)[0];

test('the north, east and west gables expose the painted field without a projecting relief',()=>{
  const fields=hall.getObjectsByProperty('name','roof-pediment-tympanum-blue');
  assert.equal(fields.length,2);
  let checked=0;
  for(const field of fields){
    field.geometry.computeBoundingBox();
    const {max}=field.geometry.boundingBox;
    const ends=field.parent.rotation.y?[1]:[-1,1];
    for(const end of ends){
      const probe=offset=>field.localToWorld(new Vector3(.018,.47*max.y,end*(max.z+offset)));
      const hit=first(probe(.2),probe(-.1));
      assert.equal(hit.object.name,field.name);
      near(hit.distance,.2);
      checked++;
    }
  }
  assert.equal(checked,3);
});

test('the stone shelf wins the depth test where the soffit closes each gable',()=>{
  const gl=createGLFinishes(),soffits=hall.getObjectsByProperty('name','roof-soffit');
  assert.equal(soffits.length,2);
  for(const soffit of soffits){
    assert.equal(soffit.material,soffits[0].material);
    const roof=soffit.parent,shelf=roof.getObjectByName('roof-pediment-cornices');
    soffit.geometry.computeBoundingBox();
    const {min,max}=soffit.geometry.boundingBox;
    for(const end of roof.rotation.y?[1]:[-1,1]){
      const contact=roof.localToWorld(new Vector3(.2,min.y,end*(max.z-.03)));
      // From just below the porch to nearly level with the cornice.
      for(const run of [0,4,23]){
        const direction=new Vector3(0,1,-end*run).transformDirection(roof.matrixWorld);
        const ray=new Raycaster(contact.clone().addScaledVector(direction,-5),direction);
        near(ray.intersectObject(shelf)[0].distance,5);
        near(ray.intersectObject(soffit)[0].distance,5);
      }
    }
    for(const mat of [soffit.material,gl.convert(soffit.material,soffit)]){
      assert.ok(mat.polygonOffset&&mat.polygonOffsetUnits>=2);
      assert.ok(mat.polygonOffsetFactor>0&&mat.polygonOffsetFactor<.1);
    }
    assert.equal(shelf.material.polygonOffset,false);
  }
  assert.equal(marbleMaterial({variant:'interior',tint:0x3f362c}).polygonOffset,false);
  gl.dispose();
});

test('the six scanned supports bear on a single slab in opposing groups of three',()=>{
  const bounds=mesh=>{
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
  };
  const {south}=plan;
  const caps=bounds(hall.getObjectByName('erechtheion:caryatid-capitals'));
  const underside=hall.getObjectByName('erechtheion:caryatid-soffit');
  const beamY=bounds(underside).min.y+underside.parent.position.y;
  near(caps.max.y,beamY);
  const west=hall.getObjectsByProperty('name','erechtheion:caryatid-west');
  const east=hall.getObjectsByProperty('name','erechtheion:caryatid-east');
  assert.equal(west.length,3);
  assert.equal(east.length,3);
  for(const m of [...east,...west]){
    const b=bounds(m);
    near(b.min.y,south.top);
    near(b.max.y,beamY-south.capital);
    near(b.max.y-b.min.y,maidenHeight);
    assert.ok(b.max.y>caps.min.y);
    const {x,z}=m.position;
    const support=first(at(x,beamY-.005,z),at(x,beamY+.02,z));
    assert.equal(support.object,underside);
  }
  const knee=m=>{
    const p=m.geometry.attributes.position;
    let left=0,right=0;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<.64||p.getY(i)>.82)continue;
      if(p.getX(i)>0)left=Math.max(left,p.getZ(i));
      else right=Math.max(right,p.getZ(i));
    }
    return left-right;
  };
  assert.ok(knee(west[0])>.06 && knee(east[0])<-.06);
  const a=west[0].geometry.index,b=east[0].geometry.index;
  for(let i=0;i<a.count;i+=3){
    assert.equal(a.getX(i),b.getX(i+1));
    assert.equal(a.getX(i+1),b.getX(i));
    assert.equal(a.getX(i+2),b.getX(i+2));
  }
});

test('the south architrave retains flat uncarved discs without raised central buttons',()=>{
  const {south:s}=plan;
  const y=s.top+maidenHeight+s.capital+.48;
  const face=s.x-(s.w-.1)/2;
  for(let i=0;i<8;i++){
    const z=s.z-2.45+i*.7;
    for(const u of [-.084,.01,.085]){
      const hit=first(at(face-.3,y+.015,z+u),at(face,y+.015,z+u));
      assert.equal(hit.object.name,'erechtheion:caryatid-disc-blanks');
      near(hit.distance,.245);
    }
  }
});

test('the stones below the Maidens touch, and the joints between them are drawn by the marble',()=>{
  const {south:s,cella}=plan;
  const face=s.x-(s.w-.30)/2;
  const mesh=hall.getObjectByName('erechtheion:caryatid-parapet-ashlar');
  // One plane, on the joints as beside them: nothing for the light to rake into.
  for(const y of [.50,.79,1.119,1.121,1.31,1.579,1.581,1.84])for(let i=-160;i<=160;i++){
    const z=s.z+i*(s.d-.32)/320,hit=first(at(face-.10,y,z),at(face,y,z));
    assert.equal(hit.object,mesh,'gap at '+[y,z]);
    near(hit.distance,.10-.0435,1e-5);
  }
  // Both flanks run back to the wall of the cella.
  for(const side of [-1,1])for(let x=s.x-s.w/2+.2;x<-cella.w/2-.05;x+=.05){
    const z=s.z+side*(s.d-.30)/2,hit=first(at(x,1.3,z+side*.3),at(x,1.3,z));
    assert.equal(hit.object,mesh,'flank at '+x);
  }
  // Each corner of a stone knows its place in it, in metres.
  const {position:q,stones}=mesh.geometry.attributes;
  for(let i=0;i<stones.count;i+=4){
    const [w,h]=[Math.abs(stones.getZ(i)),stones.getW(i)];
    const side=(j,k)=>Math.hypot(q.getX(j)-q.getX(k),q.getY(j)-q.getY(k),q.getZ(j)-q.getZ(k));
    if(stones.getX(i)!==0||stones.getY(i)!==0)continue;
    near(side(i,i+1),w,2e-5);near(side(i+1,i+2),h,2e-5);
  }
});

test('the moulding turns both corners and each bead returns into the stone',()=>{
  const {south:s}=plan,p=s.podium;
  for(const [cx,cz,nx,nz,length] of [
    [s.x-s.w/2-.02,s.z,-1,0,s.d],
    [p.x,s.z-s.d/2-.02,0,-1,p.w],
    [p.x,s.z+s.d/2+.02,0,1,p.w]
  ]){
    const count=Math.round(length/.088);
    for(let i=0;i<count;i++){
      const u=(i+.5)*length/count-length/2;
      const pt=p=>at(cx+nz*u+p*nx,2.09,cz-nx*u+p*nz);
      const hit=first(pt(.045),pt(0));
      assert.equal(hit.object.name,'erechtheion:ornament-bands');
      near(hit.distance,.025);
      near(first(pt(.01),pt(0)).distance,.01);
    }
  }
  const pos=maidenMoulding(s).attributes.position;
  for(let i=0;i<pos.count;i+=5)for(const k of [i,i+4]){
    assert.ok(Math.abs(pos.getX(k)-s.x)<s.w/2+.018&&Math.abs(pos.getZ(k)-s.z)<s.d/2+.018);
  }
});

test('both bands of carved relief follow the changing radius of every basket capital',()=>{
  const {south:s}=plan;
  const caps=hall.getObjectByName('erechtheion:caryatid-capitals');
  for(const [cx,cz] of s.supports)for(let j=0;j<18;j++){
    for(const [u,y,depth] of [[0,.104,.0195],[.5,.042,.0105]]){
      const a=(j+u)*Math.PI/9;
      const point=r=>at(cx+r*Math.sin(a),s.top+maidenHeight+y,cz+r*Math.cos(a));
      const origin=point(.35);
      const hits=new Raycaster(origin,point(0).sub(origin).normalize()).intersectObject(caps);
      const relief=hits[0].distance;
      const basket=hits.find(h=>h.distance>relief+.002);
      near(basket?.distance-relief,depth,.0015);
    }
  }
});

test('east and north orders stand on separate levels and collide at their true axes',()=>{
  near(base,erechtheionBase(heightAt));
  const n=plan.north;
  near(n.floor-2*.30,-3*.19-3.24);
  for(const [side,axes,floor,height] of [['north',n.columns,n.floor,n.height],['east',plan.east,0,6.58]]){
    // The same six up close, from the next porch and from afar.
    const own=hall.matrixWorld.clone().invert(),seats=['','-mid','-far'].map(far=>{
      const list=[];
      for(const o of hall.getObjectsByProperty('name','erechtheion:'+side+'-column'+far)){
        o.geometry.computeBoundingBox();
        const {min,max}=o.geometry.boundingBox;
        for(let i=0;i<o.count;i++){
          const m=new Matrix4();
          o.getMatrixAt(i,m);
          const [x,y,z]=new Vector3().setFromMatrixPosition(m.premultiply(o.matrixWorld).premultiply(own));
          list.push([x,y+min.y,z,y+max.y]);
        }
      }
      return list;
    });
    for(const list of seats)assert.equal(list.length,6);
    for(const [x,z] of axes){
      for(const list of seats){
        const [,low,,high]=list.find(c=>Math.hypot(c[0]-x,c[2]-z)<1e-4);
        near(low,floor);
        near(high,floor+height);
      }
      const p=at(x,floor,z);
      near(walk(p.x,p.z),p.y);
      assert.equal(world.resolveCapsule(p.x+.05,p.z,p.y).hitTag,'monument:erechtheion-col');
    }
  }
});

test('walk from the gate, around the olive and through the passage without a step or invisible barrier',()=>{
  const {court,north}=plan;
  const path=[[0,court.gate],[2.6,-18.2],[2.6,north.passage],[6.5,north.passage],
    [6.5,-9.76],[9.5,-9.76],[9.5,-4.65]];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    for(let j=0;j<=50;j++){
      const p=at(x+(u-x)*j/50,north.floor,z+(v-z)*j/50);
      near(walk(p.x,p.z),p.y);
      const resolved=world.resolveCapsule(p.x,p.z,p.y);
      assert.equal(resolved.hitTag,null);
    }
  }
  const wall=at(5.01,north.floor,north.passage+1.10);
  assert.equal(world.resolveCapsule(wall.x,wall.z,wall.y).hitTag,'monument:erechtheion');
});

test('the bonded Pandroseion flags carry the full stair width to a level court in a single draw',()=>{
  const paving=hall.getObjectByName('Pandroseion:paving');
  const {geometry:g,material}=paving;
  assert.ok(paving.userData.walkable&&paving.userData.noMerge&&material.vertexColors);
  assert.equal(g.groups.length,0);
  assert.ok(g.index.count<12000);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const baseY=plan.court.floor;
  for(const x of [-1.874,-1.04,-.03,.55,1.874]){
    let before=baseY,count=0;
    for(let i=0;i<160;i++){
      const q=at(x,baseY+1,plan.court.gate+.18-.05*i);
      if(.05*i>2.35)break;
      ray.ray.origin.copy(q);
      const [hit]=ray.intersectObject(paving);
      assert.ok(hit);
      const y=hit.point.y-base;
      assert.ok(y<=before+.0001 && y>=before-.1901);
      if(before-y>.01)count++;
      before=y;
    }
    assert.ok(count===4,count+' risers');
  }
  for(let i=0;i<12;i++)for(let j=0;j<17;j++){
    ray.ray.origin.copy(at(-5.11+j*.625,baseY+1,plan.court.gate-.12+1.1*i));
    near(ray.intersectObject(paving)[0].distance,1);
  }
});

test('the west gate keeps a full-width opening, with four garland ties outside its coping',()=>{
  const gate=hall.getObjectByName('erechtheion:olive-gate');
  const garden=hall.getObjectByName('Pandroseion:offerings');
  const z=plan.court.gate;
  function trace(x,y,obj){
    const start=gate.localToWorld(new Vector3(x,y,z-.8));
    const end=gate.localToWorld(new Vector3(x,y,z+.8));
    return new Raycaster(start,end.sub(start).normalize(),0,1.6).intersectObject(obj)[0];
  }
  for(const side of [-1,1]){
    for(const h of [.25,1.6,2.71]){
      assert.ok(trace(1.34*side,h,gate));
      assert.equal(trace(1.319*side,h,gate),undefined);
    }
    assert.ok(trace(0,2.77,gate));
    assert.equal(trace(0,2.75,gate),undefined);
    for(const x of [2.118,5.25]){
      const face=trace(side*x,2.108,gate);
      const peg=trace(side*x,2.108,garden);
      assert.ok(peg.distance<face.distance-.19);
    }
  }
});

test('the olive curb retains soil above the paving and the sixteen radial joints are backed',()=>{
  const curb=hall.getObjectByName('erechtheion:olive-curb');
  const [x,z]=plan.court.olive;
  for(let j=0;j<32;j++){
    const a=Math.PI*j/16;
    const p=curb.localToWorld(new Vector3(x+1.69*Math.sin(a),1,z+1.69*Math.cos(a)));
    const [hit]=new Raycaster(p,new Vector3(0,-1,0)).intersectObject(curb);
    near(1-hit.distance,j%2?.498:.48);
  }
});

test('the centre rays land on the actual sculptures, olive, grille and north colonnade',()=>{
  const targets={porch:'erechtheion:caryatid-east',v015:'erechtheion:caryatid-west',
    v016:'erechtheion:north-column',olive:'Pandroseion:sacred-olive',
    gateway:'Pandroseion:sacred-olive',screen:'erechtheion:west-grille'};
  for(const v of selectLocation('erechtheion').views){
    let eye,aim;
    if(v.walk){
      const [x,z,yaw,pitch]=v.walk;
      const floor=walk(x,z);
      assert.equal(world.resolveCapsule(x,z,floor).hitTag,null);
      eye=new Vector3(x,floor+1.68,z);
      aim=eye.clone().add(new Vector3(-Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)));
    }else{
      const [x,z]=v.posXZ,[u,w]=v.targetXZ;
      eye=new Vector3(x,heightAt(x,z)+v.dy,z);
      aim=new Vector3(u,heightAt(u,w)+v.tdy,w);
    }
    assert.equal(first(eye,aim)?.object.name,targets[v.id],v.id);
  }
});

test('east, south and west approaches rise in walkable steps and the retaining faces stop entry',()=>{
  for(const [x,z,u,v] of [[0,17,0,7.5],[-16,-2,-5.6,-2],[-18,-24,-8,-24],[0,-38,0,-24.6]]){
    let previous;
    for(let i=0;i<=160;i++){
      const p=at(x+(u-x)*i/160,0,z+(v-z)*i/160);
      const h=walk(p.x,p.z);
      if(i>0)assert.ok(Math.abs(h-previous)<.2,'abrupt change of '+(h-previous)+' at '+[x,z,u,v,i]);
      assert.equal(world.resolveCapsule(p.x,p.z,h).hitTag,null);
      previous=h;
    }
  }
  // The court has walls on the south and the north, and the block at the corner of the temple closes the first.
  for(const [x,z] of [[-5.3,-26],[5.3,-20],[-5.4,-13.2]]){
    const p=at(x,0,z);
    assert.match(world.resolveCapsule(p.x,p.z,walk(p.x,p.z)).hitTag??'',/^pandroseion:|erechtheion/,String([x,z,walk(p.x,p.z)-base]));
  }
});

test('the open coffer, tiled slope and grating share a vertical sightline above the north recess',()=>{
  const {north:n}=plan,{x,z}=n.well;
  const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
  const trace=(hall,p,d)=>new Raycaster(p,d).intersectObject(hall)[0];
  for(const a of [-.35,0,.35])for(const b of [-.35,0,.35]){
    const eye=at(x+a,n.floor+1.2,z+b);
    assert.equal(trace(hall,eye,up),undefined);
  }
  const well=at(x,n.floor+1,z);
  assert.equal(trace(hall,well,down).object.name,'erechtheion:north-grate');
  const through=trace(hall,at(x+.05,n.floor+1,z+.05),down);
  assert.equal(through.object.name,'erechtheion:north-recess');
  assert.ok(through.point.y<base+n.floor-.4&&through.point.y>base+n.floor-.86);
  assert.ok(heightAt(through.point.x,through.point.z)<through.point.y);
  assert.equal(world.resolveCapsule(well.x,well.z,base+n.floor).hitTag,'monument:erechtheion-well');
  const neighbour=at(x,n.floor+1,z-(n.d-1.33)/5);
  assert.equal(trace(hall,neighbour,up).object.name,'erechtheion:ornament-bands');
  const compare=offlineMonument(()=>buildErechtheion({caryatidScan,northOpening:false}));
  compare.updateMatrixWorld(true);
  assert.equal(trace(compare,well,up).object.name,'erechtheion:ornament-bands');
  near(trace(compare,well,down).point.y,base+n.floor);
  assert.equal(compare.getObjectByName('erechtheion:north-wellhead'),undefined);
});

test('both north door rings have a hollow centre and a solid lower arc',()=>{
  // The leaves stand open, a quarter turn and a little more into the room.
  const rings=hall.getObjectByName('erechtheion:north-fittings'),{half}=doorway,turn=1.60;
  const place=(x,y,z)=>rings.localToWorld(new Vector3(x,y,z));
  for(const sign of [-1,1]){
    const c=Math.cos(turn),s=Math.sin(turn),a=half-.24,open=[sign*(half-a*c),-.68-a*s];
    const hit=y=>new Raycaster(place(open[0]-sign*s*.6,y+.02,open[1]+c*.6),place(sign*s,0,-c).sub(place(0,0,0)).normalize(),.05,.70)
      .intersectObject(rings)[0];
    assert.equal(hit(1.44-.083),undefined);
    assert.ok(hit(1.44-.166));
  }
});
