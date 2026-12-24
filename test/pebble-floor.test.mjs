// Pebble floors: every list of stones can be read, fills its floor, and every
// picture lies in one place only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {pebbleSizes} from '../src/data/pebbles/index.js';
import {readStones,stoneTables,trimFloors,pebbleStore} from '../src/arch/pebble-floor.js';

const dir=new URL('../src/data/pebbles/',import.meta.url),read=f=>readStones(inflateRawSync(readFileSync(new URL(f+'.bin',dir))));

test('each floor is packed with stones of a plausible size',()=>{
  assert.deepEqual(readdirSync(dir).filter(f=>f.endsWith('.bin')).map(f=>f.slice(0,-4)).sort(),Object.keys(pebbleSizes).sort());
  for(const [file,[w,h]] of Object.entries(pebbleSizes)){
    const s=read(file);assert.ok(Math.abs(s.w-w)<.001&&Math.abs(s.h-h)<.001,file);
    let area=0,big=0;const most=file==='cobble'?700:175; // stones of a yard are as big as a fist
    for(let i=0;i<s.n;i++){area+=Math.PI*s.a[i]*s.b[i]*1e-8;if(s.a[i]>most)big++;assert.ok(s.tone[i]*3+2<s.palette.length)}
    assert.ok(area/(w*h)>.70&&area/(w*h)<1.05,`${file} covers ${(area/(w*h)).toFixed(2)}`);
    assert.ok(big/s.n<.01,file+' has boulders');
  }
});

test('the grid finds a stone under almost every point and its tables stay small',()=>{
  for(const [file,tile] of [['grand-stag',false],['court',true]]){
    const g=stoneTables(read(file),tile);let r;while(!(r=g.next()).done);const t=r.value;
    let empty=0;for(let i=0;i<t.grid.length;i+=4)if(!t.grid[i])empty++;
    assert.ok(empty/(t.grid.length/4)<.06,`${file}: ${empty} empty cells`);
    assert.ok(t.grid.byteLength+t.stones.byteLength+t.far.byteLength<9e6,file);
  }
});

// Borders, door panels, plain fields and carpets are laid wherever a floor is
// finished; a picture belongs to one room, or to one set for one house.
// The floor-layer who works for the player in the end has the cock of another small dining room in his pattern-book.
const own='small-horsecock';
const sheets=/^(bands|field|carpet|panels|court|cobble)/;
test('no picture is laid twice, and all are laid',()=>{
  const src=new URL('../src/',import.meta.url),used={};
  for(const f of readdirSync(src,{recursive:true}).filter(f=>f.endsWith('.js')&&!f.startsWith('data/pebbles'))){
    if(!existsSync(new URL(f,src)))continue;const text=readFileSync(new URL(f,src),'utf8');
    for(const k of Object.keys(pebbleSizes)){const n=text.split(`'${k}'`).length-1;if(n)used[k]=(used[k]??0)+n}
  }
  for(const k of Object.keys(pebbleSizes))if(sheets.test(k))assert.ok(used[k]>0||k.startsWith('bands')||k==='panels',k+' is not used');else assert.equal(used[k],1+(k===own),k);
});

test('floors not seen for a while give up their tables once twenty-four megabytes are held',()=>{
  const gone=[],hold=(file,seen,bytes)=>pebbleStore.files.set(file,{file,seen,ready:{bytes,...Object.fromEntries(['grid','stones','far'].map(k=>[k,{dispose:()=>gone.push(file)}]))}});
  hold('a',1000,12e6);hold('b',9000,12e6);hold('c',500,12e6);
  trimFloors(10000);
  assert.deepEqual([...pebbleStore.files.keys()],['a','b']);assert.equal(gone.length,3);
  hold('d',9500,12e6);trimFloors(10000);assert.deepEqual([...pebbleStore.files.keys()],['b','d']);
  hold('e',9900,12e6);trimFloors(10000);assert.equal(pebbleStore.files.size,3,'what is in view stays');
  pebbleStore.files.clear();
});
