// The mint, on a thread of its own: a coin takes a tenth of a second.
import {flan} from './metal.js';
addEventListener('message',({data:{id,name,n,c}})=>{const f=flan(name,n,c);postMessage({id,f},[f.A,f.T,f.N,f.O].map(a=>a.buffer))});
