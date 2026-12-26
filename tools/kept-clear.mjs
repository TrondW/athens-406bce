// What the open places between the houses (src/data/open-ground.js) keep clear of:
//  - every spot where the game sets a person or a thing, or where he lands (2.5 m);
//  - the working space of kilns, ovens, stairs, doors and wells: 1.5 m around, and
//    3 m before a fire hole.
// tools/open-ground.mjs plans with it and test/open-ground.test.mjs checks with it.
// The spots are read from the sources themselves, so that one written tomorrow is found too.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),src=f=>import(pathToFileURL(path.join(root,'src',f)).href);
export const SPOT=2.5,AROUND=1.5,BEFORE=3;
const files=d=>fs.readdirSync(path.join(root,'src',d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(d+'/'+e.name):/\.js$/.test(e.name)?[d+'/'+e.name]:[]);
const told=['game','life','data/learn','data/places.js','data/objects.js','data/herms.js','data/shrines.js','data/outlooks.js','living'].flatMap(d=>d.endsWith('.js')?[d]:files(d)).filter(f=>!/^life\/(works-art\/|wear\/drawings)|^game\/hero-/.test(f)); // there the pairs are strokes of a brush, and the measures of his own body, hair and cloth

/** [{x,z,from}] inside the walls: pairs of numbers in the text, and what the modules work out. */
export async function gameSpots(){
  const {isInsideThemistocleanWall:inside}=await src('city/athens_master_plan.js'),out=new Map();
  const put=(x,z,from)=>{if(Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)>25&&inside(x,z)){const k=x.toFixed(1)+','+z.toFixed(1);if(!out.has(k))out.set(k,{x,z,from})}};
  const n='(-?\\d+(?:\\.\\d+)?)',pair=new RegExp(`(?<![\\w.])${n},\\s*(?=${n}(?![\\w.]))`,'g'),named=new RegExp(`\\bx:\\s*${n},\\s*(?:y:[^,{}]*,\\s*)?z:\\s*${n}`,'g');
  for(const f of told){
    const text=fs.readFileSync(path.join(root,'src',f),'utf8');
    for(const m of text.matchAll(pair))put(+m[1],+m[2],f);for(const m of text.matchAll(named))put(+m[1],+m[2],f);
  }
  // Places given in the frame of a court or a stage come out of the modules. Some want a browser: those stay with their text.
  for(const f of told.filter(f=>!f.startsWith('living/'))){
    let m;try{m=await src(f)}catch{continue}
    const seen=new Set(),walk=(o,d)=>{
      if(!o||typeof o!=='object'||d>9||seen.has(o)||ArrayBuffer.isView(o))return;seen.add(o);
      if(Array.isArray(o)){for(let i=1;i<o.length&&o.length<60;i++)if(typeof o[i-1]==='number'&&typeof o[i]==='number')put(o[i-1],o[i],f)}
      else if(typeof o.x==='number'&&typeof o.z==='number')put(o.x,o.z,f);
      for(const v of Object.values(o))walk(v,d+1);
    };
    for(const v of Object.values(m)){walk(v,0);if(typeof v==='function'&&/^(benches|spots|seats|stalls|places)$/.test(v.name))try{walk(v(),0)}catch{}}
  }
  return [...out.values()];
}
/** [{x,z,yaw,w,d,what}] in half sizes: ground a trade, a door, a stair or a well needs for itself. */
export async function workingSpace(layout){
  const {kilnPlots}=await src('city/kiln-plots.js'),yard=await src('city/kerameikos-yard.js'),{ovenSites,troughSites}=await src('city/street-supplies.js');
  const {publicWells}=await src('city/civic-fixtures.js'),{workYards,yardPoint}=await src('city/work-yards.js'),{publicPlaces}=await src('city/public-places.js'),pp=publicPlaces(),out=[];
  const put=(what,x,z,yaw,w,d)=>out.push({what,x,z,yaw,w,d});
  // A fire with its body of half width w from v=back to v=front, the hole at the front.
  const fire=(what,x,z,yaw,w,back,front)=>{const a=back-AROUND,b=front+BEFORE,m=(a+b)/2;put(what,x+Math.sin(yaw)*m,z+Math.cos(yaw)*m,yaw,w+AROUND,(b-a)/2)};
  for(const {x,z,rotY,k} of kilnPlots)fire('kiln',x,z,rotY,2.19*k,-2.19*k,3.51*k);
  put('potters’ yard',yard.yard.x,yard.yard.z,yard.yard.rotY,15.3+AROUND,8.5+AROUND);
  for(const o of ovenSites)fire('street oven',o.x,o.z,o.rotY,1.04,-1.04,1.04);
  for(const o of troughSites)put('trough',o.x,o.z,o.rotY,1+AROUND,.6+AROUND);
  const {min,max}=layout.archetypes[13].oven.boundingBox??(layout.archetypes[13].oven.computeBoundingBox(),layout.archetypes[13].oven.boundingBox);
  for(const p of layout.placements[13]){const c=Math.cos(p.rotY),s=Math.sin(p.rotY),u=(min.x+max.x)/2*p.scaleX,v=(min.z+max.z)/2*p.scaleZ,w=(max.x-min.x)/2*p.scaleX,d=(max.z-min.z)/2*p.scaleZ;
    fire('bakery oven',p.x+c*u+s*v,p.z-s*u+c*v,p.rotY+Math.PI,w,-d,d) /* its mouth looks to the back */}
  for(const o of [...workYards,...pp.crafts])put(o.trade??'craft',o.x,o.z,o.yaw??0,(o.w??1)+AROUND,(o.d??1)+AROUND);
  for(const o of workYards)for(const [,f] of o.fires??[]){const [x,z]=yardPoint(o,f.x,f.z);fire('forge',x,z,o.yaw,.4,-.4,.4)}
  for(const w of [...publicWells,...layout.placements[11]])put('well',w.x,w.z,0,.8+AROUND,.8+AROUND);
  for(const b of layout.stairBases)if(b.halfW)put('stair',b.cx,b.cz,b.rotY??0,b.halfW+AROUND,b.halfD+AROUND);
  for(const l of layout.landings)put('door',l.x,l.z,l.rotY,.6+AROUND,AROUND);
  return out;
}
/** Metres from a point to the plot of a place, 0 inside it. */
export const gap=(o,x,z)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=x-o.x,b=z-o.z;return Math.hypot(Math.max(0,Math.abs(c*a-s*b)-o.w),Math.max(0,Math.abs(s*a+c*b)-o.d))};
