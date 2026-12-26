// The city is read from some two hundred and fifty files. On a shaky line one of them may fail to come, and
// the whole start used to end with it. Here every file of our own is asked for again, up to three times, before
// anybody hears of a failure: what goes through fetch() with all its bytes, and the pictures of three.js.
// Imported before everything else by athens_main.js. A worker has its own fetch() and helps only to be early.
import {ImageLoader} from 'three';
import {PAUSES,later} from './again.js';

export {PAUSES};
/** Worth asking again: the line broke, or the server was busy. What is not there (404) will not be there later. */
const passing=status=>status===408||status===425||status===429||status>=500;

/** A fetch() that hands out a file only when all of it has come. Foreign addresses, and what is no plain reading, go through as they are. */
export function steady(ask,{origin,pauses=PAUSES,wait=later,note=()=>{}}={}){
  return async function(input,init){
    const url=typeof input==='string'?input:input?.url??String(input),how=(init?.method??input?.method??'GET').toUpperCase();
    if(how!=='GET'||!new URL(url,origin).href.startsWith(origin+'/'))return ask(input,init);
    for(let n=0;;n++){
      let failure,answer;
      try{
        // The second time past the browser's store: a store that cannot be written breaks a file off as well.
        answer=await ask(input,n?{...init,cache:'no-store'}:init);
        if(!passing(answer.status)){
          if(!answer.ok||!answer.body)return answer;
          // A line may also break in the middle of a file.
          const whole=await answer.arrayBuffer();return new Response(whole,{status:answer.status,statusText:answer.statusText,headers:answer.headers});
        }
      }catch(e){if(e?.name==='AbortError'||init?.signal?.aborted)throw e;failure=e;answer=null}
      if(n>=pauses.length){if(answer)return answer;throw failure}
      note(url,n+1);await wait(pauses[n]);
    }
  };
}
/** The same for a loader of three.js that reports a failure to `bad`. */
export function steadyLoad(load,{pauses=PAUSES,wait=later,note=()=>{}}={}){
  return function(url,good,progress,bad){
    let n=0;const go=()=>load.call(this,url,good,progress,e=>{if(n>=pauses.length||/^(data|blob):/.test(url)){bad?.(e);return}note(url,n+1);wait(pauses[n++]).then(go)});
    return go();
  };
}
/** Gives an <img> its address, up to four times. Settles like its load and error events, but only for good. */
export function steadyImage(image,url,{pauses=PAUSES,wait=later,note=()=>{}}={}){
  return new Promise((yes,no)=>{
    let n=0;
    image.onload=()=>{image.onload=image.onerror=null;yes(image)};
    image.onerror=e=>{if(n>=pauses.length){image.onload=image.onerror=null;no(e instanceof Error?e:new Error('No picture came from '+url));return}note(url,n+1);wait(pauses[n++]).then(()=>{image.removeAttribute?.('src');image.src=url})};
    image.src=url;
  });
}
if(typeof window!=='undefined'&&typeof location!=='undefined'&&window.fetch){
  const again=window.__AGAIN={},note=url=>{again[url]=(again[url]??0)+1};
  window.fetch=steady(window.fetch.bind(window),{origin:location.origin,note});
  ImageLoader.prototype.load=steadyLoad(ImageLoader.prototype.load,{note});
}
