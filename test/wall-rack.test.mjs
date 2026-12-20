import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {entrancePegs,workshopRack,potteryRack,measuringRack} from '../src/streaming/wall-rack.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';
import {frontOpenings} from '../src/streaming/workshop-layout.js';

const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
const meets=(a,b)=>assert.ok(box(a).intersectsBox(box(b)));
function bearsOnPeg(part,peg,r){
  const p=part.attributes.position,x=box(peg).getCenter(new Vector3()).x;
  let radius=Infinity;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i);
    if(z<.064||z>.136)continue;
    radius=Math.min(radius,Math.hypot(p.getX(i)-x,p.getY(i)));
  }
  assert.ok(Math.abs(radius-r)<.0006,'gap at peg '+x+' of '+(radius-r));
}

test('entrance fittings clear the passage, sills and wall, with both cord ends anchored',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {x,y,timber,hat,mantle,sieve,tablet}=entrancePegs(spec);
    const [door,left,right]=frontOpenings(spec),win=x>0?right:left;
    const b=box(timber.board);
    assert.ok(Math.abs(x)-b.max.x>door.w/2+.24);
    if(Math.abs(x-win.x)<b.max.x+win.w/2+.12)assert.ok(y+b.max.y<win.sill-.0725);
    const hanging=hat??sieve??tablet;
    if(hanging){
      const part=hat?.brim??sieve?.hoop??tablet.board;
      const extent=box(part),p=hanging.tie.attributes.position;
      const peg=timber.pegs.find(g=>box(g).intersectsBox(box(hanging.tie)));
      assert.ok(peg&&p.count>0);
      bearsOnPeg(hanging.tie,peg,.014);
      assert.ok(Math.abs(extent.min.z)<.00001);
      assert.ok(extent.max.z<.21);
      for(const t of [0,1]){
        const end=hanging.tie.parameters.path.getPointAt(t);
        if(hat)end.x+=extent.getCenter(new Vector3()).x;
        assert.ok(extent.containsPoint(end),spec.id);
      }
      if(tablet){
        meets(tablet.board,tablet.face);
        for(const g of tablet.ink)meets(g,tablet.face);
      }
    }
    if(mantle){
      const peg=timber.pegs.find(g=>box(g).intersectsBox(box(mantle.body)));
      bearsOnPeg(mantle.body,peg,.014);
      for(const g of [mantle.body,mantle.border]){
        assert.ok(box(g).min.z>.04&&box(g).max.z<.25);
        assert.ok(box(g).min.y+y>.55);
      }
    }
  }
});

test('loops, ladles, linen and all four turns of hemp bear on their own pegs',()=>{
  for(let phase=1;phase<=5;phase++){
    const {timber,ladle,linen,coil,herbs}=workshopRack({phase,hasUtensil:true});
    assert.ok(box(timber.board).min.z<0);
    for(const g of [...timber.pegs,...timber.heads])meets(g,timber.board);
    const [clothPeg,copperPeg,herbPeg,ropePeg]=timber.pegs;
    bearsOnPeg(linen.loop,clothPeg,.014);
    bearsOnPeg(ladle.ring,copperPeg,.014);
    bearsOnPeg(herbs.binds[0],herbPeg,.014);
    for(const turn of coil.turns)bearsOnPeg(turn,ropePeg,.014);
    meets(coil.tail,coil.turns.at(-1));
    meets(linen.cloth,linen.loop);
    meets(ladle.ring,ladle.handle);
    meets(ladle.bowl,ladle.handle);
    assert.ok(box(linen.cloth).min.z>0);
    assert.ok(box(linen.cloth).max.x<box(ladle.bowl).min.x);
  }
});

test('hanging cups have continuous painted hollows and handles that reach both the bowls and their pegs',()=>{
  const {timber,painted,clay,plaque,tie}=potteryRack();
  for(const [j,{body,tondo,handles}] of [painted,clay].entries()){
    assert.ok(box(body).min.z>0&&box(body).min.z<.001);
    for(const handle of handles)meets(handle,body);
    const outer=body.parameters.points.length,inner=tondo.parameters.points.length;
    for(let i=0;i<=32;i++){
      const a=new Vector3().fromBufferAttribute(body.attributes.position,outer*(i+1)-1);
      const b=new Vector3().fromBufferAttribute(tondo.attributes.position,inner*i);
      assert.ok(a.distanceTo(b)<.00001);
    }
    bearsOnPeg(handles[0],timber.pegs[j],.009);
    assert.ok(!box(timber.pegs[j]).intersectsBox(box(body)));
  }
  bearsOnPeg(tie,timber.pegs[2],.009);
  for(const t of [0,1])assert.ok(box(plaque).containsPoint(tie.parameters.path.getPoint(t)));
});

test('the measuring rule rests on its cleats and each tile hangs from one peg',()=>{
  const {timber,gauges:{scale,cleats,marks,pieces,arms,collar}}=measuringRack();
  for(const i of [0,3]){
    meets(cleats[i],timber.board);
    meets(cleats[i],cleats[i+1]);
    meets(cleats[i+1],cleats[i+2]);
    assert.ok(Math.abs(box(cleats[i+1]).max.y-box(scale).min.y)<1e-6);
    assert.ok(box(cleats[i+2]).min.z>box(scale).max.z);
  }
  const face=box(scale).expandByScalar(.001);
  for(const tick of marks)assert.ok(face.containsBox(box(tick)));
  for(const [i,{tile,tie}] of pieces.entries()){
    bearsOnPeg(tie,timber.pegs[i],.009);
    for(const t of [0,1])assert.ok(box(tile).containsPoint(tie.parameters.path.getPoint(t)));
  }
  meets(timber.pegs[2],collar);
  for(const arm of arms){
    meets(collar,arm);
    assert.ok(box(arm).min.z>box(timber.board).max.z);
    for(const {tile} of pieces)assert.ok(!box(arm).intersectsBox(box(tile)));
  }
});
