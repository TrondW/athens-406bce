import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {
  buildAsclepieion,buildCouncilHall,buildCivicHall,buildPaintedStoa,
  buildRoyalStoa,buildSouthStoa,buildSoutheastFountain,
} from '../src/world/athens_monuments.js';

const sitesWithGables=[
  ()=>buildCouncilHall(sites.old_bouleuterion_metroon),
  ()=>buildCouncilHall(sites.new_bouleuterion),
  ()=>buildCivicHall({...sites.arrephorion,H:4.8,variant:'pentelic'}),
  buildAsclepieion,buildPaintedStoa,buildRoyalStoa,buildSouthStoa,buildSoutheastFountain,
];

test('both gables meet their sloping cornices and each mitre has one front face',()=>{
  const ray=new Raycaster();
  // Reach the field but stop before the roof slopes. A tile seen through
  // an opening looked like a hole in the gable of the new council hall.
  ray.far=.995;
  for(const build of sitesWithGables){
    const hall=offlineMonument(build);
    hall.updateMatrixWorld(true);
    const roof=hall.getObjectByName('roof-pediment-cornices').parent;
    const p=roof.children[0].geometry.attributes.position;
    const half=p.getX(0),rise=p.getY(1),end=Math.abs(p.getZ(0));
    for(const sign of [-1,1]){
      const normal=new Vector3(0,0,-sign).transformDirection(roof.matrixWorld);
      const hits=(x,y)=>{
        const point=roof.localToWorld(new Vector3(x,y,sign*(end+1)));
        ray.set(point,normal);
        return ray.intersectObject(roof);
      };
      for(let i=-15;i<=15;i++)for(const depth of [.036,.052,.11]){
        const x=half*i/16+.001,y=rise*(1-Math.abs(x)/half)-depth;
        if(y>.055)assert.ok(hits(x,y).length,hall.name+' open at '+[sign,x,y]);
      }
      // The front faces used to overlap on both sides of the crest.
      const members=roof.children.filter(m=>m.name==='roof-pediment-cornices');
      for(const x of [-.012,.012])for(const height of [.08,.236]){
        const origin=roof.localToWorld(new Vector3(x,rise+height,sign*(end+1)));
        ray.set(origin,normal);
        const front=ray.intersectObjects(members);
        assert.ok(front.length);
        if(front.length>1)assert.ok(front[1].distance-front[0].distance>.0001,hall.name+' overlapping rakes');
      }
    }
  }
});

test('cover tiles engage the slope and the ridge bedding closes the joints between caps',()=>{
  const hall=offlineMonument(()=>buildCouncilHall(sites.new_bouleuterion));
  hall.updateMatrixWorld(true);
  const ribs=hall.getObjectByName('roof-imbrex-ribs');
  const roof=ribs.parent;
  const p=roof.children[0].geometry.attributes.position;
  const half=p.getX(0),rise=p.getY(1),length=2*Math.abs(p.getZ(0));
  const tiles=ribs.geometry.attributes.position;
  let seated=0;
  for(let i=0;i<tiles.count;i++){
    const x=Math.abs(tiles.getX(i));
    if(x<half-.08)continue;
    const depth=rise*(1-x/half)-tiles.getY(i);
    if(depth>0&&depth<.01)seated++;
  }
  assert.ok(seated>80);
  const down=new Vector3(0,-1,0);
  for(let i=1;i<Math.round(length/1.05);i++){
    const z=length*(i/Math.round(length/1.05)-.5);
    const at=roof.localToWorld(new Vector3(.01,rise+.5,z));
    const cap=new Raycaster(at,down).intersectObject(ribs)[0];
    assert.ok(cap&&cap.distance<.35);
  }
});
