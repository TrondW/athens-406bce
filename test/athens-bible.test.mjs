import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {atlasRecord,renderBoard} from '../docs/coordination/board.mjs';
import {definitions,desk} from '../tools/athens-board.mjs';
import {current} from '../tools/reconstruct.mjs';
import {record} from './support/evidence.mjs';

// The journal adds the retired tasks. It is not in every checkout.
const rows=definitions(current(),record(desk+'events.json')??[]);
const atlas=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8');
const data=JSON.parse(atlas.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
const ids=new Set(data.finds.map(f=>f.id));
const html=renderBoard(rows);

test('board references open the historical bible offline and on the shared local server',()=>{
  const href=html.match(/<nav aria-label="Project references">[\s\S]*?href="([^"]+#bible)"[^>]*>Historical bible/)[1];
  for(const base of ['file:///tmp/athens/', 'http://localhost:8080/']){
    const board=new URL('docs/coordination/Board.html#roads-f085%2Fplan',base);
    assert.equal(new URL(href,board).href,base+'docs/Reconstruction.html#bible');
  }
  assert.match(atlas,/<dialog id="book"/);
  assert.match(atlas,/anchor\s*===\s*['"]bible['"]\)\s*\$\(['"]openBook['"]\)\.click\(\)/);
  assert.ok(data.rules.length && data.exclusions.excluded_monuments.length && data.controlPoints.length && data.terrain);
  const ui=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(()=>new Script(ui));
  assert.match(ui,/reference\('Historical bible', 'bible'\)/);
});

test('each excavation stage links to its own parent record and each linked monument exists',()=>{
  for(const row of rows) {
    const site=atlasRecord(row);
    if(row.queue==='archaeology') assert.equal(site,row.id.split('/')[0]);
    if(site) assert.ok(ids.has(site),row.id+' -> '+site);
  }
  const site=id=>atlasRecord(rows.find(row=>row.id===id));
  assert.equal(site('roads-f085/plan'),'roads-f085');
  assert.equal(site('scene-parthenon'),'monument-parthenon');
  assert.equal(site('scene-olympieion'),'monument-olympieion_unfinished');
  assert.equal(site('scene-market'),null);
  assert.equal(site('coordination'),null);
});

test('atlas startup resolves the board hash and renders each evidence section',()=>{
  // Exercise the atlas handlers with their real data, without booting the interactive map.
  const nodes=new Map();
  const document={getElementById(id){
    if (!nodes.has(id)) nodes.set(id,{
      textContent:id==='data'?JSON.stringify(data):'',
      setAttribute(k,v){this[k]=v},addEventListener(){},
      click(){this.onclick()},showModal(){this.open=true}
    });
    return nodes.get(id);
  }};
  const start=atlas.indexOf('const $=id=>document.getElementById(id)');
  const end=atlas.indexOf('const phases=',start);
  assert.ok(start>0&&end>start);
  const init=atlas.match(/const anchor=location\.hash\.slice\(1\);/)[0];
  const open=atlas.match(/if\(anchor==='bible'\)[^;]+;/)[0];
  const location=new URL(html.match(/href="([^"]+#bible)"/)[1],'http://localhost:8080/docs/coordination/Board.html');
  new Script(atlas.slice(start,end)+init+open).runInNewContext({document,location},{timeout:5000});
  assert.equal(nodes.get('book').open,true);
  assert.equal(nodes.get('standards')['aria-current'],'true');
  const body=nodes.get('bookBody');
  assert.equal(body.innerHTML.match(/<h3>/g).length,data.rules.length);
  for(const [section,tag,expected] of [['reserved',/<details>/g,data.exclusions.excluded_monuments.length],
    ['ground',/Modern radar surface/g,1],['ties',/data-id=/g,data.controlPoints.length]]){
    nodes.get(section).click();
    assert.equal(nodes.get(section)['aria-current'],'true');
    assert.equal(body.innerHTML.match(tag)?.length,expected);
  }
});
