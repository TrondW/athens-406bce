// Cartographic studies of the simulated paths. Use actual graph and waypoint
// coordinates. Never update a dated visual in place.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {plotAccess} from '../src/city/residential-paths.js';
import {gateRoutes} from './west-gates-route.js';
import {ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';
const ink='#173632',green='#246b59',red='#ad412a',cream='#f3f1e6',white='#fdfbf4',blue='#236985';
const regular='/System/Library/Fonts/Helvetica.ttc',serif='/System/Library/Fonts/Supplemental/Georgia.ttf';
let draw;
const rect=(x,y,u,v,fill)=>draw+='fill '+fill+' stroke none rectangle '+[x,y,u,v]+'\n';
const label=(x,y,text,size=28,color=ink,font=regular)=>draw+="fill "+color+" stroke none font '"+font+"' font-size "+size+" text "+x+','+y+" '"+text+"'\n";
const line=(pts,color,w)=>draw+='fill none stroke '+color+' stroke-width '+w+' polyline '+pts.join(' ')+'\n';
const dot=([x,y],r,color)=>draw+='fill '+color+' stroke none circle '+[x,y]+' '+[x+r,y]+'\n';
const start=(topic,title)=>{
  draw='viewbox 0 0 1440 810\n';rect(0,0,1440,810,cream);
  label(56,56,'ATHENS    /    '+topic,24,red);
  label(54,121,title,52,ink,serif);
  label(942,56,'FITTED PLAN     /     NORTH UP',24,green);
  rect(55,158,845,755,white);
};
const save=(name)=>{
  const file='docs/coordination/visuals/'+name+'.png';
  const data=execFileSync('magick',['-size','1440x810','mvg:-','-strip','PNG24:-'],{input:draw,maxBuffer:8e6});
  if(existsSync(file))assert.ok(readFileSync(file).equals(data),'Published plate differs. Preserve the old plate and give new work another name.');
  else writeFileSync(file,data,{flag:'wx'});
};
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,16);
assert.equal(hash('src/city/athens_roads.js'),'40863a5e57ac286d');
start('WESTERN GATES','Seven return walks at the Eridanos');
const map=([x,z])=>[100+(x+806)*2,188+(z+813)*2];
const river=ANCIENT_STREAMS.eridanos.pts.filter(([x])=>x>=-806&&x<=-470);
line(river.map(map),'#add4da',11);
for(const [i,[,pts]] of gateRoutes().entries()){
  const color=i===6?blue:i===5?red:green;
  line(pts.map(map),color,i===6?4:6);
  dot(map(pts[0]),5,color);
  dot(map(pts.at(-1)),5,color);
}
label(406,212,'Dipylon',25,green);
label(90,385,'Sacred Way',24,green);
label(166,460,'Z2',25,red);
label(552,467,'Eridanos',25,blue);
label(633,720,'Pinch',24,green);
line([[84,708],[184,708]],ink,4);
label(195,716,'50 m',22);
label(905,202,'Controller test',36,ink,serif);
for(const [i,[text,color]] of [
  ['Two lanes at the Dipylon',green],
  ['Sacred Way and its inward turn',green],
  ['Narrowing upstream',green],
  ['Entrance to the court of Z2',red],
  ['Submerged opening',blue],
].entries()){
  dot([923,256+i*48],7,color);
  label(948,265+i*48,text,26,color);
}
line([[905,503],[1381,503]],'#c9cbbd',2);
for(const [i,line] of [
  'Both passes returned within 13 cm',
  'of each start. No contacts occurred',
  'with or without six moving carts.',
  'The wet test checks the wall slot.',
  'It establishes no public crossing.',
].entries())label(905,554+i*43,line,26);
save('gate-returns-40863a5e');

assert.equal(hash('src/city/residential-paths.js'),'ee7d6d6075a2a6dc');
start('DOMESTIC APPROACHES','From the landing to the street');
const groups=[
  ['front','Front approach','#789e8c'],
  ['rear','Rear approach',blue],
  ['side','Side approach','#26453d'],
  ['isolated','Isolated ground','#d56724'],
  ['blocked','No clear start','#8e1740'],
];
const extents=[0,1].map(i=>{
  const all=plotAccess.map(p=>p.center[i]);
  return [Math.min(...all),Math.max(...all)];
});
const scale=Math.min(756/(extents[0][1]-extents[0][0]),552/(extents[1][1]-extents[1][0]));
const city=point=>point.map((v,i)=>(v-(extents[i][0]+extents[i][1])/2)*scale+(i?454:450));
label(905,202,'4,891 fitted plots',36,ink,serif);
for(const [i,[type,name,color]] of groups.entries()){
  const plots=plotAccess.filter(p=>p.type===type);
  for(const p of plots)dot(city(p.center),i>2?3.1:i?2.35:2,color);
  dot([923,260+i*50],8,color);
  label(946,269+i*50,name,26);
  label(1283,269+i*50,plots.length.toLocaleString('en-US'),27,color);
}
line([[905,520],[1381,520]],'#c9cbbd',2);
for(const [i,line] of [
  '4,480 plots reach the street.',
  '411 still have no tested route.',
  'Each point marks one plot. These',
  'are proposals for the fitted city.',
].entries())label(905,569+i*44,line,26);
line([[81,724],[81+scale*250,724]],ink,4);
label(81,704,'250 m',22);
save('plot-access-ee7d6d60');
