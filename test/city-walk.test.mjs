import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectTracks} from '../tools/city-walk.mjs';

test('rejects late picture, silent files and a frozen ending in a recorded audio walk',()=>{
  const v={codec_type:'video',codec_name:'h264',width:1440,height:810,start_time:'0',duration:'6.528'};
  const a={codec_type:'audio',codec_name:'aac',start_time:'0',duration:'6.549'};
  assert.equal(inspectTracks([a,v]).endMs,-21);
  for(const streams of [[v],[a],[a,{...v,duration:'4.532'}],[a,{...v,start_time:'.21',duration:'6.338'}],
    [a,{...v,width:640}],[v,{...a,duration:'N/A'}]])
    assert.throws(()=>inspectTracks(streams));
});
