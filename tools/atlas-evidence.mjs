// Reproduce the maps for a dated research report on macOS with ImageMagick.
// Run with markers, records, lanes, services, grain, bridges, tripods, east-bank, displays, carrying, crank, supply, merchants or light and a new PNG path per revision.
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {servicePath} from './household-routes.mjs';
import {guideTarget} from '../src/ui/research-guide.js';
const [mode,file]=process.argv.slice(2);
if(!file||existsSync(file))throw Error('Supply a new PNG path');
const html=readFileSync('docs/Reconstruction.html','utf8');
const {scene,finds,pathTurns}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
const ink='#183938',paper='#f6f3e9',sage='#dfe8d9',soil='#c5b699',blue='#286c8d',rust='#a6432d',green='#207960';
const commands=['viewbox 0 0 1440 810'];
const cmd=s=>commands.push(s);
function text(x,y,label,size=24,color=ink,serif=false){
  const font=serif?'Supplemental/Georgia.ttf':'Helvetica.ttc';
  cmd("fill "+color+" stroke none font '/System/Library/Fonts/"+font+"' font-size "+size+" text "+[x,y]+" '"+label.replaceAll("'","’")+"'");
}
const rect=(x,z,u,v,color)=>cmd('fill '+color+' stroke none rectangle '+[x,z,u,v]);
const line=(pts,color,width)=>{
  cmd('fill none stroke '+color+' stroke-width '+width+' stroke-linecap round');
  for(let i=1;i<pts.length;i++)cmd('line '+pts[i-1]+' '+pts[i]);
};
const dot=([x,y],r,col)=>cmd('fill '+col+' stroke none circle '+[x,y,x+r,y]);
const poly=(pts,col)=>cmd('fill '+col+' stroke none polygon '+pts.join(' '));
function header(kicker,title,height=810){
  rect(0,0,1440,height,paper);
  text(52,56,'ATHENS     /     SUMMER 406 BCE      +      '+kicker,20,green);
  text(52,120,title,48,ink,true);
  line([[52,148],[1388,148]],'#a3b5a5',2);
}
if(mode==='lanes'){
  const {results}=JSON.parse(readFileSync('docs/coordination/evidence/lane-returns.json','utf8'));
  header('WALKING STUDY     /     MODEL GEOMETRY','The last few metres to a shared lane');
  const sample=results.filter(r=>r.length<5||r.index===9574);
  const clear=t=>!t.stop&&t.finish<=.08&&t.spawn===0&&t.lateral<.08&&!t.air&&!Object.keys(t.contacts).length;
  const counts=results.map(r=>r.trials.filter(clear).length);
  text(53,195,'Landing',23);
  text(214,195,'Length',23);
  text(360,195,'Foot support along the centreline',23);
  text(855,195,'Clean returns',23);
  text(1070,195,'What needs checking',23);
  const labels=['Side of stair','Adjacent stair','Drop at the tread','Terrace edge','Climb on return','Basement footprint'];
  for(const [i,r] of sample.entries()){
    const y=249+i*69;
    rect(51,y-31,1388,y+32,i%2?paper:'#e6ebdf');
    text(54,y+8,String(r.index),28,ink,true);
    text(213,y+8,r.offset.toFixed(2)+' m',24);
    const t=r.trials[0],h=t.heights,mid=(Math.max(...h)+Math.min(...h))/2;
    const points=h.map((v,j)=>[362+440*j/(h.length-1),y-38*(v-mid)]);
    line(points,blue,3);
    dot(points[0],4.5,blue);dot(points.at(-1),4.5,blue);
    const n=r.trials.filter(clear).length;
    text(856,y+8,n+' of 3',24,n===3?green:rust);
    text(1071,y+8,labels[i],24);
  }
  text(52,670,'Each line spans its own length, from the landing to shared wear. The vertical scale is constant at 38 pixels per metre.',22);
  rect(0,699,1440,810,ink);
  text(52,747,counts.filter(n=>n===3).length+' of '+results.length+' approaches passed all three walks.',31,paper,true);
  text(52,784,'Stairs and basement reservations still need inspection. No new route was added.',23,sage);
}else if(mode==='records'){
  const points=finds.filter(f=>f.marker);
  const scale=.25;
  const xy=([x,z])=>[425+scale*x,476+scale*(z+85)];
  const shown=points.filter(({marker:{point}})=>{
    const [x,y]=xy(point);return x>58&&x<788&&y>187&&y<717;
  });
  const categories=[
    ['gazetteer','Published localities',green],['fitted','Fits to published plans',blue],
    ['area','Approximate search areas','#bc7a22'],['model','Model hypotheses',rust]
  ];
  rect(0,0,1440,810,paper);rect(50,178,796,725,'#e8eadf');
  for(const r of scene.roads)line(r.pts.map(xy),'#fefdf8',3);
  for(const r of scene.streams)line(r.pts.map(xy),'#a3c2cc',3);
  for(const p of scene.walls)line(p.map(xy),'#819083',3);
  for(const [key,,color] of [...categories].reverse()){
    for(const {marker:m} of shown)if(m.precision===key){
      const p=xy(m.point);
      dot(p,5.5,'#fefdf8');dot(p,4.3,color);
    }
  }
  rect(0,148,49,810,paper);rect(797,148,1440,810,paper);rect(0,726,1440,810,paper);
  header('RESEARCH ATLAS     /     LOCATION EVIDENCE','What a marker can tell us',177);
  text(841,223,points.length+' mapped records',36,ink,true);
  text(842,266,'All regions, including the harbours',24);
  for(const [i,[key,title,col]] of categories.entries()){
    const y=344+59*i;
    dot([854,y-9],10,col);
    text(883,y,title,25);
    text(1310,y,String(points.filter(f=>f.marker.precision===key).length),27,col);
  }
  line([[842,570],[1388,570]],'#a3b5a5',2);
  text(842,624,(finds.length-points.length)+' records without coordinates',30,ink,true);
  text(842,667,'Searchable, with directions withheld.',24);
  line([[56,768],[181,768]],ink,4);text(195,776,'500 m     /     North up',21);
  text(842,774,'Central detail at left   ·   '+shown.length+' reference points',21,green);
}else if(mode==='markers'){
  header('RESEARCH ATLAS','Where the guide leads');
  const rows=[
    ['circuit-acharnian','Acharnian Gate  ·  city',false],
    ['circuit-acharnian','Acharnian Gate  ·  wall study',true],
    ['monument-asclepieion','Asklepieion  ·  both modes',false],
    ['harbour-zea','Zea  ·  both modes',false]
  ];
  const m=1.49;
  for(const [i,[id,name,survey]] of rows.entries()){
    const f=finds.find(s=>s.id===id),a=f.marker,y=225+i*119;
    const p=guideTarget({id,name:f.name,type:'athens-pin',point:a.scene,reference:a.point,
      fit:f.fit,basis:a.precision==='area'?'Approximate search area':'Published locality',
      viewpoint:f.kind==='harbour',uncertainty:a.uncertainty},survey);
    const d=Math.hypot(p.x-a.point[0],p.z-a.point[1]);
    text(52,y-16,name,28,ink,true);
    text(52,y+24,p.basis,22);
    const u=746+d*m;
    line([[746,y],[746+m*400,y]],'#dadbd1',3);
    line([[746,y],[u,y]],rust,6);
    dot([746,y],11,green);dot([u,y],d?9:5,d?rust:paper);
    text(u-5,y-24,d.toFixed(1)+' m',22,d?rust:green);
  }
  for(let i=0;i<=400;i+=100)text(740+i*m,671,String(i),20);
  text(52,673,'Separation from the map reference in metres',23,green);
  rect(0,709,1440,810,ink);
  text(52,751,'Outside 406 BCE   /   roads-f029                         Date uncertain   /   roads-f020',25,paper);
  text(52,786,'Guide labels and model distances  ·  Search radii are interpretive. The chart does not measure archaeological error.',20,sage);
}else if(mode==='services'){
  header('DAILY LIFE     /     INNER KERAMEIKOS','A baker’s way to grain and water');
  const {parcels,network}=scene.life,i=parcels.findIndex(p=>p[0]==='lot--6294--7630');
  const route=k=>servicePath(network,i,k),grain=route(2),water=route(0);
  const all=grain.concat(water);
  const X=all.map(p=>p[0]),Z=all.map(p=>p[1]);
  const x0=(Math.min(...X)+Math.max(...X))/2,z0=(Math.min(...Z)+Math.max(...Z))/2;
  const scale=Math.min(720/(Math.max(...X)-Math.min(...X)+32),516/(Math.max(...Z)-Math.min(...Z)+32));
  const pt=([x,z])=>[414+(x-x0)*scale,458+(z-z0)*scale];
  const near=([x,z])=>Math.abs(x-x0)<500/scale&&Math.abs(z-z0)<380/scale;
  rect(50,179,780,742,sage);
  for(const r of scene.roads)if(r.pts.some(near))line(r.pts.map(pt),'#fffefa',scale*(r.width??4));
  for(const [x,z,w,d,ry] of scene.houses){
    if(!near([x,z]))continue;
    const c=Math.cos(ry),s=Math.sin(ry);
    poly([[-w,-d],[-w,d],[w,d],[w,-d]].map(([u,v])=>pt([x+c*u+s*v,z-s*u+c*v])),soil);
  }
  for(const {pts,width} of scene.paths)if(pts.some(near))line(pts.map(pt),'#fffefa',width*scale);
  for(const [p,c,w] of [[grain,rust,10],[water,blue,5]]){
    line(p.map(pt),c,w);
    dot(pt(p.at(-1)),14,paper);dot(pt(p.at(-1)),10,c);
  }
  dot(pt(grain[0]),16,paper);dot(pt(grain[0]),12,ink);
  rect(0,0,1440,147,paper);
  rect(0,148,1440,178,paper);rect(0,149,49,810,paper);
  rect(781,149,1440,810,paper);rect(0,743,1440,810,paper);
  text(52,56,'ATHENS     /     SUMMER 406 BCE      +      DAILY LIFE     /     INNER KERAMEIKOS',20,green);
  text(52,120,'A baker’s way to grain and water',48,ink,true);
  const caption=(y,c,title,sub)=>{
    dot([850,y-9],10,c);text(879,y,title,29,ink,true);text(879,y+36,sub,22);
  };
  const trip=k=>parcels[i][14][k][1]+' m from the bakery landing';
  caption(229,ink,'The street bakery','A modeled '+parcels[i][3]+' m² plot with an oven');
  caption(353,blue,'Water court',trip(0));
  caption(478,rust,'Grain seller',trip(2));
  text(839,602,'Both routes share a narrow approach.',25);
  text(839,640,'A stall blocked the way before it moved',24);
  text(839,675,'along the street to clear the footpath.',24);
  line([[54,770],[54+20*scale,770]],ink,4);text(66+20*scale,778,'20 m      /      North up',20);
  text(835,778,'Inferred uses and routes  ·  Distances are one way',20,green);
}else if(mode==='grain'){
  rect(0,0,1440,810,paper);
  const {parcels,network}=scene.life;
  const i=parcels.findIndex(p=>p[0]==='lot-4708--2268');
  const [j,m]=parcels[i][14][2],path=servicePath(network,i,2);
  const customer=parcels[i][0],seller=parcels[j][0],old='lot-4456--2207';
  const xy=([x,z])=>[410+(x-458)*12,452+(z+231)*12];
  const blocks=scene.houses.map((h,k)=>[h,parcels[k]]);
  rect(50,178,765,729,sage);
  for(const {pts,width} of scene.paths){
    for(let t=1;t<pts.length;t++)if([pts[t-1],pts[t]].every(p=>{
      const [a,b]=xy(p);return a>56&&a<760&&b>184&&b<724;
    }))line([xy(pts[t-1]),xy(pts[t])],'#fffefa',width*12);
  }
  for(const [[x,z,w,d,ry],[id]] of blocks){
    if(Math.abs(x-458)>37||Math.abs(z+231)>29)continue;
    const c=Math.cos(ry),s=Math.sin(ry);
    poly([[-w,-d],[-w,d],[w,d],[w,-d]].map(([u,v])=>xy([x+c*u+s*v,z-s*u+c*v])),
      id===seller?green:id===customer?blue:id===old?rust:soil);
  }
  rect(0,149,49,809,paper);rect(766,148,1440,809,paper);rect(0,730,1440,810,paper);
  header('KYDATHENAION     /     DAILY LIFE','A grain errand needs a public entrance',177);
  line(path.map(xy),ink,7);
  dot(xy(path[0]),12,blue);dot(xy(path.at(-1)),12,green);
  dot(xy([445.25,-214]),11,rust);
  for(const [y,col,name,explain] of [[237,green,'Grain seller',m+' m from the customer to a front landing'],
      [399,blue,'Customer','Leather workshop on the same street'],
      [561,rust,'Former grain pitch','The rear path ends behind the building.']]){
    dot([832,y-8],10,col);text(862,y,name,32,ink,true);
    text(832,y+45,explain,24);
  }
  text(832,645,'Textile work is now proposed here.',24);
  line([[56,770],[176,770]],ink,4);
  text(195,778,'10 m     /     North up',21);
  text(832,778,'Inferred uses and footprints  ·  Model route',21,green);
}else if(mode==='tripods'){
  const {HERO_ENTERABLE_BUILDINGS}=await import('../src/streaming/hero-buildings.js');
  const {tripodsObstacles}=await import('../src/living/market-stock.js');
  const {parcels,network}=scene.life;
  const route=id=>servicePath(network,parcels.findIndex(p=>p[0]===id),0);
  const north=route('lot-2800-432'),south=route('lot-2436-634');
  const xy=([x,z])=>[53+(x-203)*16,179+(z-44)*16];
  const here=([x,z])=>x>201&&x<255&&z>39&&z<84;
  rect(0,0,1440,810,paper);rect(50,179,820,730,sage);
  for(const {id,pts,width} of scene.roads)if(['peripatos','street_of_tripods'].includes(id)){
    for(let i=1;i<pts.length;i++)if(here(pts[i-1])||here(pts[i]))
      line([xy(pts[i-1]),xy(pts[i])],'#fffefa',16*width);
  }
  function box(x,z,w,d,yaw,col){
    if(!here([x,z]))return;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    poly([[-w,-d],[-w,d],[w,d],[w,-d]].map(([u,v])=>xy([x+c*u+s*v,z-s*u+c*v])),col);
  }
  for(const h of scene.houses)box(...h.slice(0,5),soil);
  for(const {x,z,w,d,rotY} of HERO_ENTERABLE_BUILDINGS)box(x,z,w/2,d/2,rotY,soil);
  tripodsObstacles({
    addOBB:b=>box(b.cx,b.cz,b.halfW,b.halfD,b.rotY,b.tag==='prop:pack-donkey'?rust:'#97836b'),
    addCylinder:b=>{if(here([b.cx,b.cz]))dot(xy([b.cx,b.cz]),16*b.radius,'#97836b')},
  },()=>0);
  const shared=north.findIndex(([x,z])=>x===218&&z===62);
  const branch=south.findIndex(([x,z])=>x===218&&z===62);
  line(north.slice(6,shared+1).map(xy),green,7);
  line(south.slice(0,branch+1).map(xy),blue,7);
  line(north.slice(shared,shared+5).map(xy),ink,8);
  for(const [p,c] of [[north[shared],ink],[south[0],blue],[north[8],green]]){
    dot(xy(p),13,paper);dot(xy(p),9,c);
  }
  rect(0,148,49,809,paper);rect(821,148,1440,809,paper);rect(0,731,1440,810,paper);
  header('KYDATHENAION     /     SUMMER MARKET','Seven plots regain a route to the city',178);
  for(const [y,c,name,copy] of [
    [233,green,'Four northern households','The path skirts the loaded donkey.'],
    [365,blue,'Three southern plots','A shrine and two homes share a lane.'],
    [497,ink,'Down to the ring road','Both walks use the existing stone landing.'],
    [629,rust,'Loading bay','The pack animal stays in position.']
  ]){
    dot([865,y-8],10,c);text(894,y,name,31,ink,true);text(865,y+43,copy,23);
  }
  line([[55,770],[215,770]],ink,4);
  text(234,778,'10 m     /     North up',21);
  text(864,778,'Model study   ·   Two sample water walks',21,green);
}else if(mode==='bridges'){
  header('SERVICE WALKS     /     ERIDANOS','Walking around the foot of a bridge');
  const runs=['before-turns','bridge-turns'].map(id=>JSON.parse(readFileSync('docs/coordination/evidence/service-walks-'+id+'.json')));
  const labels=['Bakery to local shrine','Side door to local shrine','Side door to produce seller'];
  for(const [i,n] of [17,22,24].entries()){
    const y=242+i*137,earlier=runs[0][n],now=runs[1][n];
    if(earlier.id!==now.id||earlier.service!==now.service)throw Error('Different journeys');
    text(52,y-5,labels[i],30,ink,true);
    text(52,y+36,earlier.length+' m  to  '+now.length+' m one way',23);
    rect(565,y-28,565+earlier.air*11,y-3,rust);
    text(1220,y-4,earlier.air+' frames',22,rust);
    dot([565,y+33],6,green);
    text(582,y+41,now.air+' frames',22,green);
  }
  text(561,622,'Frames without ground contact at 60 Hz',23);
  rect(0,666,1440,810,ink);
  text(52,720,'27 return trips     /     6 moving carts     /     14.78 km traveled',30,paper,true);
  text(52,773,'Controller replay on inferred paths. A fourth trip still brushed a house once. Human actors were off.',22,sage);
}else if(mode==='east-bank'){
  const {eastRingCrossing:e}=await import('../src/city/agrai.js');
  const records=['before','returns'].map(slug=>JSON.parse(readFileSync('docs/coordination/evidence/east-bank-'+slug+'.json')));
  const [{finished:before},{finished:after,meters}]=records.map(r=>r.at(-1));
  header('ERIDANOS    /    EASTERN CROSSING    /    MODEL STUDY','Reaching the ramp from the riverbank');
  const pt=([x,z])=>[80+(x-52)*19,222+(z+564)*19];
  const bridge=(u,v)=>pt(e.point(u+e.skew*v,v));
  const deck=(u,v)=>[bridge(-e.half,u),bridge(e.half,u),bridge(e.half,v),bridge(-e.half,v)];
  const stream=scene.streams.find(r=>r.pts.some(([x,z])=>Math.hypot(x-e.x,z-e.z)<200));
  line(stream.pts.map(pt),'#b4dce0',stream.width*19);
  line([[52,-557.6],[103,-547.4]].map(pt),'#ded7c7',72);
  poly(deck(-7.9,-3.4),soil);poly(deck(-3.4,3.4),'#a18a6d');
  for(const u of [-e.half,e.half])line([bridge(u,-7.9),bridge(u,3.4)],'#886e4e',3);
  const {parcels,network}=scene.life;
  const route=servicePath(network,parcels.findIndex(p=>p[0]==='lot-296--6945'),0);
  const k=route.findIndex(p=>p[0]===75&&p[1]===-562);
  if(k<0||route[k+1][0]!==63.569315)throw Error('Recheck east ramp route');
  const original=[route[k],[69.5,-556]].map(pt);
  const good=route.slice(k,k+3).map(pt);
  line(original,rust,7);line(good,green,8);
  line([good.at(-1),bridge(0,3.4)],blue,4);
  for(const p of good)dot(p,8,green);
  dot(original.at(-1),10,rust);
  rect(0,0,42,661,paper);rect(808,152,1440,682,paper);
  text(58,204,'NORTH UP    /    PLAN IN METRES',18,green);
  text(535,249,'Shared lane',21);
  text(190,283,'Turn below the toe',21,green);
  text(65,421,'Join',21,green);
  line([[427,365],[490,329]],rust,2);text(499,331,'High edge',22,rust);
  text(78,566,'Eridanos',23,blue,true);
  line([[82,618],[177,618]],ink,3);text(192,625,'5 m',20);
  text(855,206,'Round trips completed',28,ink,true);
  for(const [i,n] of [before,after].entries()){
    const y=268+i*88;
    text(855,y,i?'Revised walk':'Earlier walk',22);
    text(1264,y,n+' / 24',25,i?green:rust);
    rect(855,y+14,1358,y+34,sage);
    rect(855,y+14,855+503*n/24,y+34,i?green:rust);
  }
  text(855,469,'The old line met the side of the ramp',23);
  text(855,502,'about 0.91 m above the bank. The new',23);
  text(855,535,'walk reaches the road below the slope.',23);
  text(855,609,(meters/1000).toFixed(2)+' km    /    Six carts    /    People off',23,green);
  rect(0,659,1440,810,ink);
  text(52,717,'Four plots     ·     Water, worship, grain, bread, produce and work',30,paper,true);
  text(52,767,'Controller replay at 60 Hz. Green marks the approach and blue the street axis. The bridge and walks are inferred.',21,sage);
}else if(mode==='carrying'){
  header('WATER CARRIAGE    /    KYDATHENAION    /    MODEL STUDY','The walk to water and the last metre');
  const rows=JSON.parse(readFileSync('docs/coordination/evidence/water-journey.json','utf8'));
  const {study:w,outside,inside}=rows[1];
  const {parcels,network}=scene.life;
  const start=parcels.findIndex(p=>p[0]===w.washId);
  const points=[...outside,...servicePath(network,start,0),...inside];
  const pt=([x,z])=>[122+(x-212)*5.25,225+(z-160)*5.25];
  const plot=(x,z,dx,dz,rot,col)=>{
    const c=Math.cos(rot),s=Math.sin(rot);
    poly([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>pt([x+c*u*dx/2+s*v*dz/2,z-s*u*dx/2+c*v*dz/2])),col);
  };
  for(const [x,z,w,d,rot] of scene.houses)if(x>206&&x<275&&z>154&&z<227)plot(x,z,2*w,2*d,rot,sage);
  line(points.map(pt),blue,5);
  dot(pt(points[0]),8,green);dot(pt(points.at(-1)),8,blue);
  text(258,252,'Well',25,blue,true);
  text(52,562,'Home',25,green,true);
  line([[54,641],[159,641]],ink,3);text(172,647,'20 m   /   North up',20);
  line([[520,189],[520,637]],'#a3b5a5',2);
  text(560,208,'Clearance at the well',30,ink,true);
  text(560,249,'The proposed jar fits the opening.',22);
  text(560,277,'The model has no working shaft.',22);
  const y=a=>596-166*(a-w.floor);
  const lip=y(w.lip),axle=y(w.axle);
  rect(568,596,975,624,soil);
  rect(620,lip,663,596,soil);rect(865,lip,908,596,soil);
  rect(663,y(w.water),865,596,blue);
  rect(616,axle-17,910,axle,ink);
  rect(763,axle,765,lip-8,ink);
  rect(764-w.radius*166,lip-8-w.height*166,764+w.radius*166,lip-8,rust);
  for(const [h,label,col] of [[axle,'Axle stop',ink],[lip-35,'368 mm jar envelope',rust],[lip+7,'Rim',ink],[y(w.water)+3,'88 mm above the base',blue]]){
    line([[922,h],[990,h]],col,1.5);text(1006,h+7,label,22,col);
  }
  text(1007,635,'Height to scale',19,ink);
  rect(0,672,1440,810,ink);
  text(52,727,'Eight starts    ·    Two tested widths    ·    Sixteen returns',29,paper,true);
  text(52,774,'People off. The wider trial reserves 1.04 m for a carrier. No filling, lifting or entry into the closed house is simulated.',22,sage);
}else if(mode==='displays'){
  header('MAP CHECK    /    EASTERN ERIDANOS    /    INFERRED PATH','One approach on both maps');
  const {eastRingCrossing:e}=await import('../src/city/agrai.js');
  const old=scene.paths[606].pts.slice(-2),walk=pathTurns[606].slice(-3);
  for(const [i,pts] of [old,walk].entries()){
    const a=52+689*i,col=i?green:rust;
    text(a,207,i?'Travel map and research atlas':'Earlier drawing and solver record',28,ink,true);
    const pt=([x,z])=>[a+73+(x-55)*22,268+(z+562)*22];
    const bridge=(u,v)=>pt(e.point(u+e.skew*v,v));
    const corners=(lo,hi)=>[bridge(-e.half,lo),bridge(e.half,lo),bridge(e.half,hi),bridge(-e.half,hi)];
    poly(corners(-7.9,-3.4),soil);
    poly(corners(-3.4,-1),'#978366');
    line([bridge(0,-10),bridge(0,-1)],blue,4);
    line(pts.map(pt),col,9);
    for(const p of pts)dot(pt(p),9,col);
    text(a+2,551,i?'Join the street at its lower end':'Path ends on the raised side',25,col);
    text(a+2,596,i?'The new turn clears the toe by 0.95 m.':'The ramp here is 0.91 m above the bank.',21,ink);
    line([[a+1,642],[a+111,642]],ink,3);
    text(a+126,650,'5 m    /    North up',19);
  }
  rect(0,682,1440,810,ink);
  text(52,740,'One changed line    ·    506 mapped records    ·    37 without a location',29,paper,true);
  text(52,780,'The atlas retains the original solver line for audit. The map correction changes no research coordinates or walking distances.',21,sage);
}else if(mode==='merchants'){
  const read=name=>JSON.parse(readFileSync('docs/coordination/evidence/grain-doors'+name+'.json')).slice(2);
  const before=read(''),after=read('-split');
  header('MERCHANT FRONTS   /   COLLISION STUDY   /   683 FITTED BUILDINGS','The upper floor blocked the steps below');
  text(52,206,'Street section through a closed shop',28,ink,true);
  // Z and Y are template metres. Grey is the upper safety volume,
  // including the awning braces below the upper deck.
  const x=z=>Math.round(201+130*(z-5.1)),y=h=>Math.round(634-h*88);
  rect(54,y(4.5),x(6.15),y(2.60),'#d9e2d5');
  rect(54,y(4.5),x(6.15),y(4.4),ink);
  rect(54,y(4.4),x(5.1),y(.60),soil);
  rect(x(5.1),y(3),x(5.215),y(.72),ink);
  rect(x(5.32),y(2.60),x(6.15),y(.42),'#edcfb9');
  line([[x(6.15),y(4.4)],[x(6.15),y(.42)]],rust,3);
  line([[x(5.32),y(2.60)],[x(5.32),y(.42)]],green,4);
  line([[54,y(.42)],[606,y(.42)]],ink,2);
  for(const [h,z,msg] of [[4.4,6.15,'Upper wall'],[3.25,6.15,'Earlier limit'],[2.60,6.15,'Brace allowance'],[1.35,5.32,'New street limit']]){
    line([[x(z),y(h)],[386,y(h)]],ink,1);
    text(400,y(h)+6,msg,21);
  }
  text(52,643,'Schematic section. The door stays closed.',20);
  text(679,206,'Clean returns at the same targets',28,ink,true);
  const metrics=rows=>rows.filter(r=>r.clean).length+' / '+rows.length;
  text(679,267,'Target',22);text(1110,267,'Earlier',22);text(1264,267,'Revised',22);
  for(const [i,[label,id,goal]] of [['South Kollytos upper step',9070,'landing'],['Peripatos upper step',7428,'landing'],['Peripatos display',7428,'board'],['Eastern Koile upper step',6477,'landing'],['Eastern Koile display',6477,'board'],['Western Koile upper step',7797,'landing']].entries()){
    const test=r=>r.to.id===id&&r.goal===goal,h=319+i*49;
    text(679,h,label,22);
    for(const [j,runs] of [before,after].entries()){
      const matches=runs.filter(test);
      text(j?1264:1110,h,metrics(matches),23,matches.every(r=>r.clean)?green:rust);
    }
  }
  line([[679,586],[1388,586]],'#a3b5a5',1);
  text(679,639,'Additional turns at the stair foot',22);
  text(1264,639,metrics(after.filter(r=>r.goal==='foot')),23,green);
  rect(0,676,1440,810,ink);
  text(52,730,'Both displays are reachable. Seven attempts stop at two closed doors.',30,paper,true);
  text(52,776,'The household entrances, shops and lanes stayed in place. Tests used a single walker and six moving carts.',22,sage);
}else if(mode==='supply'){
  const {entries,vendors}=JSON.parse(readFileSync('docs/coordination/evidence/grain-alternatives.json'));
  const {groups}=JSON.parse(readFileSync('docs/coordination/evidence/service-alternatives.json'));
  const g=groups[2],where=([x,z])=>[548+x*.65,194+z*.65];
  header('KOLLYTOS    /    MODELED GRAIN ROUTES    /    ONE SELLER UNAVAILABLE','Who has the longest detour to buy grain?');
  const inMap=([x,y])=>x>54&&x<893&&y>181&&y<636;
  rect(52,179,895,638,'#eae8de');
  for(const h of scene.houses){
    const p=where(h);
    if(inMap(p))dot(p,1.5,'#d4d1c7');
  }
  for(const r of scene.roads)for(let i=1;i<r.pts.length;i++){
    const a=where(r.pts[i-1]),b=where(r.pts[i]);
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/5);
    const path=Array.from({length:n+1},(_,j)=>a.map((v,k)=>v+(b[k]-v)*j/n)).filter(inMap);
    if(path.length>1)line(path,'#c0bcad',2);
  }
  for(const [,,,x,z,old,now,extra] of entries){
    if(now===null||now-old!==extra||extra<0)throw Error('Missing or inconsistent alternative');
    const p=where([x,z]);
    if(!inMap(p))throw Error('Plot outside map');
    dot(p,extra>500?3.4:2.8,extra>500?rust:green);
  }
  for(const {id} of vendors){
    const i=scene.life.parcels.findIndex(r=>r[0]===id);
    const [x,y]=where(scene.houses[i]);
    if(id===g.removed){
      dot([x,y],12,paper);
      for(const d of [-8,8])line([[x-8,y-d],[x+8,y+d]],ink,4);
    }else{
      dot([x,y],10,paper);dot([x,y],7,blue);
      const n=g.destinations.find(d=>d.id===id).starts;
      rect(x+11,y-15,x+56,y+12,paper);text(x+14,y+6,String(n),19,ink);
    }
  }
  line([[77,610],[207,610]],ink,3);text(77,598,'200 m',19);
  text(77,566,'North up',18);
  text(930,212,'One seller serves as the',30,ink,true);
  text(930,250,'first choice for 700 plots',30,ink,true);
  text(930,305,'Added distance each way',23);
  for(const [i,[color,label,count]] of [[green,'Up to 500 m',g.starts-g.over500],[rust,'Over 500 m',g.over500]].entries()){
    const y=347+i*46;
    dot([940,y-6],6,color);text(962,y,label,22);text(1300,y,String(count),23,color);
  }
  line([[930,420],[1388,420]],'#b2bfb5',1);
  text(930,466,'×',31);text(962,465,'Unavailable seller',22);
  dot([940,503],7,blue);text(962,510,'Alternative sellers',22);
  text(930,559,'Numbers show how many plots',22);
  text(930,590,'switch to each alternative.',22);
  rect(0,676,1440,810,ink);
  text(52,730,'125 homes would add over a kilometre to a round trip.',30,paper,true);
  text(52,776,'Routes end on the lane outside each plot. Trade volumes, stock and historical addresses remain unknown.',22,sage);
}else if(mode==='crank'){
  header('WATER COURT    /    MODELED WINDLASS    /    SIX RETURN TRIALS','Where can a person stand at the crank?');
  const [,{section},...runs]=JSON.parse(readFileSync('docs/coordination/evidence/crank-station.json'));
  const left=374,right=left+section.gap*557;
  rect(86,263,125,523,soil);
  rect(125,263,right,523,'#e6e3d7');
  rect(right,231,right+38,523,soil);
  rect(125,263,left,287,ink);
  rect(217,219,248,361,ink);
  rect(217,345,left,361,rust);
  line([[left,385],[left,420]],ink,2);
  line([[left,405],[right,405]],ink,2);
  text(472,391,Math.round(section.gap*1000)+' mm in plan',25,ink);
  text(265,327,'Grip',21,rust);
  text(right-12,212,'Curb',21);
  text(124,208,'Plan at the handle side',24);
  text(124,556,'Reference widths',22);
  rect(124,577,124+557*.84,596,green);
  rect(124,614,124+557*1.04,633,blue);
  text(617,594,'840 mm',20,green);text(723,631,'1,040 mm',20,blue);
  text(873,209,'Width',23,ink,true);text(956,209,'Local X',23,ink,true);text(1060,209,'Turn',23,ink,true);text(1180,209,'Contact frames',23,ink,true);
  for(const [i,r] of runs.entries()){
    const y=272+i*61;
    const hits=r.contacts['court:windlass']?.hits??0;
    text(873,y,Math.round(2*r.radius*100)+' cm',19,i<3?green:blue);text(956,y,r.u.toFixed(3),21);
    text(1060,y,r.stopped?'Blocked':hits?'Brush':'Return',21,hits?rust:ink);
    text(1180,y,hits?hits+' at windlass':'0',21,hits?rust:ink);
  }
  line([[884,419],[1371,419]],'#b2bfb5',1);
  rect(0,676,1440,810,ink);
  text(52,730,'The grip and the curb are at different heights.',29,paper,true);
  text(52,776,'The diagram compares horizontal distances. A completed turn cannot establish foot placement or the ability to lift a jar.',22,sage);
}else if(mode==='light'){
  header('LIGHTING     /     PRODUCTION INPUTS','What the three light fields sample');
  for(const [i,id] of ['city','summit','tripods'].entries()){
    const row=JSON.parse(readFileSync('src/data/irradiance/'+id+'.json'));
    const y=242+156*i;
    text(52,y,id==='city'?'City':id==='summit'?'Summit':'Tripods',33,ink,true);
    rect(270,y-24,1310,y+1,sage);rect(270,y-24,270+row.triangles/5300000*1040,y+1,green);
    text(270,y+41,row.triangles.toLocaleString('en-US')+' triangles    /    '+row.texels.toLocaleString('en-US')+' texels    /    '+row.probes.toLocaleString('en-US')+' probes',24);
    text(1020,y+41,'Input   '+row.input.slice(0,16),20,blue);
  }
  rect(0,673,1440,810,ink);
  text(52,726,'768 samples per texel     /     5 diffuse bounces',29,paper,true);
  text(52,774,'Export counts and SHA-256 prefixes. Browser transitions, weather and daylight still need separate visual checks.',22,sage);
}else throw Error('Unknown plot');
execFileSync('magick',['-size','1440x810','mvg:-','-strip','PNG24:'+file],{input:commands.join('\n')+'\n'});
