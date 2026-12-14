import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {Song} from '../src/ui/song.js';

test('an empty city keeps walkable surfaces, animal grounding and the solid market',()=>{
  const livingProps=new Group();
  let floor;
  livingProps.userData.regroundAnimals=height=>{floor=height};
  const quiet=buildAthensCrowds(null,{livingProps},{people:false});
  assert.equal(quiet.citizenCount,0);
  assert.equal(quiet.group.children.length,0);
  assert.equal(quiet.residents.size,0);
  assert.equal(quiet.walkableHeightAt,floor);
  assert.equal(typeof floor,'function');
  const {marketStalls,herms}=quiet.group.userData.streetObstacleColliders;
  assert.ok(marketStalls.length>0 && herms.length>0);
  quiet.stepResidents();
  quiet.prepareCrowdView();
});

test('the pulled-back camera needs no character model in architecture mode',()=>{
  const walker=Object.create(StreetWalkerController.prototype);
  Object.assign(walker,{showAvatar:false,thirdPerson:false,_avatarGroup:null,yaw:0,active:false,
    _buildProtagonistAvatar(){throw Error('Unexpected avatar')}});
  assert.equal(walker.setThirdPerson(true),true);
  assert.equal(walker._avatarGroup,null);
  assert.equal(walker.setThirdPerson(false),false);
});

test('the field journal leaves every saved story stage alone',()=>{
  for(const stage of [0,1,2,3,'sisters','patron']){
    const story=Object.create(Song.prototype);
    let actions;
    Object.assign(story,{stage,storyEnabled:false,festival:{},residents:new Map(),
      page(_label,title,_line,buttons){
        assert.equal(title,'Field notes');
        actions=buttons.map(([name])=>name);
      }});
    story.journal();
    assert.deepEqual(actions,['Explore three historical stops','Return to Athens']);
    assert.equal(story.stage,stage);
  }
});
