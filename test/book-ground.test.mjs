// Every spot is at a place where he can stand, with open ground beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {areas,fetchArea,placeById} from '../src/data/learn/index.js';
const {world}=await prepareWorld(),mods=await Promise.all(areas.map(a=>fetchArea(a.id)));
const floor=(x,z)=>world.groundHeight?.(x,z)??heightAt(x,z);
export const free=(x,z)=>{const y=heightAt(x,z);return y>.16&&!world.resolveCapsule(x,z,y,.3,1.75,null).hitCount};
const near=(x,z,r=1.2)=>{for(let k=0;k<=r;k+=.4)for(let i=0;i<12;i++){const a=i*Math.PI/6;if(free(x+Math.cos(a)*k,z+Math.sin(a)*k))return true;if(!k)break}return false};
test('he can stand where a spot is seen from',()=>{const bad=[];for(const m of mods)for(const s of Object.values(m.places).flat()){const [x,z]=s.from;if(!near(x,z))bad.push(s.key+' '+s.from);const p=placeById.get(s.place);if(Math.hypot(p.at[0]-x,p.at[1]-z)>(p.r||20)+66)bad.push(s.key+' is far from its place')}assert.deepEqual(bad,[])});
test('people who care stand on open ground',()=>{const bad=[];for(const m of mods)for(const c of m.people)if(!free(...c.at))bad.push(c.id+' '+c.at);assert.deepEqual(bad,[])});
