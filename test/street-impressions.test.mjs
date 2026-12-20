import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streetImpressions} from '../src/materials/street-impressions.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {vendorDisplay} from '../src/living/vendor-display.js';
import {dressRehearsal} from '../src/living/rehearsal.js';

test('footfalls and rims are sparse reproducible independent channels with periodic mipmaps',()=>{
  const a=streetImpressions(),b=streetImpressions();
  const {width,height,data}=a.image;
  assert.equal(a.format,T.RGFormat);
  assert.equal(data.length,width*height*2);
  assert.equal(a.wrapS,T.RepeatWrapping);assert.equal(a.wrapT,a.wrapS);
  assert.equal(a.generateMipmaps,true);
  assert.deepEqual(data,b.image.data);
  let pressed=0,loose=0;
  for(let i=0;i<data.length;i+=2){
    if(data[i]>24)pressed++;
    if(data[i+1]>24)loose++;
  }
  assert.ok(pressed>width*height*.02&&pressed<width*height*.09);
  assert.ok(loose>pressed&&loose<width*height*.12);
  a.dispose();b.dispose();
});

test('surfaces reuse a single footfall field and dispose only maps they own',()=>{
  for(const shared of [false,true]){
    const textures={earth:new T.Texture()};
    if(shared)textures.footfall=streetImpressions();
    const kit=createGLFinishes({textures});
    function bind(name,label=''){
      const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name}));
      mesh.name=label;
      const s={...T.ShaderLib.standard,uniforms:{}};
      kit.convert(mesh.material,mesh).onBeforeCompile(s);
      return s;
    }
    const s=bind('athens-road-packed-earth'),a=s.uniforms.afFootfall.value;
    const orchestra=bind('beaten-earth','theatre:orchestra');
    assert.equal(a,orchestra.uniforms.afFootfall.value);
    assert.match(orchestra.fragmentShader,/#define AF_ORCHESTRA/);
    assert.match(s.vertexShader,/vAfLocal.xy=roadStation/);
    assert.equal(a,bind('athens-beaten-earth-gravel-plaza').uniforms.afFootfall.value);
    if(shared)assert.equal(a,textures.footfall);
    let disposed=0;
    a.addEventListener('dispose',()=>disposed++);
    kit.dispose();
    assert.equal(disposed,shared?0:1);
    if(shared)a.dispose();
  }
});

test('trade-specific bundles meet the lintel and keep the walkway and goods clear',()=>{
  for(const trade of ['produce','potter','baker']){
    const g=vendorDisplay(trade);
    const p=g.attributes.position;
    let ties=0;
    assert.ok(g.index.count/3<3000);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      assert.ok(Math.abs(x)<1.64&&y>.26&&y<2.67&&z>.54&&z<1.31);
      assert.ok(y<.93||y>1.8);
      if(Math.abs(z-1.10)<.04&&y>2.62)ties++;
    }
    assert.ok(ties>8);
    g.dispose();
  }
});

test('rehearsal equipment is solid, grounded and clear of the central approach',()=>{
  const objects=[];
  const stage={solid(g){for(const v of Object.values(g.attributes))assert.ok(v.array.every(Number.isFinite))},
    blade(...p){for(const q of p.slice(0,4))assert.ok(q.toArray().every(Number.isFinite))},pot(){},spray(){}};
  dressRehearsal(stage,{addCylinder(item){objects.push(item)}});
  assert.equal(objects.length,10);
  for(const {cx,cz,minY,maxY,radius} of objects){
    const lateral=(cx-92.11)*Math.cos(Math.PI/15)-(cz-100.79)*Math.sin(Math.PI/15);
    assert.ok(Math.abs(lateral)-radius>4&&minY<maxY&&radius>0);
  }
});
