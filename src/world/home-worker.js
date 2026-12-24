// Makes the shapes of the hero's house away from the page, so that no frame has
// to wait for them. The page's side is home-plot.js.
import {raise} from './home-build.js';
import {packHome} from './home-pack.js';

self.onmessage=({data:{id,plan,low}})=>{
  try{const {parts,send}=packHome(raise,plan,low);self.postMessage({id,...parts},send)}
  catch(error){self.postMessage({id,error:error.message})}
};
self.postMessage('ready');
