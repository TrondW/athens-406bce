import test from 'node:test';
import assert from 'node:assert/strict';
import {Color} from 'three';
import {gardenReach,gardenTone,tendingChance} from '../src/world/garden-season.js';
import {carryRadius,crossesGardenPlot,gardenCarry} from '../src/world/garden-carry.js';

test('distant water, high banks and steep ground cannot produce a tended patch',()=>{
  assert.equal(gardenReach,36);
  for(const p of [[36,0,0],[Infinity,0,0],[10,.16,0],[12,.06,-3],[8,0,3]]){
    assert.equal(tendingChance(...p),0);
    assert.equal(gardenTone(false,0,tendingChance(...p)).kind,'straw');
  }
});

test('proximity is a tapered opportunity, never a ring of automatic irrigation',()=>{
  assert.equal(tendingChance(0,0,0),.5);
  assert.equal(tendingChance(22.5,0,0),.25);
  assert.ok(Math.abs(tendingChance(22.5,.12,-2)-.0625)<1e-9);
  assert.equal(tendingChance(10,.01,2),tendingChance(10,.01,-2));
  assert.equal(gardenTone(false,.5,tendingChance(0,0,0)).kind,'straw');
  for(let m=0;m<=48;m++){
    const odds=[24,36,48].map(r=>tendingChance(m,.08,.9,r));
    assert.ok(0<=odds[0]&&odds[0]<=odds[1]&&odds[1]<=odds[2]&&odds[2]<=.5);
  }
});

test('shade can carry dry heads, while bright exposed growth needs a local source',()=>{
  const count={shelter:0,tended:0,straw:0};
  for(const shade of [true,false])for(const chance of [0,.05,.5]){
    for(let i=0;i<100;i++){
      const draw=i/100;
      const {kind,tint}=gardenTone(shade,draw,chance);
      assert.equal(kind,shade?'shelter':draw<chance?'tended':'straw');
      const {r,g}=new Color(tint),green=g>1.2*r;
      if(green)count[kind]++;
      assert.ok(Number.isInteger(tint));
    }
  }
  assert.deepEqual(count,{shelter:225,tended:55,straw:0});
});

test('the carrying screen includes rotated house corners, landings and the full jar width',()=>{
  const box={cx:0,cz:0,rotY:Math.PI/4,halfW:1,halfD:1};
  const edge=Math.SQRT2*(1+carryRadius);
  for(const sign of [-1,1]){
    assert.equal(crossesGardenPlot([-4,sign*(edge-.001)],[4,sign*(edge-.001)],box),true);
    assert.equal(crossesGardenPlot([4,sign*(edge+.001)],[-4,sign*(edge+.001)],box),false);
  }
  const plinth={cx:-620.327,cz:-114.664,halfW:4.25885096,halfD:5.57087244,rotY:1.31167};
  const landing=[-621,-110];
  assert.equal(crossesGardenPlot(landing,landing,plinth,.42),false);
  assert.equal(crossesGardenPlot(landing,landing,plinth),true);
});

test('an inner yard without a collider, unserved fountain and public shaft cannot supply a plot',()=>{
  const source={x:-618.703,z:-102.182,rotY:-2.88174};
  const blocked={x:-267.39329768265526,z:-373.7977126472406};
  const placements=Array.from({length:12},()=>[]);
  placements[11]=[source,blocked];
  const layout={placements,lots:[],houseColliders:[],basementSpots:[],yardBases:[],
    siteBases:[],hillsideBases:[],stairBases:[]};
  const verdict=(p=source)=>gardenCarry(layout,[])(p,-602.093,-113.875).reason;
  assert.equal(verdict(),'clear');
  assert.equal(verdict(blocked),'landing');
  assert.equal(verdict({x:-367.5,z:-482.5}),'landing');
  layout.lots.push({house:{x:-615,z:-111,rotY:1.1,scaleX:1,scaleZ:1},spec:{W:3,L:3}});
  assert.equal(verdict(),'court');
  layout.houseColliders.push({cx:-620.20,cz:-114.63,halfW:3.45,halfD:5.27,rotY:1.3117});
  assert.equal(verdict(),'house');
});
