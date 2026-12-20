import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three/webgpu';
import {jarCover} from '../src/streaming/workshop-craft.js';
import {press} from '../src/streaming/workshop-layout.js';
import {storageJar} from '../src/streaming/fired-clay.js';
import {ropeCharts} from '../src/streaming/hemp-rope.js';

test('linen covers fit the existing pithos rims and lids without expanding their floor footprint',()=>{
  const mat=new MeshBasicMaterial({side:DoubleSide});
  for(const [i,phase] of [[0,.56],[4,-.39]]){
    const [x,z,s]=press.jars[i];
    const {cloth,ties}=jarCover(x,z,s,phase);
    const fabric=new Mesh(cloth,mat),jar=new Mesh(storageJar(x,0,z,s),mat);
    const ray=new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0));
    for(const g of [...ropeCharts(ties),cloth]){
      const {position:p,normal,uv}=g.attributes;
      for(const a of [normal,p,uv])assert.ok(a.array.every(Number.isFinite));
      for(let k=0;k<p.count;k++){
        assert.ok(Math.hypot(p.getX(k)-x,p.getZ(k)-z)<.43*s);
        assert.ok(p.getY(k)>.74*s);
      }
    }
    const tip=ray.intersectObject(fabric)[0].point.y;
    assert.ok(Math.abs(tip-(1.09*s+.084))<.006);
    for(let j=0;j<36;j++){
      const a=2*Math.PI*(j+.23)/36,u=Math.cos(a),v=Math.sin(a);
      for(const y of [.926,.969,.997,1.037,1.064,1.084]){
        ray.ray.origin.set(x+u,y*s,z+v);
        ray.ray.direction.set(-u,0,-v);
        const fabricHit=ray.intersectObject(fabric)[0],jarHit=ray.intersectObject(jar)[0];
        assert.ok(fabricHit.distance<jarHit.distance,'cloth is outside clay');
        if(y===.969)assert.ok(jarHit.distance-fabricHit.distance<.015*s);
      }
    }
  }
});
