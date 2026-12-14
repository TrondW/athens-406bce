import test from 'node:test';
import assert from 'node:assert/strict';
import {surveyKey,reusable} from '../tools/city-checkpoints.js';

const pose={id:'west',hour:9};
const scene={id:'parthenon',views:[pose]};
test('resuming cannot mix cameras, clocks, renderer flags or review rounds',()=>{
  const key=(s,view=scene)=>surveyKey(new URLSearchParams(s),[view]);
  const base=key('round=one&hour=9');
  assert.equal(base,key('hour=9&round=one'));
  for(const flags of ['round=two&hour=9','round=one&hour=12','round=one&hour=9&gi=0'])
    assert.notEqual(base,key(flags));
  assert.notEqual(base,key('round=one&hour=9',{...scene,views:[{...pose,hour:12}]}));
});

test('only complete visible captures resume and real hitches remain recorded',()=>{
  const report={scene:'parthenon',visible:true,width:1440,height:810,round:'one',
    people:false,backend:'WebGL 2',ascent:{passed:false},east:{passed:true},
    frames:[{...pose,worst:174,data:'data:image/jpeg;base64,example'}],errors:[],failedResources:[]};
  const canReuse=changes=>reusable({...report,...changes},scene,'one',false,'WebGL 2');
  assert.equal(canReuse({}),true);
  for(const changes of [{east:null},{visible:false},{people:true},{backend:'WebGPU'},{errors:['failure']},
    {failedResources:[[404]]},{frames:[]},{frames:[{...pose}]}])assert.equal(canReuse(changes),false);
  assert.equal(report.frames[0].worst,174);
});
