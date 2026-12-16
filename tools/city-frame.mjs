// A stopped renderer may have opened a file without completing its last row.
import {statSync,readFileSync} from 'node:fs';
import {PNG} from 'pngjs';

export function completeFrame(path){
  if(!statSync(path,{throwIfNoEntry:false})?.isFile())return false;
  try{
    const bytes=readFileSync(path);
    if(bytes.length<32||bytes.toString('ascii',bytes.length-8,bytes.length-4)!=='IEND')return false;
    const {width,height,data}=PNG.sync.read(bytes,{checkCRC:true});
    return width>0&&height>0&&data.length===width*height*4;
  }catch{return false}
}
