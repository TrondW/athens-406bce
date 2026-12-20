import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {guideTarget} from '../src/ui/research-guide.js';
import {AthensMapOverlay} from '../src/ui/athens_map_overlay.js';

const html=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8');
const {finds}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
const get=id=>finds.find(f=>f.id===id);
function receive(id,survey){
  const f=get(id);
  if(!f.marker)return null;
  // Exercise the actual self-contained atlas sender and the guide text.
  let data;
  const send=html.split("$('guide').onclick=")[1].split(';')[0];
  const basis=runInNewContext('('+html.split('const basis=')[1].split(';')[0]+')');
  runInNewContext('('+send+')()',{f,basis,location:{origin:'local'},parent:{postMessage:m=>data=m}});
  const pin=guideTarget(data,survey);
  assert.ok(pin);
  const pinLabel={};
  AthensMapOverlay.prototype.updateGuide.call({pin,pinLabel},pin,{x:0,z:-1},true);
  assert.match(pinLabel.textContent,/0 m · /);
  return {pin,text:pinLabel.textContent};
}

test('a guide to a model or dry shore never inherits the precision of the published point',()=>{
  for(const survey of [false,true]){
    for(const id of ['circuit-acharnian','monument-asclepieion','harbour-zea']){
      const {pin,text}=receive(id,survey),m=get(id).marker;
      const reference=survey&&id==='circuit-acharnian';
      assert.deepEqual([pin.x,pin.z],reference?m.point:m.scene);
      if(reference)assert.match(text,/Published locality \(30 m search radius\)/);
      else if(id==='harbour-zea')assert.match(text,/Shore viewpoint.*from approximate search area/);
      else assert.match(text,id==='circuit-acharnian'?/Model location · 381\.2 m from published locality.*30 m/:/Model location · 40\.8 m from published locality/);
    }
  }
});

test('guide retains chronology and withholds coordinates for unplaced records',()=>{
  for(const survey of [false,true]){
    assert.match(receive('roads-f029',survey).text,/Outside 406 BCE · Plan fit/);
    assert.match(receive('roads-f020',survey).text,/Date uncertain · Plan fit/);
    const f=finds.find(r=>r.fit==='compatible'&&r.marker&&r.kind==='street');
    assert.doesNotMatch(receive(f.id,survey).text,/Date uncertain|Outside 406 BCE/);
    assert.equal(receive('agora-north-two-room',survey),null);
  }
});

test('reject incomplete or invalid guidance messages even when only the other point is selected',()=>{
  const pin={type:'athens-pin',id:'circuit-acharnian',name:'Gate',point:[1,2],basis:'Plan fit',reference:[0,0],fit:'reference'};
  assert.ok(guideTarget(pin,false));
  for(const obj of [{type:'other'},{point:[0,NaN]},{reference:[0,50000]},{fit:null},{reference:null}]){
    for(const mode of [true,false])assert.equal(guideTarget({...pin,...obj},mode),null);
  }
});
