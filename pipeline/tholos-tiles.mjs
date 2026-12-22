// Paint the eaves of the Tholos: the double braid with palmettes on the tile
// face and the red-figured palmette of the antefixes. After the description in
// H. A. Thompson, Hesperia Suppl. 4 (1940), pp. 67-68. Drawing is ours.
//   node pipeline/tholos-tiles.mjs
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../src/data/paintings/',import.meta.url));
const browser=await puppeteer.launch({executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const draw=()=>{
  const cream='#dcc9a2',black='#241c1a',purple='#6a2c38',red='#b9683f',make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
  const palmette=(g,x,y,r,n,heart,ink,turn=0,spread=2.5)=>{
    g.save();g.translate(x,y);g.rotate(turn);
    for(let i=0;i<n;i++){const a=spread*(i/(n-1)-.5),l=r*(1-.22*Math.abs(a)/1.25);g.save();g.rotate(a);g.beginPath();
      g.moveTo(-r*.03,-r*.22);g.bezierCurveTo(-r*.09,-l*.6,-r*.17,-l*.85,0,-l);g.bezierCurveTo(r*.17,-l*.85,r*.09,-l*.6,r*.03,-r*.22);g.fillStyle=ink;g.fill();g.restore()}
    g.beginPath();g.arc(0,-r*.06,r*.2,0,7);g.fillStyle=heart;g.fill();g.restore();
  };
  // One tile, 0.65 m by 0.135 m, repeats along the eaves.
  const [c,g]=make(1024,214);
  g.fillStyle=cream;g.fillRect(0,0,1024,214);
  g.fillStyle=purple;g.fillRect(0,0,1024,9);g.fillRect(0,205,1024,9);g.fillStyle=black;g.fillRect(0,12,1024,4);g.fillRect(0,198,1024,4);
  const n=8,p=1024/n;
  for(const [mid,flip] of [[62,1],[152,-1]]){
    for(const s of [1,-1]){
      const path=(dy)=>{g.beginPath();for(let x=-p;x<=1024+p;x+=4){const y=mid+s*flip*30*Math.sin(Math.PI*x/p)+dy;x===-p?g.moveTo(x,y):g.lineTo(x,y)}};
      path(0);g.lineWidth=25;g.strokeStyle=black;g.stroke();
      path(0);g.lineWidth=18;g.strokeStyle=cream;g.stroke();
      path(0);g.lineWidth=6;g.strokeStyle=s>0?purple:black;g.stroke();
    }
    for(let i=0;i<=n;i++){g.beginPath();g.arc((i+.5)*p,mid,8,0,7);g.fillStyle=black;g.fill()}
  }
  for(let i=0;i<=n;i++)palmette(g,i*p,i%2?98:116,25,5,i%2?purple:black,black,i%2?Math.PI:0);
  // The antefix: light figure left in the clay, dark ground laid round it.
  const [d,k]=make(256,320);
  k.fillStyle=black;k.fillRect(0,0,256,320);
  k.strokeStyle=red;k.lineWidth=7;k.lineCap='round';
  palmette(k,128,196,164,9,purple,red,0,2.3);
  for(const s of [-1,1]){
    k.beginPath();for(let t=0;t<=1.0001;t+=.02){const a=t*8.2,r=39*(1-t*.86);const x=128+s*(58+r*Math.cos(a+2.6)),y=246+r*Math.sin(a+2.6);t?k.lineTo(x,y):k.moveTo(x,y)}k.stroke();
    k.beginPath();k.moveTo(128+s*10,214);k.quadraticCurveTo(128+s*26,206,128+s*34,226);k.stroke();
    k.save();k.translate(128+s*20,262);k.rotate(Math.PI/4);k.fillStyle=purple;k.fillRect(-6,-6,12,12);k.restore();
  }
  k.fillStyle=purple;k.fillRect(0,300,256,20);k.fillStyle=red;k.fillRect(0,294,256,5);
  return [c.toDataURL('image/webp',.9),d.toDataURL('image/webp',.9)];
};
try{
  const page=await browser.newPage(),images=await page.evaluate(draw);
  ['tholos-braid','tholos-antefix'].forEach((n,i)=>{const b=Buffer.from(images[i].split(',')[1],'base64');fs.writeFileSync(out+n+'.webp',b);console.log(n,b.length)});
}finally{await browser.close()}
