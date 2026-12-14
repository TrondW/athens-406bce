// node pipeline/house-light.mjs
import {execFileSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {PNG} from 'pngjs';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {houseCharts, sheetSize, gutter} from '../src/city/house-light.js';

const blender = process.env.BLENDER || (process.platform === 'darwin'
  ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender');
const tmp = mkdtempSync(join(tmpdir(), 'athens-walls-'));
try {
  const houses = buildHouseArchetypes();
  const charts = houseCharts(houses);
  const assets = houses.map(h => ['wall','roof','wood','socle','cloth','recess']
    .flatMap(k => h[k] ? [...h[k].attributes.position.array] : []));
  writeFileSync(join(tmp,'input.json'),JSON.stringify({charts,assets,sheetSize,gutter}));
  execFileSync(blender, ['-b','--factory-startup','--disable-autoexec','-t','1',
    '--python-exit-code','1','-P',fileURLToPath(new URL('house-light.py',import.meta.url)),
    '--',tmp], {stdio:'inherit'});
  const data = readFileSync(join(tmp,'visibility.raw'));
  const png = PNG.sync.write({width:sheetSize,height:sheetSize,data},
    {colorType:0,inputColorType:0,inputHasAlpha:false});
  writeFileSync(new URL('../src/data/house-light.png',import.meta.url),png);
  console.log('House wall visibility',charts.length,'charts',png.length,'bytes');
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
