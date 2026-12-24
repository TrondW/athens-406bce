// Sorts the leaves of one plant after another, away from the page.
import {centres} from './leaf-centres.js';
if(typeof self!=='undefined'&&typeof document==='undefined'&&self.postMessage){
  self.onmessage=({data})=>{
    const work=centres(data.position,data.index);let s;do s=work.next();while(!s.done);
    self.postMessage({id:data.id,...s.value},[s.value.at.buffer]);
  };
  self.postMessage('ready');
}
