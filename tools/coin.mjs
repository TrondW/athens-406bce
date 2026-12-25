#!/usr/bin/env node
// Strikes the owl of the title screen, of the page's icon and of the manifest, from the same dies as the
// coins at the money changer's table (src/life/market/metal.js).
//   node tools/coin.mjs            owl-64.png, owl-180.png and owl-512.png in src/ui/type/
//   python3.11 -c "from PIL import Image;Image.open('src/ui/type/owl-512.png').save('src/ui/type/owl.webp',quality=86,method=6)"
import {deflateSync,crc32} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {flan,shine} from '../src/life/market/metal.js';

const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(b.length+8);o.writeUInt32BE(d.length);b.copy(o,4);o.writeUInt32BE(crc32(b),b.length+4);return o};
/** A picture of n x n points as PNG, each point the mean of four. */
export function strike(n){
  const N=2*n,p=shine(flan('owl',N,{turn:-4,wear:.12,off:[1,0],seed:'title'}),new Uint8ClampedArray(N*N*4)),P=Buffer.alloc((n*4+1)*n),h=Buffer.alloc(13);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let a=0;const s=[0,0,0],o=j*(n*4+1)+1+i*4;
    for(const k of [0,1,N,N+1]){const q=(j*2*N+i*2+k)*4;a+=p[q+3];for(let u=0;u<3;u++)s[u]+=p[q+u]*p[q+3]}
    if(a)for(let u=0;u<3;u++)P[o+u]=Math.round(s[u]/a);P[o+3]=Math.round(a/4);
  }
  h.writeUInt32BE(n);h.writeUInt32BE(n,4);h[8]=8;h[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(P,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
if(import.meta.url==='file://'+process.argv[1])for(const n of [64,180,512]){const to=new URL('../src/ui/type/owl-'+n+'.png',import.meta.url);writeFileSync(to,strike(n));console.log(to.pathname)}
