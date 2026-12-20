import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {easternDetails} from '../tools/eastern-studies.mjs';
import {eastDetails} from '../tools/reconstruction-museum.mjs';
import {agoraDetails} from '../tools/reconstruction-details.mjs';

const load=path=>JSON.parse(readFileSync(new URL('../data/'+path,import.meta.url),'utf8'));
const {finds,sources}=load('archaeology/east.json');
const survey=load('survey/east.json');

test('the eastern studies extend the museum plates without changing survey geometry',()=>{
  const plates=Object.entries(easternDetails);
  assert.ok(plates.length>=9);
  assert.equal(new Set(plates.map(([,d])=>d.svg)).size,plates.length);
  for(const [id,d] of plates){
    assert.ok(!eastDetails[id]&&!agoraDetails[id],id);
    const find=finds.find(f=>f.id===id),position=survey.find(f=>f.id===id);
    assert.equal(find.fit,'compatible',id);
    assert.ok(position&&find.sources.every(s=>sources.some(source=>source.id===s)),id);
    assert.ok(!('geometry' in d)&&!('coordinates' in d),id);
    assert.ok(d.svg.startsWith('<svg ')&&d.svg.endsWith('</svg>'));
    assert.ok(d.svg.includes('aria-label="'+d.title+'"'));
    assert.match(d.svg,/Unscaled|Schematic|Scaled outline/);
    assert.doesNotMatch(d.svg,/NaN|undefined|<script|<image|href=|onload=/i);
    assert.match(d.caption,/AGO |Eleftheratou|BCH /);
    const height=Number(d.svg.match(/viewBox="0 0 320 (\d+)"/)[1]);
    for(const [,x,y] of d.svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)){
      assert.ok(+x<=320&&+y<=height,id);
    }
    for(const src of d.sources){
      assert.ok(src.title&&src.locator);
      assert.equal(new URL(src.url).protocol,'https:');
    }
  }
});

test('separate Y contexts do not assign the construction cut diameter to the well mouth',()=>{
  const y=easternDetails['east-y'],well=easternDetails['east-y-well'];
  assert.match(y.caption,/later buildings/);
  assert.match(y.svg,/Low rubble/);
  assert.doesNotMatch(y.svg,/peristyle|banquet|5 × 6/i);
  assert.match(well.svg,/Almost 3 m/);
  assert.match(well.svg,/Diameter unknown/);
  assert.equal((well.svg.match(/<circle[^>]*r="67"/g)??[]).length,1);
  assert.match(well.svg,/Sixth century CE/);
});

test('Round Bath chambers follow the measured floor sequence and identify the disputed draw point',()=>{
  const {svg,sources,caption}=easternDetails['east-bath-cisterns'];
  const levels=[...svg.matchAll(/>(41\.\d\d) m</g)].map(m=>Number(m[1]));
  assert.deepEqual(levels,[41.52,41.67,41.89]);
  assert.equal((levels[2]-levels[0]).toFixed(2),'0.37');
  assert.match(svg,/Z18.*Z21.*Z19/);
  assert.match(svg,/U-turn/);
  assert.doesNotMatch(svg,/Z20|Z22/);
  assert.match(caption,/Z19 for drawing water.*2976 names Z21/);
  assert.ok(sources.some(s=>s.url.includes('publications.dainst.org')&&s.locator.includes('48–49')));
});

test('the METRO-I pipe and its scale bar use the same millimetre scale',()=>{
  const {svg,caption}=easternDetails['east-metro-pipe'];
  const [,width,height]=svg.match(/<rect x="34" y="95" width="([\d.]+)" height="([\d.]+)"/);
  const [,lo,hi]=svg.match(/M(\d+) 158H(\d+)/);
  const unit=(hi-lo)/100;
  assert.equal(width/unit,570);
  assert.equal(height/unit,108);
  assert.match(caption,/17.5 m measurement concerns a drain/);
});
