// Cartographic plate from simulated ground coordinates. Does not use
// camera imagery or imply a survey of the actual ancient dedications.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {residentialPaths} from '../src/city/residential-paths.js';
import {streetDedications,upperDedications} from '../src/city/choregic-sites.js';
import {northTripodsHerm} from '../src/city/civic-fixtures.js';

const out='docs/coordination/visuals';
mkdirSync(out,{recursive:true});
const hash=createHash('sha256').update(readFileSync('src/city/residential-paths.js')).digest('hex');
assert.ok(['9cdc8373519c6304','ee7d6d6075a2a6dc'].includes(hash.slice(0,16)),'This dated plate belongs to the December 18 route layout.');
const terrace=upperDedications.at(-1),prize=streetDedications().find(o=>o.x===13.36);
const panels=[
  ['Crossroads herm',[161,-210],{x:northTripodsHerm[0],z:northTripodsHerm[1]},.693],
  ['Tripod base',[11.11,-292.19],prize,1.15],
  ['Upper pedestal',[203.37,-115.12],terrace,1.4],
];
const ink='#193b37',green='#246b59',red='#a84428',grid='#e0e1d6',white='#fdfbf4';
const regular='/System/Library/Fonts/Helvetica.ttc',serif='/System/Library/Fonts/Supplemental/Georgia.ttf';
let draw='viewbox 0 0 1440 810\n';
const rect=(x,y,u,v,fill)=>draw+='fill '+fill+' stroke none rectangle '+[x,y,u,v]+'\n';
const label=(x,y,text,size=30,color=ink,font=regular)=>draw+="fill "+color+" stroke none font '"+font+"' font-size "+size+" text "+x+','+y+" '"+text+"'\n";
const line=(a,b,color,w)=>draw+='fill none stroke '+color+' stroke-width '+w+' line '+a+' '+b+'\n';
rect(0,0,1440,810,'#f3f1e6');
label(64,61,'STREET OF THE TRIPODS     /     HOUSEHOLD ACCESS',26,red);
label(62,131,'Clearing a path to the street',54,ink,serif);
label(988,61,'FITTED PLAN     /     NORTH UP',24,green);
const scale=42;
for(const [i,[title,[x,z],next,radius]] of panels.entries()){
  const left=64+450*i,cx=left+202,cy=394;
  const map=([u,v])=>[cx+(u-x)*scale,cy+(v-z)*scale];
  rect(left,191,left+404,597,white);
  label(left,176,title,26);
  for(let n=-4;n<=4;n++){
    const a=n*scale;
    line([cx+a,191],[cx+a,597],grid,1);
    line([left,cy+a],[left+404,cy+a],grid,1);
  }
  const links=[];
  for(const {pts} of residentialPaths)for(let j=1;j<pts.length;j++){
    const [u,v]=pts[j-1],[a,b]=pts[j],dx=a-u,dz=b-v;
    let lo=0,hi=1;
    for(const [start,step] of [[u-x,dx],[v-z,dz]]){
      if(!step&&Math.abs(start)>4.35){lo=2;break}
      if(!step)continue;
      const p=(-4.35-start)/step,q=(4.35-start)/step;
      lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
    }
    if(lo>=hi)continue;
    links.push([map([u+lo*dx,v+lo*dz]),map([u+hi*dx,v+hi*dz])]);
  }
  assert.ok(links.length);
  for(const [a,b] of links){
    line(a,b,'#b7d5dd',.84*scale);
    for(const p of [a,b])draw+='fill #b7d5dd stroke none circle '+p+' '+[p[0]+.42*scale,p[1]]+'\n';
  }
  for(const [a,b] of links)line(a,b,'#326a80',3);
  for(const [a,b,col,fill] of [[next.x,next.z,green,'#bad8bf'],[x,z,red,'none']]){
    const p=map([a,b]),r=scale*radius;
    draw+='fill '+fill+' stroke '+col+' stroke-width 4 ';
    if(i===0)draw+='circle '+p+' '+[p[0]+r,p[1]]+'\n';
    else{
      const c=Math.cos(next.yaw),s=Math.sin(next.yaw);
      const square=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([u,v])=>[p[0]+c*u+s*v,p[1]+c*v-s*u]);
      draw+='polygon '+square.join(' ')+'\n';
    }
  }
  label(left,639,'Moved '+Math.hypot(next.x-x,next.z-z).toFixed(2)+' m',27,green);
}
line([64,672],[1376,672],grid,2);
label(64,720,'Earlier position',29,red);
label(380,720,'Revised position',29,green);
label(728,720,'Player corridor',29,'#326a80');
line([1150,710],[1234,710],ink,5);
label(1250,720,'2 m',26);
label(64,776,'The grid is one metre. These positions are model choices. The blue band spans 0.84 m.',29);
const file=out+'/household-fixtures.png';
const data=execFileSync('magick',['-size','1440x810','mvg:-','-strip','PNG24:-'],{input:draw,maxBuffer:8e6});
if(existsSync(file))assert.ok(readFileSync(file).equals(data),'Published plate differs. Preserve the old plate and give new work another name.');
else writeFileSync(file,data,{flag:'wx'});
