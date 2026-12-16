// A stopped renderer may have opened a file without completing its last row.
import {statSync,readFileSync} from 'node:fs';
import {PNG} from 'pngjs';

export function completeFrame(path){
  if(!statSync(path,{throwIfNoEntry:false})?.isFile())return false;
  try{
    const bytes=readFileSync(path);
    if(bytes.length<32||bytes.toString('ascii',bytes.length-8,bytes.length-4)!=='IEND')return false;
    const {width,height,data}=PNG.sync.read(bytes,{checkCRC:true});
    if(!width||!height||data.length!==width*height*4)return false;
    // Cycles also writes a valid PNG when the lens is buried in a solid.
    // Ignore alpha and the one code value of dither on a black frame.
    // Keep dark interiors as long as some of the scene is actually visible.
    let lit=0;
    const required=Math.max(1,Math.ceil(width*height*.001));
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]&&Math.max(data[i],data[i+1],data[i+2])>4&&++lit>=required)return true;
    }
    return false;
  }catch{return false}
}
