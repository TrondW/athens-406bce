import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Object3D,PerspectiveCamera} from 'three';
import {install,uninstall} from '../src/core/still-matrices.js';

function story(){
  let q=11;const rnd=()=>(q=q*16807%2147483647)/2147483647,all=[new Group()],seen=[];
  for(let i=0;i<300;i++){
    const o=i%41?new Object3D():new PerspectiveCamera();
    o.position.set(rnd()*9,rnd(),rnd()*9);o.rotation.y=rnd()*6;if(i%17===0)o.matrixAutoUpdate=false;
    all[Math.floor(rnd()*all.length)].add(o);all.push(o);
  }
  const pick=()=>all[1+Math.floor(rnd()*300)],root=all[0];
  for(let f=0;f<400;f++){
    const o=pick(),n=f%10;
    if(n===0)o.position.x+=1;
    else if(n===1)o.scale.setScalar(1+rnd());
    else if(n===2)o.quaternion.set(0,Math.sin(f),0,Math.cos(f));
    else if(n===3){o.position.z-=2;o.updateWorldMatrix(true,false)}
    else if(n===4){let into=pick();for(let a=into;a;a=a.parent)if(a===o)into=root;into.add(o)}
    else if(n===5)root.position.x=f;
    else if(n===6)o.updateMatrix();
    else if(n===7){o.position.y+=.5;o.getWorldPosition(root.position.clone())}
    else if(n===8)root.updateMatrixWorld(true);
    root.updateMatrixWorld();
    for(const a of all)seen.push(...a.matrixWorld.elements);
  }
  return seen;
}
test('world matrices are the same as without the shortcut',()=>{
  const quick=story();uninstall();
  const plain=story();install();
  assert.deepEqual(Float64Array.from(quick),Float64Array.from(plain));
});
