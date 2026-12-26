// A part of the program that did not come is asked for again, like any other file (steady-files.js). The browser
// keeps the hundreds of files that did come and fetches only the lost one.
export const PAUSES=[350,1200,3000];
export const later=ms=>new Promise(done=>setTimeout(done,ms));
/** What browsers say when a file of a program is missing. An error inside a file is said differently, and stays. */
export const lostFile=e=>e instanceof TypeError&&/import|fetch|module script|dynamically/i.test(e.message);
/** `bring(()=>import('./x.js'))` */
export async function bring(load,{pauses=PAUSES,wait=later}={}){
  for(let n=0;;n++)try{return await load()}catch(e){if(n>=pauses.length||!lostFile(e))throw e;await wait(pauses[n])}
}
