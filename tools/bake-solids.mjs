// Outlines of everything solid in the city that one can walk through, so that no grass comes up through it:
//   node tools/bake-solids.mjs                builds the city in Node, looks at it from above and writes src/data/baked/solids.bin (ten minutes, no browser)
//   node tools/bake-solids.mjs --at x,z …     only round these places, the rest stays (two minutes)
//   node tools/bake-solids.mjs --count FILE   writes nothing but how much grass stands on stone in the running city, a line a square.
//                                             --every 3 takes every third square, --kind port one part of the city
// Run it after building or moving a floor, kerb, step or wall; test/solid-ground.test.mjs says when.
// Then tools/preload.mjs. What is read, and by whom: src/world/solid-ground.js.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {outline} from './solid-outline.js';
import {TILE,pack,unpack,useSolids,ringsOf} from '../src/world/solid-ground.js';
import {ANCIENT_ROADS,isInsideThemistocleanWall} from '../src/city/athens_master_plan.js';
import {townRuns} from '../src/geo/port-town.js';
import {PORT_STREETS} from '../src/geo/port-layout.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');export const file=path.join(root,'src/data/baked/solids.bin'),covered=path.join(root,'test/fixtures/solids-covered.json');

/** The squares of the walkable city: [[i,j,kind],…]. Inside the walls, every road, the Kerameikos, the Lyceum and the port. */
export function cityTiles(){
  const S=TILE,set=new Map(),add=(i,j,k)=>{const key=i+','+j;if(!set.has(key))set.set(key,k)};
  for(let i=-30;i<=20;i++)for(let j=-22;j<=16;j++)if([[.5,.5],[.1,.1],[.9,.1],[.1,.9],[.9,.9]].some(([a,b])=>isInsideThemistocleanWall((i+a)*S,(j+b)*S)))add(i,j,'town');
  const line=(pts,k,r=0)=>{for(let q=1;q<pts.length;q++){const [a,b]=pts[q-1],[c,d]=pts[q],l=Math.hypot(c-a,d-b);for(let s=0;s<=l;s+=8)for(const [u,v] of r?[[0,0],[r,0],[-r,0],[0,r],[0,-r]]:[[0,0]])add(Math.floor((a+(c-a)*s/l+u)/S),Math.floor((b+(d-b)*s/l+v)/S),k)}};
  const box=(x0,z0,x1,z1,k)=>{for(let i=Math.floor(x0/S);i*S<x1;i++)for(let j=Math.floor(z0/S);j*S<z1;j++)add(i,j,k)};
  for(const r of ANCIENT_ROADS)line(r.pts,'road',20);
  box(-1000,-1000,-640,-640,'kerameikos');box(1300,-420,1640,-100,'lyceum');
  for(const r of townRuns())line([r.origin,[r.origin[0]+r.u[0]*r.length,r.origin[1]+r.u[1]*r.length]],'port');
  for(const r of PORT_STREETS)line(r.pts,'port');
  const order={port:0,town:1};return [...set].map(([k,v])=>[...k.split(',').map(Number),v]).sort((a,b)=>(order[a[2]]??2)-(order[b[2]]??2)||a[1]-b[1]||a[0]-b[0]);
}
// Grass of the fields stands three quarters of a metre high. What hangs lower than this is not grown under.
const N=512,REACH=.9;
/** The rings of a packed file, to put some squares in place of others. */
export const rings=b=>[...unpack(b).values()].map(t=>({i:t.i,j:t.j,rings:ringsOf(t)}));
export function write(list,to=file){const packed=pack(list),z=zlib.gzipSync(packed,{level:9});fs.writeFileSync(to,z);return z.length}

/** The outlines of these squares of the built city. */
export async function look(tiles,city,say=()=>{}){
  const {Scan}=await import('./solid-scan.js'),out=[];
  for(const [i,j] of tiles){
    city.visit((i+.5)*TILE,(j+.5)*TILE);const s=new Scan(city.root,i*TILE,j*TILE,TILE,TILE/N).ground(REACH),field=s.fixed.map((v,k)=>v||s.within[k]?1:0);
    out.push({i,j,rings:outline(field,N)});if(out.length%100===0)say(out.length+' of '+tiles.length+' squares');
  }
  return out;
}

