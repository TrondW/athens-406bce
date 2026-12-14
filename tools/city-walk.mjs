// Store an audio walk alongside its timed pass. Recording is a separate
// exercise of the controls. It never supplies a frame rate for the gate.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {basename,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export function inspectTracks(streams){
  const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio');
  if(video?.width!==1440||video.height!==810||video.codec_name!=='h264'||audio?.codec_name!=='aac')
    throw Error('Expected a 1440 × 810 game recording with H.264 picture and AAC audio');
  const start=Number(video.start_time)-Number(audio.start_time);
  const end=start+Number(video.duration)-Number(audio.duration);
  if(!(video.duration>1&&audio.duration>1&&Math.abs(start)<=.1&&Math.abs(end)<=.1))
    throw Error('The picture and sound tracks differ by more than 100 ms or have no usable timestamps');
  return {seconds:+video.duration,startMs:Math.round(start*1000),endMs:Math.round(end*1000)};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [scene,round,source]=process.argv.slice(2);
  if(!['parthenon','market','copyist'].includes(scene)||!round||!/^[a-z0-9-]{1,38}$/.test(round)||!source)
    throw Error('Supply a location, archived round and source MP4');
  const folder=fileURLToPath(new URL('../out/city-review/'+scene+'/'+round+'/',import.meta.url));
  const pass=JSON.parse(readFileSync(join(folder,'capture.json')));
  const expected='athens-'+scene+'-'+round+'.mp4';
  if(pass.scene!==scene||pass.round!==round||!pass.visible||pass.errors?.length||pass.failedResources?.length)
    throw Error('Check the visibility, errors or identity of the matching capture');
  // A series only records the final visit. Check its original archive
  // before associating a video with one of its numbered rounds.
  if(basename(source)!==expected){
    const series=round.replace(/-\d+$/,'');
    if(basename(source)!=='athens-'+scene+'-'+series+'.mp4')throw Error('Unexpected video name');
    const records=JSON.parse(readFileSync(source.slice(0,-4)+'.json'));
    if(!Array.isArray(records)||records.at(-1)?.round!==round||records.at(-1)?.date!==pass.date)
      throw Error('Walk must match the last visit in the series');
  }
  const out=join(folder,'Walk-Audio.mp4');
  const inspect=path=>inspectTracks(JSON.parse(execFileSync('ffprobe',
    ['-v','error','-of','json','-show_streams',path],{encoding:'utf8'})).streams);
  const timing=inspect(source);
  if(existsSync(out))throw Error('A walk already exists for '+round);
  execFileSync('ffmpeg',['-nostdin','-v','error','-n','-i',source,'-map','0:v:0','-map','0:a:0',
    '-c','copy','-movflags','+faststart',out]);
  console.log(out,timing,inspect(out));
}
