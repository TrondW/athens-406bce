import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layOut} from '../tools/bank-walls.mjs';
import {walls,bankCells} from '../src/data/bank-walls.js';
import {bankClimbers,planBankTile} from '../src/world/hill-banks.js';
import {atticaGround as ground} from '../src/world/attica-ground.js';

test('the terrace walls on the banks fit the houses, ways and ground of today',async()=>{
  const now=await layOut();
  assert.deepEqual({walls,bankCells},{walls:now.walls,bankCells:now.bankCells},'run node tools/bank-walls.mjs');
  assert.ok(walls.length>40);
  for(const {line,top} of walls){
    const run=line.reduce((n,p,i)=>i?n+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0);
    assert.ok(run>5.5&&run<34,'length '+run);
    for(const p of line)assert.ok(top-ground(...p)<1.05,'coping too high at '+p);
  }
});

test('plants stand thick by the walls and lie in reach of the shared batches',async()=>{
  let most=0,all=0;
  for(let i=-50;i<-40;i++)for(let j=-20;j<-10;j++){const n=planBankTile(i,j,16,ground).length;all+=n;most=Math.max(most,n)}
  assert.ok(all>300&&most<900,all+' '+most);
  assert.ok(bankClimbers().every(o=>[o.x,o.y,o.z,o.yaw].every(Number.isFinite)));
});
