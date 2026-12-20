// Render from the packed file in a fresh Blender process. Keep the two
// processes sequential so construction and rendering don't compete for RAM.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url));
const blender=process.env.BLENDER || (process.platform==='darwin'?
  '/Applications/Blender.app/Contents/MacOS/Blender':'blender');
const options={cwd:root,stdio:'inherit'};
const round=process.argv[2]??'portico';
if(!/^[a-z0-9-]{1,38}$/.test(round))throw Error('Provide the name of an archived camera round');
const record=JSON.parse(readFileSync(root+'out/city-review/parthenon/'+round+'/capture.json'));
if(record.scene!=='parthenon'||record.round!==round||!record.visible||record.frames.length!==11)
  throw Error('Supply a complete Parthenon capture');
execFileSync(process.execPath,['pipeline/parthenon.mjs',round],options);
const args=['-b','--factory-startup','--disable-autoexec','-t','10','--python-exit-code','1'];
execFileSync(blender,[...args,'-P','pipeline/parthenon.py','--','west','2200','44','save','assemble',
  ...(process.argv.includes('--bake')?['bake']:[])],options);
execFileSync(blender,[...args,'out/parthenon/Parthenon.blend','-P','pipeline/sanctuary-probe.py'],options);
execFileSync(blender,[...args,'out/parthenon/Parthenon.blend','-P','pipeline/parthenon-render.py'],options);
execFileSync(blender,[...args,'out/parthenon/Parthenon.blend','-P','pipeline/metope_study.py'],options);

if(process.argv.includes('--tour')){
  execFileSync(blender,[...args,'out/parthenon/Parthenon.blend','-P','pipeline/naos-panoramas.py'],options);
  execFileSync(process.execPath,['tools/sanctuary-tour.mjs'],options);
}
