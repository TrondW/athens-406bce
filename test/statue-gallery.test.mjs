import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {BoxGeometry,Matrix4,Vector3} from 'three';
import {level,placeStatue,readCast,reach,standOn,statueSites} from '../src/sculpt/gallery.js';
import {createSunDepth,sunValues} from '../src/sculpt/sun-depth.js';

const dir=new URL('../assets/sculpture/',import.meta.url),files=readdirSync(dir),bytes=f=>{const b=readFileSync(new URL(f,dir));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const far=readCast(bytes('far.bin'));

test('a statue changes its mesh with distance and holds it at the border',()=>{
  assert.deepEqual([1,15,100,900].map(d=>level(d,1)),[0,1,2,3]);
  assert.equal(level(reach[0]*1.05,1,0),0);assert.equal(level(reach[0]*1.05,1,1),1);
  assert.equal(level(30,5),0,'a colossus keeps its detail further');
});
test('every statue in the city has its files',()=>{
  const source=['src/world/athens_sculptures.js','src/arch/council-lobby.js','src/arch/dionysos-dressing.js','src/streaming/doorway-herm.js','src/city/public-places.js'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')).join('\n');
  const used=[...source.matchAll(/figure:'(\w+)'(?:,finish:'(\w+)')?/g)].map(m=>[m[1],m[2]??'bronze']).concat([...source.matchAll(/\['(\w+)','(bronze|saffron|white|marble)'/g)].map(m=>[m[1],m[2]])).concat(['mistress','couple','sisters'].map(n=>['stele-'+n,'painted']),[...readFileSync(new URL('../src/world/athens_monuments.js',import.meta.url),'utf8').matchAll(/placeStatue\(\{figure:'(\w+)',finish:'(\w+)'/g)].map(m=>[m[1],m[2]]));
  assert.ok(used.length>12);
  for(const [f,k] of used){
    assert.ok(far.some(l=>l.name===f+'-'+k),f+'-'+k+' far');
    for(const n of ['near','middle'])for(const part of [`${f}-${n}-normal`,`${f}-${k}-${n}-colour`,`${f}-${k}-${n}-orm`])assert.ok(files.includes(part+'.ktx2'),part);
  }
});
test('the maidens of the Erechtheion are three sisters, each used twice',()=>{
  const source=readFileSync(new URL('../src/world/athens_monuments.js',import.meta.url),'utf8'),list=[...source.match(/const maidens=(\[\[.*?\]\])/)[1].matchAll(/'([\w-]+)','(\w+)'/g)];
  assert.equal(list.length,3);
  for(const [,f,k] of list){assert.ok(far.some(l=>l.name===f+'-'+k),f+'-'+k);for(const part of [`${f}-near-normal`,`${f}-${k}-near-colour`,`${f}-${k}-middle-orm`])assert.ok(files.includes(part+'.ktx2'),part)}
  assert.deepEqual([...source.match(/maidenAt=\[([\d,]+)\]/)[1].split(',')].sort(),['0','0','1','1','2','2']);
});
test('meshes are whole, small and stand on their bases',()=>{
  for(const f of files.filter(f=>f.endsWith('.bin')&&!/^parthenos-/.test(f))){
    const cast=f==='far.bin'?far:readCast(bytes(f));
    for(const {geometry:g,name} of cast){
      const n=g.attributes.position.count,i=g.index.array;assert.ok(i.every(k=>k<n),f);assert.ok(i.length/3<(f!=='far.bin'?55000:/^stele/.test(name)?3800:2500),name??f);   // a grave relief is small: its far mesh serves from 11 m
      g.computeBoundingBox();const {min,max}=g.boundingBox;
      if(/^gable-/.test(name??f)){assert.ok(max.y<3.4&&min.y>-.03&&(min.y<.12||/nike/.test(name??f)),(name??f)+' '+min.y+' '+max.y);continue}   // carved in the gable's own metres; Victory flies
      assert.ok(max.y>.2&&max.y<2.7&&min.y>(/^herm/.test(name??f)?-.10:/^reclining/.test(name??f)?-.40:-.06)&&min.y<.12,(name??f)+' '+min.y+' '+max.y);
    }
  }
  assert.ok(files.reduce((s,f)=>s+statSync(new URL(f,dir)).size,0)<170e6,'under 170 MB, loaded on approach');
});
test('the plainer levels cover the same surface as the near one',()=>{
  const area=({geometry:g})=>{const p=g.attributes.position.array,i=g.index.array;let s=0;for(let t=0;t<i.length;t+=3){const [a,b,c]=[i[t]*3,i[t+1]*3,i[t+2]*3],u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]);s+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2}return s};
  for(const f of files.filter(f=>f.endsWith('.bin')&&!/^parthenos-/.test(f)&&f!=='far.bin')){
    const name=f.slice(0,-4),[near,...rest]=readCast(bytes(f)),plain=far.filter(l=>l.name.slice(0,l.name.lastIndexOf('-'))===name);
    assert.ok(plain.length,name+' far');
    // Three deeply undercut grave reliefs lose hidden surface in the mesh for the distance (measured .70, .68, .69), and the
    // maidens a little behind their braids (.84, .85, .86). Everything else, and every middle mesh, keeps .85.
    const least={'stele-mistress':.65,'stele-couple':.65,'stele-sisters':.65,karyatid:.82,'karyatid-b':.82,'karyatid-c':.82}[name]??(/^gable-/.test(name)?.65:.85);   // the gods of the gable: many thin parts, the backs cut away
    for(const l of [...rest,...plain]){
      const q=area(l)/area(near);assert.ok(q>(l.name?least:.85)&&q<1.15,`${name} ${l.name??'middle'} ${q.toFixed(2)}`)}
  }
});
test('a place on a turned monument lands in the world',()=>{
  const s=standOn({position:{x:10,y:2,z:5},rotation:{y:Math.PI/2}},{figure:'elder',x:1,y:3,z:0});
  assert.ok(Math.abs(s.x-10)<1e-9&&s.y===5&&Math.abs(s.z-4)<1e-9);assert.ok(statueSites().includes(s));
});
test('statues and reliefs share one small set of sun maps, the nearest first',()=>{
  const pool=createSunDepth({sunDir:new Vector3(0,1,0)}),piece=away=>({statue:{mesh:{geometry:new BoxGeometry(),matrix:new Matrix4()}},values:sunValues(),away});
  const statues=[1,2,3,4,5,6,7].map(piece),slabs=[.5,2.5].map(piece);
  pool.choose(statues);assert.equal(pool.size,6);assert.ok(!pool.has(statues[6].statue));
  pool.choose(slabs,'reliefs');assert.equal(pool.size,6,'no second set');
  assert.ok(slabs.every(q=>pool.has(q.statue)));assert.deepEqual(statues.map(q=>pool.has(q.statue)),[true,true,true,true,false,false,false]);
  pool.choose([],'reliefs');assert.deepEqual(statues.map(q=>pool.has(q.statue)),[true,true,true,true,true,true,false],'given back');
});
