import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ShaderLib} from 'three';
import {DoubleSide, Mesh, MeshBasicMaterial, MeshBasicNodeMaterial, Raycaster, Vector3} from 'three/webgpu';
import {PNG} from 'pngjs';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {gutter, houseCharts, neutralWall, sheetSize} from '../src/city/house-light.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const houses = buildHouseArchetypes();
const charts = houseCharts(houses);
const sheet = PNG.sync.read(readFileSync(new URL('../src/data/house-light.png', import.meta.url)));
const texel = (x,y) => sheet.data[4 * (Math.round(x) + Math.round(y) * sheetSize)];

test('wall visibility charts cover all house archetypes, with isolated gutters and neutral LODs', () => {
  assert.equal(sheet.width,sheetSize);
  assert.equal(sheet.height,sheetSize);
  assert.equal(new Set(charts.map(c => c.id)).size,18);
  const area = new Uint8Array(sheetSize * sheetSize);
  for (const {id,i,x,y,nx,ny} of charts) {
    assert.ok(x >= gutter && y >= gutter && x+nx+gutter <= sheetSize && y+ny+gutter <= sheetSize);
    for (let r=y-gutter; r<y+ny+gutter; r++) {
      const row = area.subarray(r*sheetSize+x-gutter, r*sheetSize+x+nx+gutter);
      assert.equal(row.includes(1),false);
      row.fill(1);
    }
    const uv = houses[id].wall.attributes.uv1;
    assert.equal(uv.getX(i)*sheetSize, x+.5);
    assert.equal(uv.getY(i)*sheetSize, y+.5);
    assert.equal(uv.getX(i+4)*sheetSize, x+nx-.5);
    assert.equal(uv.getY(i+4)*sheetSize, y+ny-.5);
    assert.equal(texel(x-2,y-2),texel(x,y));
    assert.equal(texel(x+nx+1,y+ny+1),texel(x+nx-1,y+ny-1));
  }
  const stub = neutralWall(houses[0].wall.clone()).attributes.uv1;
  assert.equal(texel(stub.getX(0)*sheetSize,stub.getY(0)*sheetSize),255);
});

test('the villa bake locates the door and window on the same wall as the game geometry', () => {
  const c = charts.find(c => c.id===9 && c.a[2]>8 && c.u[0]>15);
  const sample = (x,y) => texel(c.x+(x-c.a[0])/c.u[0]*(c.nx-1), c.y+(y-c.a[1])/c.v[1]*(c.ny-1));
  assert.ok(sample(0,2)<70);
  assert.ok(sample(15.6*.22,3.41)<70);
  assert.ok(sample(-15.6*.262,3.76)<70);
  assert.ok(sample(-6,3.6)>190);
  assert.ok(sample(-6,5.2)<sample(-6,3.6));
});

test('every shuttered window is supported, unobstructed and uses one lamp ID across both triangles', () => {
  const mat = new MeshBasicMaterial({side:DoubleSide});
  let windows = 0;
  for (const [id, house] of houses.entries()) {
    const {position,normal,uv} = house.recess.attributes;
    const obstacles = ['wall','socle','wood'].map(name => new Mesh(house[name],mat));
    const point = k => new Vector3().fromBufferAttribute(position,k);
    for (let i=0; i<uv.count; i+=6) {
      const type = Math.floor(uv.getX(i)/2);
      for (let j=i; j<i+6; j++) assert.equal(Math.floor(uv.getX(j)/2),type);
      if (!type) continue;
      windows++;
      const a=point(i), u=point(i+1).sub(a), v=point(i+5).sub(a);
      const normalOut = new Vector3().fromBufferAttribute(normal,i);
      const label = 'House '+id+' opening at '+a.toArray();
      // The view-dependent reveal projects onto the wall tangent and
      // world up. Reversing either axis would expose the opposite jamb.
      const right=new Vector3(normalOut.z,0,-normalOut.x);
      assert.ok(u.clone().normalize().dot(right)>.99999,label);
      assert.ok(v.clone().normalize().y>.99999,label);
      assert.equal(uv.getX(i+1)-uv.getX(i),1,label);
      assert.equal(uv.getY(i+5)-uv.getY(i),1,label);
      for (const x of [.25,.5,.75]) for (const y of [.14,.5,.86]) {
        const point = a.clone().addScaledVector(u,x).addScaledVector(v,y);
        const front = new Raycaster(point,normalOut,.001,.182);
        assert.equal(front.intersectObjects(obstacles,false).length,0,label);
        const behind = new Raycaster(point,normalOut.clone().negate(),.001,.105);
        assert.ok(behind.intersectObject(obstacles[0],false).length,label);
      }
    }
  }
  assert.ok(windows>130);
});

test('the window reveal follows the rebased camera and the lamp cycle in GL',()=>{
  const origin={value:new Vector3(1024,0,-1024)},night={value:.5};
  const adapter=createGLFinishes({pbr:null,origin,night});
  const mat=new MeshBasicNodeMaterial();
  mat.name='athens-warm-recess-tsl';
  const shell=adapter.convert(mat,new Mesh(houses[1].recess,mat));
  const shader={...ShaderLib.basic,uniforms:{}};
  shell.onBeforeCompile(shader);
  assert.equal(shell.userData.glFinish,'recess');
  assert.equal(shader.uniforms.afStyle.value,1);
  assert.equal(shader.uniforms.afOrigin,origin);
  assert.equal(shader.uniforms.afNight,night);
  assert.match(shader.fragmentShader,/vAfWorld\s*\+\s*afOrigin\s*-\s*cameraPosition/);
  const frag=shader.fragmentShader;
  assert.ok(frag.indexOf('chartX=dFdx(uvw)')<frag.indexOf('if(n>0. && pixel<.2)'));
  assert.match(frag,/float afPores\(vec2 q\)/);
  assert.match(frag,/depth=clamp\(min\(side.x,side.y\),0\.,\.196\)/);
  assert.match(frag,/vec2 cloth=mouth\+slope\*\(\.28\+\.095\*phase\)/);
  assert.match(frag,/lamplight\*=1\.-\.67\*linen\*nearDetail/);
  adapter.dispose();
});

test('oblique window rays recover real width and height across both scaled wall axes',()=>{
  for(const [width,height] of [[1.24,1.12],[.73,1.43],[1.53,.86]]){
    for(const yaw of [-2.7,-.89,0,1.31,Math.PI]){
      const horizontal=new Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      const point=(u,v)=>horizontal.clone().multiplyScalar(width*u).setY(height*v);
      const u=.004,v=.002,r=-.006,s=.009;
      const dx=point(u,v),dy=point(r,s),area=Math.abs(u*s-r*v);
      const spanX=dx.clone().multiplyScalar(s).addScaledVector(dy,-v).length();
      const spanY=dy.clone().multiplyScalar(u).addScaledVector(dx,-r).length();
      for(const [metres,span] of [[width,spanX],[height,spanY]]){
        const slope=1.75*area/span;
        assert.ok(Math.abs(.196*slope*metres-.196*1.75)<1e-10);
        assert.ok(.28*slope>.196*slope);
        assert.ok(.5/(slope*8)<.196,'an oblique surface ray hits the jamb before the cloth');
      }
    }
  }
});