/** Stones that the builders lay but the earth hides, a number a square, for the test. */
export async function remember(city=null){
  useSolids(unpack(zlib.gunzipSync(fs.readFileSync(file))));const {buildGround,unknown}=await import('./built-ground.mjs'),u=unknown(city??await buildGround());
  fs.mkdirSync(path.dirname(covered),{recursive:true});fs.writeFileSync(covered,JSON.stringify(Object.fromEntries(Object.entries(u).filter(e=>e[1][0]>.5).sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>[k,Math.ceil(v[0])]))).replaceAll(',"',',\n"')+'\n');
}

/** Asks the page for the squares, a few at a time, and writes a line for each. A run that broke off goes on where it stopped. */
export async function count(ask,tiles,to){
  const had=new Set(fs.existsSync(to)?fs.readFileSync(to,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).t.slice(0,2).join()):[]),todo=tiles.filter(t=>!had.has(t[0]+','+t[1]));
  for(let q=0;q<todo.length;q+=8)for(const {row} of await ask({tiles:todo.slice(q,q+8)}))fs.appendFileSync(to,JSON.stringify(row)+'\n');
  const rows=fs.readFileSync(to,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)),sum=k=>rows.reduce((s,r)=>s+r[k],0);
  console.log(rows.length+' squares: '+sum('on').toFixed(1)+' m² of grass on stone, '+sum('joints').toFixed(1)+' in its joints, '+sum('planted')+' herbs through it, '+sum('grass').toFixed(0)+' m² on the soil');
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const a=process.argv.slice(2),opt=n=>{const i=a.indexOf(n);return i<0?null:a.splice(i,2)[1]},to=opt('--count'),every=+(opt('--every')??1),kind=opt('--kind'),only=a[0]==='--at'?a.slice(1).map(v=>v.split(',').map(Number)):null;
  let tiles=cityTiles();if(only)tiles=tiles.filter(([i,j])=>only.some(([x,z,r=12])=>Math.max(Math.abs((i+.5)*TILE-x),Math.abs((j+.5)*TILE-z))<TILE/2+r));
  if(!tiles.length)throw Error('No square of the city lies there');
  if(to){
    tiles=tiles.filter(t=>!kind||t[2]===kind).filter((_,k)=>k%every===0);
    const {startServer}=await import('./serve.mjs'),{takePages}=await import('./page-slots.mjs'),{default:puppeteer}=await import('puppeteer-core');
    await takePages(1);const server=await startServer(0,root);
    const chrome=await puppeteer.launch({timeout:120000,executablePath:process.env.CHROME??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:6e5,args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']});
    try{
      const page=await chrome.newPage();await page.setViewport({width:960,height:540});
      await page.goto(`http://127.0.0.1:${server.port}/?people=1&animals=1&walk=0&view=7&profile=1`,{waitUntil:'domcontentloaded',timeout:150000});
      await page.waitForFunction('window.__READY===true',{timeout:600000,polling:500});await page.evaluate(()=>{window.__setLoopPaused(true);window.__setHudVisible(false)});
      await count(arg=>page.evaluate(async a=>(await import('/tools/solid-page.js')).look(a),arg),tiles,to);
    }finally{chrome.process()?.kill('SIGKILL');await server.close()}
  }else{
    const {buildGround}=await import('./built-ground.mjs'),city=await buildGround(),fresh=await look(tiles,city,t=>console.log(t));
    const names=new Set(tiles.map(t=>t[0]+','+t[1])),old=only?rings(zlib.gunzipSync(fs.readFileSync(file))).filter(t=>!names.has(t.i+','+t.j)):[];
    console.log('solids: '+(old.length+fresh.length)+' squares, '+Math.round(write([...old,...fresh])/1000)+' kB');await remember(city);
  }
  process.exit(0);
}
