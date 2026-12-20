// Reproduce three 18 Dec 2026 records from the project root, with ImageMagick 7
// and macOS Helvetica and Georgia. Do not replace historical plates with later data.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {archaicDionysusPlan} from '../src/arch/dionysos-temple-plan.js';

const out='docs/coordination/visuals';
mkdirSync(out,{recursive:true});
const paper='#f3f1e6',ink='#193b37',green='#246b59',rust='#a84428',blue='#356d83',grid='#d4d7c8';
const regular='/System/Library/Fonts/Helvetica.ttc',serif='/System/Library/Fonts/Supplemental/Georgia.ttf';
let draw;
const rect=(x,y,u,v,color)=>draw+='fill '+color+' stroke none rectangle '+[x,y,u,v]+'\n';
const line=(points,color,w=2)=>draw+='fill none stroke '+color+' stroke-width '+w+' polyline '+points.join(' ')+'\n';
const dot=(x,y,r,color)=>draw+='fill '+color+' stroke none circle '+[x,y,x+r,y]+'\n';
const label=(x,y,text,size=34,color=ink,font=regular)=>draw+="fill "+color+" stroke none font '"+font+"' font-size "+size+" text "+x+','+y+" '"+text+"'\n";
function start(topic,title){
  draw='viewbox 0 0 1440 810\n';
  rect(0,0,1440,810,paper);
  label(64,62,topic,27,rust);
  label(62,138,title,56,ink,serif);
}
function save(name,finding,limit){
  line([[64,677],[1376,677]],grid);
  label(64,730,finding,34);
  label(64,780,limit,29,green);
  execFileSync('magick',['-size','1440x810','mvg:-','-strip','PNG24:'+out+'/'+name+'.png'],{input:draw});
}
function verify(path,strings){
  const report=readFileSync(path,'utf8');
  for(const value of strings) assert.ok(report.includes(value),'Check the archived evidence in '+path+' for '+value);
}

// The grouping shows register counts. No geography is inferred from the dots.
verify('docs/coordination/MARKER-REPORT.md',['543 records','270 point features','209 lines','27 polygons','37 records without map positions']);
start('RESEARCH ATLAS     /     543 RECORDS','Which records have a location?');
let n=0;
const groups=[['Points',270,green],['Lines',209,blue],['Polygons',27,'#977127'],['Unplaced',37,rust]];
for(const [index,[kind,count,color]] of groups.entries()){
  for(let i=0;i<count;i++,n++)dot(75+n%30*26,196+Math.floor(n/30)*24,9,color);
  const y=240+index*100;
  dot(951,y-12,13,color);
  label(990,y,kind,36);
  label(1258,y,String(count),42,color);
}
assert.equal(n,543);
label(938,624,'One dot per record',30,green);
save('markers','506 records appear on the map. The other 37 remain searchable.',
  'A location may indicate a search area. Map symbols do not establish ancient corners.');

// Each row is the projection of one slab onto local Z, at the same scale.
verify('docs/coordination/MASONRY-REVIEW.md',['5.56–5.90 m','5.66–6.06 m','0.24 m','0.725000024 m','30 duplicate locations']);
start('DOORWAY     /     TEMPLATE 0','Two sills share the same surface');
const x=cm=>375+(cm-556)*19;
const intervals=[['Plinth sill',556,590,green],['Door sill',566,606,blue]];
for(const [i,[title,from,to,color]] of intervals.entries()){
  const y=315+150*i;
  label(64,y+12,title,38);
  rect(x(from),y-40,x(to),y+40,color);
  rect(x(566),y-40,x(590),y+40,rust);
  for(const cm of [from,to]){
    const side=i===0?-1:1;
    line([[x(cm),y+45*side],[x(cm),y+64*side]],ink);
    label(x(cm)-50,y+(i===0?-76:98),(cm/100).toFixed(2)+' m',33);
  }
}
line([[x(566),365],[x(566),415]],rust);
line([[x(590),365],[x(590),415]],rust);
label(x(566)+89,402,'24 cm overlap',41,rust);
label(64,634,'Front doorway depth along the local Z axis. Both tops are at 0.725 m.',31);
save('masonry','Rays hit two surfaces at 30 entrances across 16 house templates.',
  'The review found overlapping geometry. A moving comparison must check for flicker.');

// Model plan, local positive Z to the right. Only horizontal quantities from the
// plan are drawn. Terrain-dependent stairs, foundation courses and roof omitted.
const p=archaicDionysusPlan(()=>0);
const {W,L,ax,end,wall,porchZ,diameter,columns}=p;
assert.deepEqual([W,L,ax,end,wall,porchZ,diameter,...columns].map(v=>Number(v.toFixed(5))),[8,13.5,3.47,6.2,.66,3,.84,-1.15667,1.15667]);
verify('src/arch/dionysos-temple.js',['doorW=1.94','end,.845,.226,.845']);
start('SOUTH SLOPE     /     RECONSTRUCTED PLAN','The Archaic temple of Dionysus');
const scale=54,px=z=>532+z*scale,py=a=>419+a*scale;
function box(a,z,width,depth,color=ink){
  rect(px(z-depth/2),py(a-width/2),px(z+depth/2),py(a+width/2),color);
}
box(0,0,W,L,grid);
box(0,0,W-.11,L-.11,paper);
const door=1.94;
for(const sign of [-1,1]){
  const rear=-end-wall/2,front=end-.365;
  box(sign*ax,(rear+front)/2,wall,front-rear);
  box(sign*ax,end,.845,.845);
  box(sign*(ax+door/2)/2,porchZ,ax-door/2,wall);
}
box(0,-end,ax*2-wall,wall);
box(0,porchZ,door,.125,rust);
for(const u of columns)dot(px(end),py(u),scale*diameter/2,rust);
label(267,430,'Closed inner room',37);
label(76,431,'8 m',33);
label(478,192,'13.5 m',33);
line([[px(end)+28,py(columns[0])],[966,py(columns[0])],[966,py(columns[1])],[px(end)+28,py(columns[1])]],rust,3);
line([[966,419],[1011,419]],rust,3);
label(1034,406,'Two Doric',40,rust);
label(1034,454,'columns',40,rust);
line([[1034,607],[1034+2*scale,607]],ink,6);
label(1164,617,'2 m',31);
save('civic','Two shafts stand between the projecting walls of the porch.',
  'The internal layout and position are fitted. The plan omits the roof and entrance steps.');
