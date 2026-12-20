import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

// The browser exports baseline JPEGs. Inspect the SOF header itself,
// independent of the reported size or the size of an embedded thumbnail.
export function frameDigest(bytes,width=1440,height=810){
  if(bytes.length<12000||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)
    throw Error('Blank or truncated capture');
  let p=2;
  while(p+9<=bytes.length&&bytes[p]===255){
    while(bytes[p]===255)p++;
    if(p+8>bytes.length)break;
    const marker=bytes[p++];
    if(marker===0xda||marker===0xd9)break;
    const size=bytes.readUInt16BE(p);
    if(size<2||p+size>bytes.length)break;
    if([0xc0,0xc1,0xc2].includes(marker)&&size>=8){
      const h=bytes.readUInt16BE(p+3),w=bytes.readUInt16BE(p+5);
      if(w!==width||h!==height)throw Error('Unexpected capture dimensions '+w+' × '+h);
      return createHash('sha256').update(bytes).digest('hex');
    }
    p+=size;
  }
  throw Error('Missing JPEG frame header');
}

export function verifiedFrame(directory,frame){
  if(!/^[a-z0-9-]+$/.test(frame.id))throw Error('Invalid camera name');
  const file=join(directory,frame.id+'.jpg');
  const bytes=readFileSync(file);
  try{
    const digest=frameDigest(bytes);
    // Earlier surveys have no hashes. Their dimensions are still checked.
    if(frame.sha256!==undefined&&frame.sha256!==digest)throw Error('Capture changed since import');
  }catch(error){throw Error(file+' · '+error.message)}
  return bytes;
}
