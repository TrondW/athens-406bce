import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FIRES,KINDS,eachFire,fire,fireMaterial,fires,isFire} from '../src/materials/fire-kit.js';
import {finishOf} from '../src/materials/finish.js';
import {modelledFires} from '../src/core/night-lights.js';
import {oilLamp} from '../src/streaming/attic-ware.js';
import {hangingLamp} from '../src/streaming/door-fittings.js';
import {makeTempleFlameVanes,makeTempleSmokeVanes,getTempleFlameMaterial} from '../src/arch/temple-fire.js';

const read=mesh=>{mesh.updateMatrixWorld(true);const out=[];eachFire(mesh,(kind,p,h,bowl,smoke)=>out.push({kind,x:p.x,y:p.y,z:p.z,h,bowl,smoke}));return out};
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+' is not '+b);

test('a fire keeps its kind, place and size through merging, turning, scaling and copying',()=>{
  const g=mergeGeometries([fire('brazier',{x:1,y:2,z:3,bowl:.2}),fire('wick',{x:-1})]);
  const mesh=new InstancedMesh(g,fireMaterial(),2);
  mesh.setMatrixAt(0,new Matrix4());mesh.setMatrixAt(1,new Matrix4().makeRotationY(Math.PI).scale(new Vector3(2,2,2)));
  const [a,w,b]=read(mesh);
  assert.deepEqual([a.kind,w.kind,b.kind],['brazier','wick','brazier']);
  near(a.y,2);near(a.bowl,.2);near(a.h,.2*FIRES.brazier.tall);near(b.x,-2);near(b.bowl,.4);near(w.h,.027);
  near(a.smoke,FIRES.brazier.smoke);
  for(const kind of KINDS)assert.equal(read(fires([[kind,{}]]))[0].kind,kind);
  assert.throws(()=>fire('bonfire'));
});

test('the light at night follows the kit, and fires apart from the street are left out',()=>{
  const root=new Group(),room=new Group();
  root.add(fires([['altar',{y:1,bowl:.4}],['wick',{x:5,y:1}],['incense',{x:9}]]),room);
  room.userData.role={fires:'apart'};
  const found=modelledFires(root);
  assert.equal(found.length,2);assert.ok(found[0].power>found[1].power);
});

test('lamps and temple bowls ask the kit',()=>{
  for(const g of [oilLamp().flame,...hangingLamp(2.58,4.6).flames,...makeTempleFlameVanes(.11,.22,1,2,3)]){
    assert.equal(g.attributes.position.count,3);assert.ok(KINDS[g.attributes.uv.getX(0)]);
  }
  assert.ok(isFire(new Mesh(makeTempleSmokeVanes()[0],getTempleFlameMaterial())));
  near(read(new Mesh(oilLamp().flame,fireMaterial()))[0].h,.029);
});

// Every flame in the city comes through one door. A maker that declares a
// flame, a wick or smoke of its own fails here.
const door=new Set(['materials/fire-kit.js']);
const known={
  // Two columns over the whole town, seen from the hills.
  'city/athens_living_props.js':/variant:'chimneySmoke'/,
  // Soot on the wall above a hearth, a stain and no smoke.
  'city/grand-house.js':/grand-soot/,
  // Lamps beside street doors as points of light, one draw for the town.
  'core/night-lights.js':/Attic lamp flames/,
};
const old=/^(modules|props)\/|^materials\/(gl-|finish)|^core\/name-fallback/;
test('no maker draws a flame of its own',()=>{
  const src=new URL('../src/',import.meta.url),preload=readFileSync(new URL('preload.js',src),'utf8');
  for(const file of readdirSync(src,{recursive:true})){
    if(!file.endsWith('.js')||door.has(file)||old.test(file)&&!preload.includes('/src/'+file)||/^materials\/gl-|^materials\/finish|^core\/name-fallback/.test(file))continue;
    const text=readFileSync(new URL(file,src),'utf8');
    for(const [line] of text.matchAll(/^.*(?:kind:\s*'(?:flame|wick|smoke|plume)'|(?:name:\s*|name\s*=\s*)['"`][^'"`]*(?:flame|wick|smoke|incense)[^'"`]*['"`].*Material|Material\(\{[^}]*name:\s*['"`][^'"`]*(?:flame|wick|smoke|incense)).*$/gim)){
      if(known[file]?.test(line))continue;
      assert.fail(file+' makes its own fire: '+line.trim().slice(0,150)+'\nAsk src/materials/fire-kit.js for it.');
    }
  }
});

test('smoke keeps the form of its puffs, however long the city has been open',()=>{
  // Time added to a height that is then scaled by the height itself presses the
  // pattern flatter every second, until only level streaks are left (B257).
  const code=readFileSync(new URL('../src/materials/gl-fires.js',import.meta.url),'utf8'),[,frag]=code.match(/const smokeFragment=([\s\S]*?)`;/);
  const [,row]=frag.match(/vec2 at=vec2\([^,]+,(.+)\);/),K=9;
  const at=(h,time)=>new Function('h','time','vPuff','grow','log','max','return '+row.replace(/(?<![\d.])\.(\d)/g,'0.$1'))(h,time,{w:K*h},1+.9*h,Math.log,Math.max);
  for(const h of [.1,.5,.9]){
    const pitch=t=>(at(h+.001,t)-at(h-.001,t))/.002;
    assert.ok(Math.abs(pitch(900)-pitch(0))<1e-4,'pattern after a quarter of an hour: '+pitch(900)+' for '+pitch(0));
    assert.ok(Math.abs(pitch(0)-K/(1+.9*h))<.01);
  }
});
