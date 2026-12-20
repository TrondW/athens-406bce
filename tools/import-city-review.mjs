// Archive a downloaded review once. View names and directories come from the catalog.
import {readFile,writeFile,mkdir,rename,rm,mkdtemp} from 'node:fs/promises';
import {selectLocation,itinerary} from './city-scenes.mjs';
import {frameDigest} from './city-archive.mjs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const records=JSON.parse(await readFile(process.argv[2],'utf8'));
const reports=Array.isArray(records)?records:[records];
if(!reports.length)throw Error('Empty series');
if(reports.some(r=>r.scene!==reports[0].scene)){
  // Targeted retests may skip unchanged locations, but cannot go
  // backwards or archive the same location twice.
  const [first,...also]=reports.map(r=>r.scene);
  itinerary(first,first,also);
  if(reports.some(r=>r.round!==reports[0].round))
    throw Error('Unexpected survey order');
}else if(reports.length>5)throw Error('Invalid series');
// Validate each view against the current catalog before writing anything.
// A long survey can outlive a catalog change. With --earlier-catalog only,
// allow an ordered subset. The gate will still report each absent view.
const earlier=process.argv.slice(3).includes('--earlier-catalog');
for(const report of reports){
  const {views}=selectLocation(report.scene);
  const available=new Set(report.frames.map(f=>f.id));
  const expected=earlier?views.filter(v=>available.has(v.id)):views;
  if(!expected.length||expected.length!==report.frames.length||
      expected.some((v,i)=>v.id!==report.frames[i].id))
    throw Error('Review cameras changed for '+report.scene);
  if(typeof report.round!=='string'||!/^[a-z0-9-]{1,38}$/.test(report.round)||
     report.width!==1440||report.height!==810)throw Error('Invalid review');
  for(const frame of report.frames){
    if(!frame.data.startsWith('data:image/jpeg;base64,'))throw Error('Unexpected view');
    try{frame.sha256=frameDigest(Buffer.from(frame.data.split(',')[1],'base64'))}
    catch(error){throw Error(report.scene+'/'+frame.id+' · '+error.message)}
  }
}
for(const report of reports)await archive(report);

async function archive(report){
  const scene=selectLocation(report.scene), round=report.round;
  const archiveName=report.scout?'city-scout':'city-review';
  const base=fileURLToPath(new URL('../out/'+archiveName+'/'+scene.id+'/',import.meta.url));
  await mkdir(base,{recursive:true});
  const temp=await mkdtemp(join(base,'.staging-'));
  try{
    for(const frame of report.frames){
      const bytes=Buffer.from(frame.data.split(',')[1],'base64');
      await writeFile(join(temp,frame.id+'.jpg'),bytes);
      delete frame.data;
      console.log(frame.id,frame.hour,frame.fps?.toFixed(1)??'reference',frame.p95?.toFixed(1),frame.post?'post':'fallback');
    }
    await writeFile(join(temp,'capture.json'),JSON.stringify(report,null,2)+'\n');
    await rename(temp,join(base,round));
    if (report.visit) {
      const {damon,myrto,outbound,inbound,passed,footsteps}=report.visit;
      console.log({passed,damon,myrto,steps:footsteps.length});
      for(const leg of [outbound,inbound]) console.log(leg.key,leg.displacement.toFixed(2)+'m',leg.fps.toFixed(1)+'fps',leg.p95.toFixed(1)+'ms p95',leg.worst.toFixed(1)+'ms max');
    }
    if (report.walk) {
      const {entered,returned,approach,retreat,passed}=report.walk;
      console.log({entered,returned,passed});
      for(const leg of [approach,retreat,report.walk.turn].filter(Boolean)) console.log(leg.key,leg.displacement.toFixed(2)+'m',leg.fps.toFixed(1)+'fps',leg.p95.toFixed(1)+'ms p95',leg.worst.toFixed(1)+'ms max');
    }
    console.log(join(base,round),report.errors,report.failedResources);
  } finally {await rm(temp,{recursive:true,force:true});}
}
