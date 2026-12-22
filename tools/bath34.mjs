// A transverse plan study only. Integer millimetres, west to east.
// No longitudinal axis, world transform, terrain, drainage or city imports.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const record=JSON.parse(readFileSync(new URL('../docs/coordination/evidence/alleyplan33.json',import.meta.url)));
const width=record.reported.widthEstimate*1000;
if(record.id!=='agora-ne-alley'||!record.trial.outlineOnly||record.trial.worldTransform!==null||
   width!==2200||record.reported.widthIncludesGutter!==null||record.unknown.longitudinalGrade!==null)
  throw Error('Revisit the G–J section after a change to the plan.');
const radius=420; // Walker controller, playerRadius = 0.42 m
const mm=(value,key)=>{
  if(!Number.isSafeInteger(value)||value<0||value>width)throw RangeError(key+' must be whole millimetres from 0 to '+width);
  return value;
};

// Ordered occupants, west first. Each load is a symmetric addition per
// side beyond the controller radius. Each independent drift is bilateral.
// Intervals are projections of a joint feasible region, not independent
// positions. Adjacent centres must remain at least minSpacing apart.
export function section(options={}){
  const {west=0,east=0,drift=100,loads=[0,0]}=options;
  for(const k of Object.keys(options))if(!['west','east','drift','loads'].includes(k))throw Error('Unsupported axis or option '+k);
  mm(west,'west');mm(east,'east');mm(drift,'drift');
  if(west+east>width)throw RangeError('Edge losses overlap');
  if(!Array.isArray(loads)||![1,2].includes(loads.length))throw RangeError('Supply one or two occupants');
  const reach=Array.from(loads,v=>radius+drift+mm(v,'load'));
  const free=width-west-east,required=reach.reduce((sum,r)=>sum+2*r,0);
  const spare=free-required;
  let start=west;
  const centres=spare<0?[]:reach.map(r=>{
    const low=start+r;
    start+=2*r;
    return [low,low+spare];
  });
  return {id:record.id,scope:'Local width only',unit:'mm',width,west,east,drift,reach,
    free,required,spare,centres,minSpacing:reach.length===2?reach[0]+reach[1]:null,
    state:spare>0?'reserve':spare===0?'tangent':'deficit'};
}

export function plot(west=0,east=0){
  const lines=[],green='#a4dfc8',gold='#efba77',cream='#fff3dc',dim='#bad0cf';
  const text=(x,y,s,size=21,color=cream,bold=0,anchor='start')=>
    lines.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+(bold?700:400)+'" text-anchor="'+anchor+'">'+s+'</text>');
  const box=(x,y,w,h,color)=>lines.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>');
  const X=v=>285+v*.32;
  box(0,0,1260,780,'#14282e');
  text(43,50,'ATHENS    /    AREOPAGUS     •     406 BCE     /     LOCAL WIDTH STUDY',19,green,1);
  text(43,110,'Could two people pass between G and J?',41,cream,1);
  text(43,159,'The excavation report estimates 2.20 m. The gutter’s width and whether it lay inside that span remain unknown.',21);
  text(43,212,'G side',22,green,1);
  text(43,243,'Wall and curved gutter',18,dim);
  text(1216,212,'J side',22,green,1,'end');
  text(1216,243,'Edge unresolved',18,dim,0,'end');
  box(X(0),221,X(width)-X(0),2,dim);
  for(const n of [0,550,1100,1650,2200]){
    box(X(n)-1,215,2,14,dim);
    text(X(n),206,(n/1000).toFixed(2)+' m',17,dim,0,'middle');
  }
  text(43,294,'Trial',18,dim,1);
  text(285,294,'Envelope including 100 mm of drift on each side',18,dim);
  text(1216,294,'Balance',18,dim,1,'end');
  for(const [i,[label,loads]] of [
    ['One walker',[0]],['Two walkers',[0,0]],['One carrying a load',[150]],['Passing with a load',[150,0]]
  ].entries()){
    const q=section({west,east,loads}),y=316+i*76;
    text(43,y+28,label,21);
    box(X(0),y,width*.32,40,'#31464c');
    box(X(0),y,west*.32,40,'#9c6454');box(X(width-east),y,east*.32,40,'#9c6454');
    // In a deficit, only show available space, never draw a possible position.
    if(q.spare>=0){
      q.centres.forEach(([lo,hi],j)=>{
        const r=q.reach[j],mid=lo+(hi-lo)*(j+1)/(q.centres.length+1);
        box(X(mid-r),y,2*r*.32,40,'#488581');
        box(X(mid-r+q.drift),y+5,2*(r-q.drift)*.32,30,green);
        box(X(mid)-1,y,2,40,'#14282e');
      });
    }else{
      text(X(1100),y+27,loads.length===2?'No joint position':'No position',19,cream,1,'middle');
    }
    text(1216,y+28,(q.spare>0?'+':'')+q.spare+' mm',22,q.spare>0?green:gold,1,'end');
  }
  text(43,645,'Assumed unusable margins    /    West '+west+' mm    •    East '+east+' mm',23,gold,1);
  text(43,694,'Each player spans 840 mm. The example load adds 150 mm per side. These are tests of modern game controls.',20,dim);
  text(43,733,'Section Ω, 1971, pp. 22–24    /    Shear 1973, pp. 151–152    •    No route, level or outlet inferred.',19,dim);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="780" viewBox="0 0 1260 780" role="img" aria-label="G–J alley local width trials"><g font-family="Arial, sans-serif">'+lines.join('\n')+'</g></svg>';
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [mode='svg',w='0',e='0',...extra]=process.argv.slice(2);
  if(!['svg','json'].includes(mode)||extra.length||![w,e].every(v=>/^\d+$/.test(v)))throw Error('Usage: node tools/bath34.mjs [svg|json] [west-mm] [east-mm]');
  const west=Number(w),east=Number(e);
  console.log(mode==='svg'?plot(west,east):JSON.stringify([[0],[0,0],[150],[150,0]].map(loads=>section({west,east,loads})),null,2));
}
