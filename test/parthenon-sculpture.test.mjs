import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The evidence table that the frieze and the metopes are carved from.
const data=JSON.parse(readFileSync(new URL('../data/history/parthenon-sculpture.json',import.meta.url)));
const known=row=>{
  assert.ok(data.states[row.state],`${row.b??row.n}: state ${row.state}`);
  const keys=row.src.split(' ').filter(Boolean);
  assert.ok(keys.every(k=>data.sources[k]),`${row.b??row.n}: source ${row.src}`);
  if(!keys.length)assert.equal(row.state,'c','only a conjecture may stand without a source');
  if(row.state==='d')assert.ok(row.src.includes('C74')||/drawing/.test(row.note),'a drawing is named');
};

test('every frieze block and every figure is listed once and in order',()=>{
  const want={east:[9,63],west:[16,30],north:[47,136],south:[47,149]};
  let animals=0;
  for(const [side,[blocks,figures]] of Object.entries(want)){
    const list=data.frieze[side].blocks;
    assert.equal(list.length,blocks);
    assert.deepEqual(list.flatMap(b=>b.figs.map(f=>f[0])),Array.from({length:figures},(_,i)=>i+1));
    for(const b of list){
      known(b);
      for(const f of b.figs){
        assert.equal(f.length,data.figure.length);
        assert.ok(f[1]&&f[3]&&/^[LRF]$/.test(f[2]),`${side} ${f[0]}`);
      }
      const n=b.beasts??{};
      animals+=(n.horse??0)+4*(n.team??0)+(n.ox??0)+(n.ram??0);
    }
    for(const n of data.frieze[side].bare)assert.ok(n>=1&&n<=figures);
  }
  // The Acropolis Museum counts 378 people and gods and 245 animals.
  assert.equal(animals,245);
});

test('all 92 metopes are listed, conjecture is named',()=>{
  for(const [side,count] of Object.entries({east:14,west:14,north:32,south:32})){
    const rows=data.metopes[side].rows;
    assert.deepEqual(rows.map(r=>r.n),Array.from({length:count},(_,i)=>i+1));
    for(const r of rows){known(r);assert.ok(r.left[0]);}
  }
  const lost=data.metopes.north.rows.filter(r=>r.state==='c').map(r=>r.n);
  assert.deepEqual(lost,[...Array.from({length:19},(_,i)=>i+4),26]);
});

test('no scan is listed without a full model number and an author',()=>{
  for(const part of ['frieze','metopes','gables'])for(const s of data.scans[part]){
    assert.equal(s.length,data.scans.columns.length);
    assert.match(s[1],/^[0-9a-f]{32}$/);
    assert.ok(s[5]&&s[2]>0);
  }
});
