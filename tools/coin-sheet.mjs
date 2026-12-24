// Strikes the small coins of the market and lays them on one sheet: src/life/market/coins.webp.
//   node tools/coin-sheet.mjs        (needs cwebp; run it after a change in src/life/market/metal.js)
import {deflateSync,crc32} from 'node:zlib';import {writeFileSync,rmSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
import {flan,shine} from '../src/life/market/metal.js';import {sheet} from '../src/life/market/coin-view.js';
const {W,H,at}=sheet,P=new Uint8ClampedArray(W*H*4);
for(const {die,n,c,x,y} of at.values()){ // struck twice as large and drawn together: fine edges
  const m=n*2,px=shine(flan(die,m,c),new Uint8ClampedArray(m*m*4));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let a=0;const s=[0,0,0];for(const k of [0,1,m,m+1]){const p=((j*2)*m+i*2+k)*4,b=px[p+3];a+=b;for(let q=0;q<3;q++)s[q]+=px[p+q]*b}const o=((y+j)*W+x+i)*4;if(a)for(let q=0;q<3;q++)P[o+q]=s[q]/a;P[o+3]=a/4}
}
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(b.length+8);o.writeUInt32BE(d.length);b.copy(o,4);o.writeUInt32BE(crc32(b),b.length+4);return o};
const raw=Buffer.alloc((W*4+1)*H);for(let j=0;j<H;j++)Buffer.from(P.buffer,j*W*4,W*4).copy(raw,j*(W*4+1)+1);const head=Buffer.alloc(13);head.writeUInt32BE(W);head.writeUInt32BE(H,4);head[8]=8;head[9]=6;
const tmp=join(tmpdir(),'coins-'+process.pid+'.png');writeFileSync(tmp,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
const out=fileURLToPath(new URL('../src/life/market/coins.webp',import.meta.url));execFileSync('cwebp',['-quiet','-q','86','-alpha_q','90','-m','6',tmp,'-o',out]);rmSync(tmp);console.log(out,W+'x'+H);
