import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera} from 'three';
import {createCivicGrowth,TILE,REACH} from '../src/world/civic-growth.js';

function observer(t){
  const camera=new PerspectiveCamera(65,16/9,.1,1000);
  const field=createCivicGrowth({root:new Group(),heightAt:()=>50,soil:()=>50});
  t.after(()=>field.dispose());
  return (x,z,n=1)=>{
    camera.position.set(x,51.6,z);
    camera.updateMatrixWorld();
    for(let i=0;i<n;i++)field.update(camera);
    return field;
  };
}

for(const [place,x,z,dx,dz] of [['Agora',-354,-315,0,-1],['summit',-110,20,1,0]]){
  test(place+' planting follows half-metre steps across tile boundaries in both directions',t=>{
    const walk=observer(t);
    walk(x,z,240);
    for(const sign of [1,-1]){
      for(let i=1;i<=320;i++){
        const d=sign>0?i/2:160-i/2;
        walk(x+dx*d,z+dz*d);
      }
      const a=x+(sign>0?160*dx:0),b=z+(sign>0?160*dz:0);
      const arrived=walk(a,b,240),cold=observer(t)(a,b,240);
      const radius=Math.ceil(REACH/TILE);
      for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
        const key=[Math.floor(a/TILE)+i,Math.floor(b/TILE)+j].join(',');
        assert.ok(arrived.tiles.has(key),'missing destination tile '+key);
        assert.equal(arrived.tiles.get(key).length,cold.tiles.get(key).length);
      }
      assert.ok(arrived.tiles.size<=220);
      assert.ok(Object.values(arrived.group.userData.drawn).some(n=>n>0));
    }
  });
}
