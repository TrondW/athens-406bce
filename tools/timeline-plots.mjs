// Reproduce 18 December 2026 field diagrams from the Athens root with
// node tools/timeline-plots.mjs. Uses ImageMagick 7 and macOS system fonts.
// No terrain, third-party artwork, network requests or scene captures.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,existsSync} from 'node:fs';
import {THEMISTOCLEAN_WALL_RING as ring,LONG_WALLS} from '../src/city/athens_master_plan.js';
import {channelCuts} from '../src/geo/wall-channels.js';
import {waterSegments} from '../src/geo/attic-waters.js';
import {ATTIC_SHORE} from '../src/geo/attic-coast.js';
import {phaleronApproach} from '../src/city/phaleron-approach.js';

const out='docs/coordination/visuals';
mkdirSync(out,{recursive:true});
const regular='/System/Library/Fonts/Helvetica.ttc',serif='/System/Library/Fonts/Supplemental/Georgia.ttf';
if(!existsSync(regular)||!existsSync(serif)) throw Error('Use macOS with Helvetica and Georgia installed');
const ink='#193b37',green='#246b59',rust='#a84428',paper='#f3f1e6',grid='#dadbce',blue='#356d83',sea='#bdd8da';
let draw='';
const rect=(x,y,u,v,color)=>draw+='fill '+color+' stroke none rectangle '+[x,y,u,v]+'\n';
const line=(pts,color,w=2)=>draw+='fill none stroke '+color+' stroke-width '+w+' polyline '+pts.join(' ')+'\n';
const dot=(x,y,r,color)=>draw+='fill '+color+' stroke none circle '+[x,y,x+r,y]+'\n';
const label=(x,y,text,size=30,color=ink,font=regular)=>draw+="fill "+color+" stroke none font '"+font+"' font-size "+size+" text "+x+','+y+" '"+text+"'\n";
function start(){
  draw='viewbox 0 0 1440 810\n';
  rect(0,0,1440,810,paper);
}
function save(name){
  execFileSync('magick',['-size','1440x810','mvg:-','-strip','PNG24:'+out+'/'+name+'.png'],{input:draw});
}
const walls={city:[...ring,ring[0]],...LONG_WALLS};
const cuts=[];
for(const [name,pts] of Object.entries(walls)) for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,d=Math.hypot(dx,dz);
  for(const c of channelCuts([x,z],dx/d,dz/d,d,5.6)){
    cuts.push({...c,wall:name,tx:dx/d,tz:dz/d});
  }
}
if(cuts.length!==7)throw Error('Wall crossing count changed. Review the report before regenerating.');
const beds=waterSegments();

// Plan in the wall frame. The 5.6 m strip is the input envelope to
// channelCuts, not the measured thickness of surviving wall fabric.
const cut=cuts.find(c=>c.river==='kephisos'&&c.wall==='south');
const {point:[x,z],tx,tz}=cut;
const bed=beds.find(b=>b.reach.river===cut.river&&Math.hypot(x-b.x,z-b.z)+Math.hypot(x-b.u,z-b.v)<b.length+.001);
const slope=(tx*bed.dx+tz*bed.dz)/(tx*bed.dz-tz*bed.dx);
const span=cut.end-cut.start,scale=15,left=720-scale*span/2,right=1440-left;
start();
for(let i=-4;i<=4;i++)line([[720+150*i,160],[720+150*i,655]],grid);
for(let j=-2;j<=2;j++)line([[0,400+100*j],[1440,400+100*j]],grid);
const section=[360,-360].map(v=>[720+v*slope,400+v]);
line(section,sea,scale*bed.reach.width);
line(section,blue,2);
for(const [a,b] of [[0,left],[right,1440]]){
  rect(a,358,b,442,ink);
  for(let u=a+12;u<b-6;u+=18)line([[u,366],[u,434]],green,3);
}
for(const u of [left,right])line([[u,446],[u,605]],ink,2);
line([[left,586],[right,586]],ink,3);
for(const u of [left,right])dot(u,586,6,ink);
rect(598,554,842,620,paper);
label(644,600,span.toFixed(2)+' m',42,rust);
rect(0,0,1440,155,paper);
label(60,58,'SOUTHERN LONG WALL     /     MODEL PLAN',26,rust);
label(60,125,'A gap for the Kephisos riverbed',55,ink,serif);
label(56,285,'Wall envelope',31);
label(1045,550,bed.reach.width+' m bed',32,blue);
rect(0,660,1440,810,paper);
line([[60,680],[1380,680]],grid);
label(60,733,'The channel crosses at an angle. The opening clears both banks.',34);
label(60,780,'Model dimensions only. The river may run dry in summer.',28,green);
save('circuit');

// Historical snapshot, not a recount against a later path export.
const source=readFileSync('docs/URBAN_FLORA.md','utf8');
for(const value of ['7558f100d52b0c4e','386','387','504','2e03d00714a16797'])
  if(!source.includes(value))throw Error('Recheck the archived tree counts');
