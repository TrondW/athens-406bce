import test from 'node:test';
import assert from 'node:assert/strict';
import {greenness,dampness,setSeason,waters,precincts,drawGreen,LEFT,TOP,CELL,COLS,ROWS} from '../src/world/green-ground.js';
import {ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';
import {ploughed,grovePoint} from '../src/world/great-grove-plan.js';

test('banks, springs and groves are green, and the open plain is broken drifts',()=>{
  const {pts,width}=ANCIENT_STREAMS.ilissos;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b),off=width/2+6;
    assert.ok(greenness((a+c)/2-(d-b)/l*off,(b+d)/2+(c-a)/l*off)>.6);
  }
  // A kitchen garden is hoed between its beds; its crops are the green.
  for(const w of waters){assert.ok(w.name.startsWith('watered garden')||greenness(...w.at)>.4,w.name);assert.ok(dampness(...w.at)>.5,w.name)}
  for(const p of precincts)assert.ok(greenness(...p.at)>.35,p.name);
  let green=0,dry=0,n=0;
  for(let x=-900;x<500;x+=11)for(let z=-1500;z<600;z+=13){const g=greenness(x,z);n++;green+=g>.5;dry+=g<.25}
  assert.ok(green/n>.25&&green/n<.75,'green '+green/n);
  assert.ok(dry/n>.08,'dry '+dry/n);
});

test('ploughed soil stays bare and autumn rain brings green',()=>{
  for(const p of ploughed)assert.ok(greenness(...grovePoint((p.u[0]+p.u[1])/2,p.v))<.3);
  const spots=Array.from({length:200},(_,i)=>[-800+i*7,-700+i*5]),sum=()=>spots.reduce((s,q)=>s+greenness(...q),0);
  const summer=sum();setSeason(1.5);const autumn=sum();setSeason(1);
  assert.ok(autumn>summer*1.1);assert.equal(sum(),summer);
  assert.ok(greenness(1e5,1e5)>=0);
});

test('the chart fits below the civic charts of the field atlas',()=>{
  const n=2048,data=new Uint8Array(4*n*n);let done=0;
  drawGreen(data,n,()=>done++);
  assert.equal(done,1);
  let first=n,last=0,rg=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i+=5){const k=4*(j*n+i);if(data[k+2]){first=Math.min(first,j);last=Math.max(last,j)}rg+=data[k]+data[k+1]}
  assert.ok(first>=864+560);assert.ok(last<n);assert.equal(rg,0);
  assert.ok(ROWS/2+12+1430<=n&&2*(COLS+12)<=n);
  // The Academy, Kolonos and the Lyceum lie on it.
  for(const {at:[x,z]} of precincts)assert.ok(x>LEFT+CELL&&z>TOP+CELL&&x<LEFT+COLS*CELL&&z<TOP+ROWS*CELL);
});
