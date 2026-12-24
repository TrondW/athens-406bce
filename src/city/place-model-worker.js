// Shapes the costly small models of the streets away from the page.
import {placeShape} from './place-shapes.js';

self.onmessage=({data:kind})=>{
  try{
    const g=placeShape(kind),attributes={},sent=new Set();
    const pack=t=>{sent.add(t.array.buffer);return{array:t.array,size:t.itemSize,normalized:t.normalized}};
    for(const name in g.attributes)attributes[name]=pack(g.attributes[name]);
    self.postMessage({kind,attributes,index:g.index&&pack(g.index)},[...sent]);
  }catch(error){self.postMessage({kind,error:error.message})}
};
self.postMessage('ready');
