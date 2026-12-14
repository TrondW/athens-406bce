// Build a separate camera move from a market study with measured supports.
// node pipeline/market-take.mjs surveyed [--check]
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {studyDirectory} from './study-directory.mjs';

const [source,flag]=process.argv.slice(2);
if(!source||!/^[a-z0-9-]{1,34}$/.test(source)||(flag && flag!=='--check'))
  throw Error('Use the name of a measured market study and optionally --check');
const check=flag==='--check';
const root=fileURLToPath(new URL('../',import.meta.url));
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
const input=join(root,'out','market-light',source,'Athens-Market.blend');
if(!existsSync(input))throw Error('Missing packed market study');
const out=studyDirectory(join(root,'out','market-take'),source+(check?'-check':''));
console.log(out);
execFileSync(blender,['-b','--factory-startup','--disable-autoexec',input,
  '--python-exit-code','1','-P',join(root,'pipeline','market_take.py'),'--',out,check?'check':'film'],{stdio:'inherit'});
if(!check){
  for(let i=1;i<=120;i++){
    if(!existsSync(join(out,'frames','market-'+String(i).padStart(4,'0')+'.png')))
      throw Error('Missing frame '+i);
  }
  execFileSync('ffmpeg',['-v','error','-nostdin','-n','-framerate','24','-start_number','1','-i',
    join(out,'frames','market-%04d.png'),'-frames:v','120','-an','-c:v','libx264','-preset','slow',
    '-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',join(out,'Tripods.mp4')],{stdio:'inherit'});
}