start();
label(65,65,'RESIDENTIAL ACCESS     /     5,259 PATHS',27,rust);
label(65,145,'Paths obstructed by tree trunks',57,ink,serif);
label(65,215,'Collision test',30);
label(476,215,'Before planting changes',30,rust);
label(1260,215,'After',30,green);
line([[65,247],[1375,247]],grid);
for(const [i,[name,value]] of [['At sampled points',386],['Along the full path',387],['Across the worn strip',504]].entries()){
  const y=320+i*125;
  label(65,y+12,name,34);
  rect(476,y-26,476+value*1.22,y+26,rust);
  label(500+value*1.22,y+13,String(value),37,rust);
  label(1280,y+15,'0',46,green);
}
line([[65,653],[1375,653]],grid);
label(65,713,'Sampling at 12 cm missed one grazing contact on path 1161.',34);
label(65,767,'The worn strip extends beyond the walking radius. The counts overlap.',29,green);
save('planting');

// Equal east and south scales. Plot only the city model and optional
// path. The survey variant uses different city-side endpoints.
start();
const map=([a,b])=>[1080+.12*a,177+.12*b];
const shore=ATTIC_SHORE.map(map);
draw+='fill '+sea+' stroke none polygon '+[...shore,[shore.at(-1)[0],2500],[shore[0][0],2500]].join(' ')+'\n';
line(shore,blue,3);
for(const b of beds)line([map([b.x,b.z]),map([b.u,b.v])],blue,4);
for(const wall of Object.values(walls))line(wall.map(map),ink,5);
const trail=phaleronApproach.pts.map(map);
for(let i=1;i<trail.length;i++){
  const [a,b]=trail[i-1],[c,d]=trail[i],len=Math.hypot(a-c,b-d);
  const at=t=>[a+(c-a)*t/len,b+(d-b)*t/len];
  for(let s=0;s<len;s+=19)line([at(s),at(Math.min(s+11,len))],rust,6);
}
for(const c of cuts){
  const [a,b]=map(c.point);
  dot(a,b,12,paper);dot(a,b,8,rust);
}
dot(...trail.at(-1),11,rust);
label(62,66,'ATHENS     /     MODEL PLAN',27,rust);
label(62,135,'Seven crossings',57,ink,serif);
label(62,192,'and a possible coast path',37,ink,serif);
label(991,165,'Athens',35);
label(117,454,'Piraeus',32);
label(840,698,'Phaleron',35);
label(529,170,'Kephisos',30,blue);
label(1075,347,'Ilissos',30,blue);
line([[65,265],[185,265]],ink,5);
label(206,275,'1 km',27);
rect(1015,472,1405,644,paper);
for(const [i,[title,color]] of [['Modelled beds',blue],['Wall crossings',rust],['Hypothetical footpath',rust]].entries()){
  const y=510+48*i;
  if(i===0)line([[1040,y],[1096,y]],color,4);
  if(i===1)dot(1068,y,9,color);
  if(i===2)for(let u=1040;u<1096;u+=20)line([[u,y],[u+12,y]],color,6);
  label(1120,y+10,title,30);
}
rect(0,720,1440,810,paper);label(60,775,'North up. Lines show inferred routes and beds, including dry reaches.',30);
save('water-port');

// Unmasked wear-channel readings from the independent Great Drain review.
// Show the revised centrelines with the old measurement points only.
import {openDrain} from '../src/world/agora-drain.js';
import {quarterApproaches} from '../src/city/agora-layout.js';
import {districtStreets} from '../src/city/district-streets.js';
const roadReport=readFileSync('docs/coordination/SOUTH-ROAD-R0039.md','utf8');
const probes=[...roadReport.matchAll(/^\| −([\d.]+), −([\d.]+) \| (\d+) \| (\d+) \|$/gm)];
if(probes.length!==2)throw Error('Check the two Great Drain wear probes before regenerating');
const plot=([x,z])=>[65+13*(x+435),180+13*(z+308)];
start();
for(let j=0;j<12;j++)line([[65+j*65,190],[65+j*65,680]],grid);
for(let j=0;j<8;j++)line([[65,205+j*65],[780,205+j*65]],grid);
line(openDrain.pts.slice(0,2).map(plot),blue,9);
const routes=[quarterApproaches[7],quarterApproaches[9],districtStreets.find(r=>r.id==='south_road')];
for(const r of routes){
  line(r.pts.map(plot),green,10);
  dot(...plot(r===routes[2]?r.pts[0]:r.pts.at(-1)),10,green);
}
rect(0,0,1440,184,paper);rect(0,0,65,810,paper);
rect(780,0,1440,810,paper);rect(0,677,1440,810,paper);
label(65,65,'SOUTH ROAD     /     MODEL PLAN',27,rust);
label(65,137,'Two paths now stop short of the drain',53,ink,serif);
label(220,244,'Piraeus approach',30);
label(570,251,'Great Drain',29,blue);
label(264,492,'Mikion door',29);
label(620,568,'South Road',28);
line([[88,610],[153,610]],ink,5);label(88,649,'5 m',27);
label(835,245,'Wear byte at each former crossing',32);
label(835,303,'East, south in metres',26);
label(1139,303,'Before',26,rust);
label(1295,303,'After',26,green);
line([[835,327],[1375,327]],grid);
for(const [i,[,east,south,before,after]] of probes.entries()){
  const [x,z]=plot([-east,-south]),y=410+i*161;
  for(const [a,b] of [[x,z],[864,y]]){
    dot(a,b,27,rust);
    label(a-12,b+11,i?'B':'A',32,paper);
  }
  label(912,y-8,'-'+east,30);label(912,y+33,'-'+south,30);
  label(1145,y+14,before,41,rust);label(1310,y+14,after,41,green);
}
line([[65,697],[1375,697]],grid);
label(65,759,'The texture records path wear. A crossing in 406 BCE remains uncertain.',33);
save('south-road');
