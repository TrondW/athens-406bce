// Where a file is that the code names by a folder and a name put together. Here at its own path. In the hosted copy every
// file has its fingerprint in its address, so that a browser may keep it for good, and tools/dist.mjs fills in the table.
const marks={};
let filled=false;for(const _ in marks){filled=true;break}
/** The address of a file, given as a path from the root or as a URL made from the module's own. */
export function at(address){
  if(!filled)return address;
  const path=new URL(address,'http://here').pathname.replace(/^\/v\/\w+(?=\/)/,'');
  return marks[path]?'/v/'+marks[path]+path:address;
}
