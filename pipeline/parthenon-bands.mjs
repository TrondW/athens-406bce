// The runtime architrave, paint and metopes for both offline renderers.
// Material names stand in for WebGPU nodes during headless export.
import {readFileSync} from 'node:fs';
import {Group,MeshBasicMaterial} from 'three';
import {parthenon as p,plan} from '../src/arch/parthenon.js';
import {readFigures} from '../src/arch/parthenon-relief.js';
import {addDoricPolychromyBands} from '../src/world/athens_monuments.js';

export function reliefFigures(){
  return readFigures(readFileSync(new URL('../src/data/parthenon-relief.bin',import.meta.url)));
}
export function parthenonBands(figures=reliefFigures()){
  const labels={stoaBlue:'blue',stoaRed:'madder',eggAndDart:'ochre',weatheredGilt:'gold',
    parian:'parian',pentelic:'marble',gold:'gold',bronze:'bronze'};
  const materials=Object.fromEntries(Object.entries(labels).map(([key,name])=>
    [key,Object.assign(new MeshBasicMaterial(),{name})]));
  const group=new Group();
  addDoricPolychromyBands(group,p.W,p.L,p.colH,p.front,p.side,p.pitch,{materials,figures,emblems:false,outer:plan.outer});
  group.updateMatrixWorld(true);
  return group;
}
