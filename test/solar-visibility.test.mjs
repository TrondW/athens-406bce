import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { shaftVisibility, skyDepthRange } from '../src/core/solar-visibility.js';
import { createAthensPostProcessing } from '../src/core/webgpu_post.js';
import { SKY_UNIFORMS } from '../src/core/webgpu_sky.js';

test('a wall, a distant district and the mountains all block the solar shaft in both cameras', () => {
  for (const near of [.14, .5]) {
    const camera = new T.PerspectiveCamera(50, 16/9, near, 36000);
    camera.coordinateSystem = T.WebGPUCoordinateSystem;
    camera.updateProjectionMatrix();
    const range = skyDepthRange(camera, new T.Vector2());
    const [start, end] = range.toArray().map(Math.fround);
    assert.ok(start < end && end < 1);
    const gap = metres => {
      const d = new T.Vector3(0, 0, -metres).project(camera).z;
      return T.MathUtils.smoothstep(Math.fround(d), start, end);
    };
    for (const m of [1, 40, 95, 400, 1200, 6000, 12500, 22000]) assert.equal(gap(m), 0);
    assert.ok(gap(30000) > 0 && gap(30000) < 1);
    assert.equal(gap(camera.far), 1);
  }
});

test('offscreen shaft visibility falls off equally at all four edges in screen-height units', () => {
  for (const aspect of [16/9, 1, 9/16]) {
    assert.equal(shaftVisibility({x:.5, y:.5}, aspect), 1);
    for (const [x,y] of [[.5,-.1], [.5,1.1], [-.1/aspect,.5], [1+.1/aspect,.5]]) {
      assert.ok(Math.abs(shaftVisibility({x,y}, aspect) - .5) < 1e-6);
    }
    // Actual 09:00 west court and Agora stoa sun positions.
    assert.equal(shaftVisibility({x:.55, y:-.44}, aspect), 0);
    assert.equal(shaftVisibility({x:1.15, y:-.67}, aspect), 0);
  }
});

test('the daylight composite generates WGSL and updates the sky mask after a camera cut', () => {
  const renderer = new T.WebGPURenderer({canvas:{width:1440, height:810, style:{}, addEventListener(){}}});
  renderer.backend.device = {limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature = renderer.hasCompatibility = () => false;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 16/9, .14, 36000);
  const image = globalThis.Image;
  const savedSun = SKY_UNIFORMS.sunDir.value.clone();
  let post;
  try {
    globalThis.Image = class {};
    post = createAthensPostProcessing(renderer, scene, camera);
    assert.ok(post.enabled && !post.failed);
    const material = new T.NodeMaterial();
    // Compile the actual pre-SMAA composite, including its uniform branch.
    material.fragmentNode = post.smaaPass.textureNode.node;
    const builder = renderer.backend.createNodeBuilder(new T.QuadMesh(material), renderer);
    builder.scene = scene;
    builder.camera = camera;
    builder.build();
    assert.match(builder.fragmentShader, /@fragment/);
    assert.doesNotMatch(builder.fragmentShader, /\b(?:undefined|Infinity|NaN)\b/);
    post.pipeline.render = () => {};
    SKY_UNIFORMS.sunDir.value.set(0,0,-1);
    post.render();
    assert.equal(post.uniforms.sunInFront.value, 1);
    const street = post.uniforms.skyDepth.value.clone();
    camera.near = .5;
    camera.updateProjectionMatrix();
    SKY_UNIFORMS.sunDir.value.set(0,1,-1).normalize();
    post.render();
    assert.equal(post.uniforms.sunInFront.value, 0);
    assert.ok(street.x > post.uniforms.skyDepth.value.x && street.y > post.uniforms.skyDepth.value.y);
    SKY_UNIFORMS.sunDir.value.set(0,0,1);
    post.render();
    assert.equal(post.uniforms.sunInFront.value, 0);
    assert.equal(post.failed, false);
  } finally {
    if (image === undefined) delete globalThis.Image;
    else globalThis.Image = image;
    SKY_UNIFORMS.sunDir.value.copy(savedSun);
    post?.dispose();
  }
});
