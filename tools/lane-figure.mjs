// Produce the archive plan from stored geometry with ImageMagick on macOS.
// node tools/lane-figure.mjs /tmp/lanes.png [--replay]
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const file=process.argv[2];
if(!file||existsSync(file))throw Error('Use an unused output file');
const {control,rejected,candidate}=JSON.parse(readFileSync(new URL('../docs/coordination/evidence/lane-probe-20261218.json',import.meta.url)));
const ink='#173839',paper='#f7f4ec',soft='#e6e4d9',wall='#cac2ac',brown='#8f7e63',blue='#186a85',rust='#bc4937',green='#087052';
const draw=(w,h)=>{
  const commands=['viewbox 0 0 '+w+' '+h],add=s=>commands.push(s);
  const rect=(x,y,r,b,color)=>add('fill '+color+' stroke none rectangle '+[x,y,r,b]);
  const dot=([x,y],r,color)=>add('fill '+color+' stroke none circle '+[x,y,x+r,y]);
  const text=(x,y,s,size=24,color=ink,serif=false)=>{
    const face=serif?'Supplemental/Georgia.ttf':'Helvetica.ttc';
    add("fill "+color+" stroke none font '/System/Library/Fonts/"+face+"' font-size "+size+" text "+[x,y]+" '"+s+"'");
  };
  const shape=(pts,fill,stroke='none',width=1)=>add('fill '+fill+' stroke '+stroke+' stroke-width '+width+' polygon '+pts.join(' '));
  const line=(pts,color,width)=>add('fill none stroke '+color+' stroke-width '+width+' stroke-linecap round stroke-linejoin round polyline '+pts.join(' '));
  const raster=()=>execFileSync('magick',['-size',w+'x'+h,'mvg:-','-strip','miff:-'],{maxBuffer:32*1024*1024,input:commands.join('\n')+'\n'});
  return {rect,dot,text,shape,line,raster};
};
function drawPlan(){
const plan=draw(1500,900),{rect,text,line}=plan;
rect(0,0,1500,900,paper);
text(46,48,'ATHENS    /    SUMMER 406 BCE       +       INFERRED HOUSEHOLDS       /       18 DEC 2026',20,green);
text(44,108,'Five stairways and three ways out',50,ink,true);
text(45,151,'Model plans at equal scale. North is up. Tests start on the upper tread and return from the next bend beyond the junction.',22);
const panels=[[1458,-639.85,-605.4],[8122,124,273.3],[6978,-673.35,143.25]];
const layers=[];
for(const [i,[id,x,z]] of panels.entries()){
  const f=candidate.flights.find(q=>q.id===id),old=control.flights.find(q=>q.id===id);
  const other=candidate.flights.find(q=>q.id===f.receiver);
  const pad=45+i*478,w=454,h=376,k=49;
  const to=([a,b])=>[(a-x)*k+w/2,(b-z)*k+h/2];
  const p=draw(w,h);
  p.rect(0,0,w,h,'#f0eee5');
  const vertex=({cx,cz,rotY},u,v)=>to([cx+u*Math.cos(rotY)+v*Math.sin(rotY),cz-u*Math.sin(rotY)+v*Math.cos(rotY)]);
  function plate(box,fill,stroke){
    const {halfW:a,halfD:b}=box;
    p.shape([[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>vertex(box,u,v)),fill,stroke,1.7);
  }
  for(const b of f.near)plate(b,soft,wall);
  for(const flight of [f,other].filter(Boolean)){
    const {stair,step,going}=flight;
    plate(stair,'#e1d5ba',brown);
    for(let j=1;j<step;j++){
      const pos=stair.halfD-j*going;
      p.line([-1,1].map(sign=>vertex(stair,sign*stair.halfW,pos)),brown,1.4);
    }
  }
  p.line(f.lane.map(to),'#c4ddcb',1.08*k);
  p.line([f.lane.at(-1),f.turn].map(to),blue,7);
  p.line([old.foot,old.lane[0]].map(to),rust,4);
  p.dot(to(old.foot),6,rust);
  if(other)p.line([other.origin,other.foot,...other.lane].map(to),blue,4);
  p.line([f.origin,f.foot,...f.lane].map(to),green,5);
  for(const pt of [f.foot,...f.lane.slice(0,-1)])p.dot(to(pt),4,green);
  p.dot(to(f.origin),8,green);
  p.dot(to(f.lane.at(-1)),9,blue);
  p.dot(to(f.lane.at(-1)),4,paper);
  const sx=i===2?319:0;
  p.rect(sx+10,h-44,sx+125,h-9,paper);
  p.line([[21+sx,h-25],[21+k+sx,h-25]],ink,3);
  p.text(78+sx,h-19,'1 m',18);
  text(pad,207,'Door '+id+'   /   joins lane of '+f.receiver,27,ink,true);
  const min=Math.min(...f.geometry.map(g=>g.clear)),max=Math.max(...f.geometry.map(g=>g.grade));
  const percent=(max*100).toFixed(1);
  text(pad,649,'Centreline clearance   '+min.toFixed(3)+' m',22);
  text(pad,682,'Steepest ground on wear   '+percent+'%',22);
  layers.push([pad,227,p.raster()]);
}
for(const [start,color,name] of [[47,green,'Proposed walk'],[387,blue,'Receiving lane'],[728,rust,'Rejected direct line'],[1120,'#abcab7','1.08 m wear strip']]){
  line([[start,732],[start+44,732]],color,color==='#abcab7'?14:5);
  text(start+60,740,name,22);
}
rect(0,776,1500,900,ink);
text(46,824,'45 of 45 fitted returns stayed grounded     /     0 of 27 direct trials from the three isolated doors did',29,paper,true);
text(47,866,'Stroll at 30, 60 and 90 Hz with six carts and no people. The proposed passages are hypothetical. No access totals change here.',21,soft);
let base=plan.raster();
for(const [x,y,layer] of layers){
  base=execFileSync('magick',['miff:-','-geometry','+'+x+'+'+y,'-composite','-strip','miff:-'],{maxBuffer:32*1024*1024,input:Buffer.concat([base,layer])});
}
execFileSync('magick',['miff:-','-strip','PNG24:'+file],{input:base});
}

function drawReplay(){
  const {run,loaded}=JSON.parse(readFileSync(new URL('../docs/coordination/evidence/lane-replay-20261218.json',import.meta.url)));
  const {rect,text,dot,line,raster}=draw(1440,810);
  rect(0,0,1440,810,paper);
  text(48,48,'ATHENS    /    SUMMER 406 BCE       +       INFERRED HOUSING       /       18 DEC 2026',20,green);
  text(46,111,'Which doors kept their footing?',49,ink,true);
  text(48,156,'Every dot is one out-and-back walk. Each door has three starts at each of 30, 60 and 90 Hz.',23);
  const columns=[278,608,938],headings=['Direct path','First stair fit','Generated paths'];
  text(48,225,'Door',25,ink,true);
  headings.forEach((t,i)=>text(columns[i]-8,225,t,25,ink,true));
  text(1244,225,'Clean walks',23);
  const ids=[1458,1460,8122,8028,6978];
  for(const [row,id] of ids.entries()){
    const y=275+row*62;
    if(row%2===0)rect(40,y-28,1400,y+28,'#ebe9df');
    text(50,y+9,String(id),27,ink);
    if(id===1460||id===8028)text(131,y+7,'opposite',19,brown);
    for(const [i,v] of [control,rejected,run].entries()){
      const span=v.walks.filter(w=>w.id===id);
      span.forEach((t,j)=>dot([columns[i]+j*26+Math.floor(j/3)*9,y],9,t.clean?green:rust));
      if(i===2)text(1290,y+8,span.filter(t=>t.clean).length+' / '+span.length,23,green);
    }
  }
  dot([57,610],9,green);text(78,618,'Clean return',21);
  dot([274,610],9,rust);text(295,618,'Lost footing',21);
  line([[520,584],[520,636]],wall,2);
  text(545,619,'The first fit opened 1458 but interrupted support on the opposite flight.',22);
  rect(0,665,1440,810,ink);
  text(48,714,'The generated paths matched all 45 walks in the proposed fit.',34,paper,true);
  text(50,757,'Builder '+loaded.builder.slice(0,8)+'    /    imported routes '+loaded.routes.slice(0,8)+'    /    isolated replay with carts, tree collisions and no people',22,soft);
  text(50,788,'Ordinary 1.32 m/s stroll. These tests cover only the steps and the first bend beyond each junction.',20,soft);
  execFileSync('magick',['miff:-','-strip','PNG24:'+file],{input:raster()});
}

if(process.argv.includes('--replay'))drawReplay();else drawPlan();
