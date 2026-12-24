import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshStandardNodeMaterial,DataTexture} from 'three/webgpu';
import {texture,uv,float,mix,vec3} from 'three/tsl';
import {slimNodes,texturesOf} from '../src/core/slim-nodes.js';

test('a finished material keeps the textures of its graph in order, and can still be added to',()=>{
  const a=new DataTexture(new Uint8Array(4),1,1),b=new DataTexture(new Uint8Array(4),1,1);a.name='first';b.name='second';
  const m=new MeshStandardNodeMaterial();m.colorNode=mix(texture(a,uv()).rgb,vec3(.3),texture(b,uv(1)).r);m.roughnessNode=float(.4).add(.1);
  const before=texturesOf(m.colorNode).map(n=>n.value.name),shared=m.clone();
  slimNodes(m);
  assert.equal(before.length,2);
  assert.deepEqual(texturesOf(m.colorNode).map(n=>n.value.name),before);
  assert(m.roughnessNode,'still says that it has a roughness of its own');
  const more=m.colorNode.mul(vec3(.5));assert.deepEqual(texturesOf(more).map(n=>n.value.name),before);
  assert.deepEqual(texturesOf(shared.colorNode).map(n=>n.value.name),before,'a copy made before is untouched');
  const c=m.clone();slimNodes(c);assert.deepEqual(texturesOf(c.colorNode).map(n=>n.value.name),before);
});
test('the graph behind a texture is let go too',()=>{
  let at=uv();for(let i=0;i<60;i++)at=at.add(float(i).mul(.1));
  const m=new MeshStandardNodeMaterial(),t=new DataTexture(new Uint8Array(4),1,1);m.colorNode=texture(t,at);
  const size=root=>{const s=new Set([root]);for(const n of s)for(const c of n.getChildren?.()??[])s.add(c);return s.size};
  assert(size(m.colorNode)>60);slimNodes(m);assert.equal(size(m.colorNode),2);assert.equal(texturesOf(m.colorNode)[0].value,t);
});
