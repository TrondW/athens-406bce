// Reader for OpenEmber 0.23.0's uncompressed, single-root CPU export only.
// See crates/openember-io/src/vdb.rs, write_grid. MIT terms in LICENSE.
// Deliberately reject changes of layout rather than treating this as general VDB.
export function temperature(bytes){
  const name=bytes.indexOf('temperature'), map=bytes.indexOf('AffineMap',name);
  const root=map+9+16*8;
  if(name<0||map<0||bytes.readUInt32LE(8)!==224||Math.abs(bytes.readDoubleLE(map+9)-.0675)>1e-7||
      bytes.readUInt32LE(root+12)!==1||bytes[root+28]!==1)throw Error('Expected 32³ CPU temperature grid');
  const mask=root+28+8192+1+32768*4, leaves=[];
  for(let i=0;i<4096;i++)if(bytes[mask+(i>>3)]&(1<<(i&7)))leaves.push(i);
  let cursor=mask+1024+1+4096*4+leaves.length*64;
  const field=new Float32Array(32768);
  for(const leaf of leaves){
    cursor+=64;
    if(bytes[cursor++]!==6||(leaf&0xccc))throw Error('Invalid OpenEmber leaf');
    const start=(leaf>>8)*8+((leaf>>4)&15)*256+(leaf&15)*8192;
    for(let i=0;i<512;i++,cursor+=4){
      const v=bytes.readFloatLE(cursor);
      if(!Number.isFinite(v))throw Error('Non-finite temperature');
      field[start+(i>>6)+((i>>3)&7)*32+(i&7)*1024]=v;
    }
  }
  if(cursor!==bytes.length)throw Error('Unexpected temperature byte count');
  return field;
}
