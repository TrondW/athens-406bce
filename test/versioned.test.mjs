import test from 'node:test';
import assert from 'node:assert/strict';
import {settled,versioned} from '../tools/versioned.mjs';
import {sumOf} from '../src/core/baked.js';
import {at} from '../src/core/address.js';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';


const table="const marks={};\nexport const at=p=>p;";
const city=(more={})=>new Map(Object.entries({
  'index.html':`<script type="importmap">{"imports":{"three":"/src/vendor/three.js","three/addons/":"/node_modules/three/jsm/"}}</script><img src="/media/title.jpg"><script src="/src/main.js"></script>`,
  'src/main.js':"import './near.js';import * as T from 'three';\nfetch('/data/roads.json');new Worker('/src/work.js');// see /media/title.jpg\nnew URL('./data/light.png',import.meta.url)",
  'src/near.js':"import {at} from './core/address.js';\nexport const bark=k=>at('/assets/bark/'+k+'.jpg');",
  'src/core/address.js':table,'src/work.js':'1','src/vendor/three.js':'2','node_modules/three/jsm/x.js':'3','src/data/light.png':'png',
  'data/roads.json':'{"bin":"/data/roads.bin"}','data/roads.bin':'0101','media/title.jpg':'jpg','assets/bark/olive.jpg':'o','assets/bark/plane.jpg':'p','assets/LICENSE':'MIT',...more}).map(([f,t])=>[f,Buffer.from(t)]));
const text=(r,address)=>r.out.get(address.slice(1)).toString();

test('every file has its fingerprint in its address, and all addresses in the code lead there',()=>{
  const r=versioned(city()),main=text(r,r.address('src/main.js')),page=r.out.get('index.html').toString();
  for(const f of ['data/roads.json','src/work.js'])assert.ok(main.includes(`'${r.address(f)}'`),f);
  assert.ok(main.includes("import './near.js'"),'modules go on naming each other by relative path');
  assert.ok(main.includes(`new URL('${r.address('src/data/light.png')}'`));
  assert.ok(main.includes('// see /media/title.jpg'),'prose is left alone');
  assert.ok(text(r,r.address('data/roads.json')).includes(r.address('data/roads.bin')),'tables too');
  for(const f of ['src/vendor/three.js','media/title.jpg','src/main.js'])assert.ok(page.includes(`"${r.address(f)}"`),f);
  assert.ok(page.includes(`"/v/${r.code}/node_modules/three/jsm/"`));
  assert.deepEqual(r.plain,['assets/LICENSE']);assert.ok(r.out.has('assets/LICENSE'),'a licence keeps its address');
  assert.equal([...r.out.keys()].filter(f=>!f.startsWith('v/')).sort().join(),'assets/LICENSE,index.html');
});
test('the lookup finds what the code puts together',async()=>{
  const r=versioned(city({'src/core/address.js':(await import('node:fs')).readFileSync(new URL('../src/core/address.js',import.meta.url),'utf8')}));
  const {at:there}=await import('data:text/javascript,'+encodeURIComponent(text(r,r.address('src/core/address.js'))));
  assert.equal(there('/assets/bark/olive.jpg'),r.address('assets/bark/olive.jpg'));
  assert.equal(there('https://a.b/v/'+r.code+'/src/../assets/bark/plane.jpg?x=1'),r.address('assets/bark/plane.jpg'));
  assert.equal(there('/assets/bark/none.jpg'),'/assets/bark/none.jpg');
  assert.equal(at('/assets/bark/olive.jpg'),'/assets/bark/olive.jpg','here every file is at its own path');
});
test('only what changed gets a new address',()=>{
  const a=versioned(city()),b=versioned(city({'assets/bark/olive.jpg':'new'})),c=versioned(city({'data/roads.bin':'11'})),d=versioned(city({'src/work.js':'9'}));
  assert.notEqual(a.address('assets/bark/olive.jpg'),b.address('assets/bark/olive.jpg'));assert.equal(a.address('assets/bark/plane.jpg'),b.address('assets/bark/plane.jpg'));
  assert.notEqual(a.code,b.code,'the code carries the table');
  assert.notEqual(a.address('data/roads.json'),c.address('data/roads.json'),'a table changes with what it names');assert.notEqual(a.code,c.code);
  assert.notEqual(a.code,d.code);assert.equal(a.address('data/roads.json'),d.address('data/roads.json'));
  assert.deepEqual([...versioned(city()).out.keys()],[...a.out.keys()]);
});
test('an address the tool cannot follow stops the build',()=>{
  assert.throws(()=>versioned(city({'src/work.js':"fetch('/assets/bark/'+k)"})),/work\.js puts an address together/);
  assert.throws(()=>versioned(city({'src/work.js':"new URL('../assets/bark/'+k,import.meta.url)"})),/work\.js puts an address together/);
  assert.throws(()=>versioned(city({'data/roads.json':'["/src/work.js"]'})),/cannot name code/);
  assert.throws(()=>versioned(city({'data/roads.json':'["/data/b.json"]','data/b.json':'["/data/roads.json"]'})),/circle/);
});
test('prepared results are checked once and then taken as they are',()=>{
  const bake=sum=>city({'src/data/baked/city.json':JSON.stringify({sum,inputs:['/src/work.js'],binSum:'x'})}),good=settled(bake(sumOf(['1'])));
  const file=JSON.parse(good.get('src/data/baked/city.json'));assert.deepEqual(file,{sum:sumOf([]),inputs:[],binSum:'x'});
  assert.throws(()=>settled(bake('old')),/out of date/);
});

// The build itself takes minutes and is only made before a release. This is the step of it that new code can break.
test('the tool can follow every address in the game',()=>{
  const root=fileURLToPath(new URL('..',import.meta.url)),walk=p=>statSync(join(root,p)).isDirectory()?readdirSync(join(root,p)).flatMap(n=>walk(p+'/'+n)):[p];
  const all=['src','assets','generated','external_assets/people-web','external_assets/pbr-web','media/sound','data/survey'].filter(p=>existsSync(join(root,p))).flatMap(walk).filter(f=>!/\.DS_Store$|^src\/(bake|test)\/|^src\/data\/early-files\.json$/.test(f));
  const files=new Map(all.map(f=>[f,/^src\/.*\.(js|css|html)$/.test(f)?readFileSync(join(root,f)):Buffer.from(f)]));files.set('index.html',readFileSync(join(root,'index.html')));
  assert.ok(files.size>1500,`${files.size} files`);assert.doesNotThrow(()=>versioned(files));
});
