// OpenEmber temperature fields, 80 temporally adjacent bricks in one R8
// texture. See tools/openember/bake.mjs and tools/openember/LICENSE.
// Sample a *volume*, including on the far side of the bowl. The viewer
// doesn't select a camera in a prerecorded movie.
import {Data3DTexture,LinearFilter,RedFormat,RepeatWrapping} from 'three';
import {mulberry32} from '../core/rng.js';

export function hearthVolume(){
  const size=80*140*80;
  const texture=new Data3DTexture(new Uint8Array(size),80,140,80);
  texture.name='OpenEmber · hearth temperature';
  texture.format=RedFormat;
  texture.magFilter=texture.minFilter=LinearFilter;
  texture.needsUpdate=true;
  // A tiny periodic vector field wrinkles the temperature isosurfaces
  // at scales smaller than a simulation cell. Trilinear, no time slices.
  const rnd=mulberry32(406);
  const noise=new Uint8Array(32*32*32*4);
  for(let i=0;i<noise.length;i++)noise[i]=rnd()*256;
  const eddies=new Data3DTexture(noise,32,32,32);
  eddies.wrapS=eddies.wrapT=eddies.wrapR=RepeatWrapping;
  eddies.minFilter=eddies.magFilter=LinearFilter;
  eddies.needsUpdate=true;
  const ready={value:0};
  const controller=new AbortController();
  if(typeof document!=='undefined'){
    const url=new URL('../../data/openember-hearth.bin',import.meta.url);
    fetch(url,{signal:controller.signal}).then(response=>{
      if(!response.ok)throw Error('HTTP '+response.status);
      return response.arrayBuffer();
    }).then(buffer=>{
      if(controller.signal.aborted)return;
      if(buffer.byteLength!==size)throw Error('Incorrect temperature volume size');
      texture.image.data=new Uint8Array(buffer);
      texture.needsUpdate=true;
      ready.value=1;
    }).catch(e=>{
      if(!controller.signal.aborted)console.warn('Hearth volume unavailable, using analytic flame.',e);
    });
  }
  return {texture,eddies,ready,dispose(){controller.abort();texture.dispose();eddies.dispose();}};
}
