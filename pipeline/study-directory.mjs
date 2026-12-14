import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

// Each render owns its output path. A repeated label (even in concurrent
// processes) must never replace a previous .blend, frame, or comparison.
export function studyDirectory(parent,label){
  if(typeof label!=='string'||!/^[a-z0-9-]{1,40}$/.test(label))throw Error('Invalid study name');
  mkdirSync(parent,{recursive:true});
  for(let n=1;;n++){
    const folder=join(parent,n===1?label:label+'-'+n);
    try{mkdirSync(folder);return folder}
    catch(error){if(error.code!=='EEXIST')throw error}
  }
}
