import {olivePixels} from './olive-stand-pixels.js';

self.onmessage=({data})=>{
  const maps=olivePixels(data);
  self.postMessage(maps,maps.flatMap(map=>Object.values(map).map(view=>view.buffer)));
};
