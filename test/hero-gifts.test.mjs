import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,Vector3} from 'three';
import {Cast} from '../src/living/cast.js';
import {HeroJolt} from '../src/game/hero-jolt.js';

function encounter(){
  const group=new Group(),clips={idle:{},hold:{}};
  const cast=new Cast({town:()=>({folk:{group,sexes:{men:{clips}},thing:()=>null}})});
  const p={id:'story:clerk',look:{sex:'men',things:[]},x:.13,y:0,z:-1,yaw:0,act:'idle',speed:0,own:[]};
  const actor={id:'clerk',p,want:'idle'};
  cast.people.set('clerk',actor);
  const piece=new Mesh(),hand=new Group();
  hand.add(piece);hand.rotation.y=.6;piece.scale.x=-1;
  const j=Object.create(HeroJolt.prototype);
  j.hero={motion:{x:0,y:0,z:0,yaw:Math.PI,scale:1}};
  j.props={made:new Map([['Rloaf',piece]])};
  const give=()=>{
    const g={t:.90};
    j.exchange={...j._recipient('clerk',cast),gesture:g,what:'loaf',item:'bread'};
    j._exchange(g);p.giftPalm.set(1,2,3);
    g.t=2.25;j._exchange(g);
  };
  return {group,cast,p,actor,piece,hand,j,give};
}

test('a gift leaves the gesture and follows the intended cast member independently',()=>{
  const {group,cast,p,actor,piece,hand,j,give}=encounter();
  give();
  assert.equal(j.exchange,null);assert.equal(actor.want,'idle');
  assert.equal(actor.received.get('bread'),1);
  const pivot=group.children[0],held=pivot.children[0];
  assert.equal(p.gift,actor.gift);assert.equal(actor.gift.pivot,pivot);
  assert(pivot.position.equals(new Vector3(1,2,3)));
  assert.notEqual(held,piece);assert.equal(held.geometry,piece.geometry);
  piece.visible=false;hand.clear();assert(held.visible);
  assert.equal(cast.receive('clerk','loaf',piece),false);
  give();
  assert.equal(actor.received.get('bread'),2);
  assert.equal(group.children.length,1);assert.equal(pivot.parent,null);
  cast.remove('clerk');assert.equal(group.children.length,0);
  assert.equal(p.giftPalm,null);
});

test('putting away the item frees the hand without losing the receipt',()=>{
  const {cast,group,p,actor,piece,give}=encounter();
  assert.equal(cast.receive('clerk','loaf',piece),false);
  give();cast.putAway('clerk');cast.putAway('clerk');
  assert.equal(actor.received.get('bread'),1);
  assert(!p.gift&&!p.giftPalm&&!actor.gift);
  assert.equal(group.children.length,0);
});
