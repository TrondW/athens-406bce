// Lykos is one man, whether he walks (hero-body.js) or sits in a scene as one of the cast (cast.js).
// And the sleeve of a woman with her hand on her hip hangs from the arm; it is no sail (B125).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {R,T,dressed} from './support/hero-rig.mjs';
import {sexOf} from './support/folk-rig.mjs';
import {LYKOS,WHO,skinOf} from '../src/living/lykos.js';
import {COMBED,BEARDS} from '../src/living/folk-wardrobe.js';
import {Cast} from '../src/living/cast.js';
import {StoryCast} from '../src/game/story-cast.js';
import {people} from '../src/game/story-text.js';
import {readKin} from '../src/living/kin.js';
import {parseCloth} from '../src/living/cloth.js';

const report=JSON.parse(readFileSync(R+'external_assets/people-web/people.json')),near=(a,b,by,what)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<=by,`${what}: ${a.map(v=>v.toFixed(3))} and ${b.map(v=>v.toFixed(3))}`));

test('he who sits in a scene has the hair, the skin, the tunic and the height of him who walks',async()=>{
  const {body}=await dressed(),{parts,height}=body,b=readFileSync(R+'generated/people/kin.bin'),kin=readKin(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
  const index=Object.fromEntries(kin.people.map((p,i)=>[p.id,i])),clips={idle:{},sit:{},ground:{},hip:{}},sex={clips,speed:1},folk={kin:{index,people:kin.people},sexes:{men:sex,women:sex},report,part:key=>({key}),thing:n=>({n})};
  const colour=m=>[m.material].flat()[0].color.toArray(),looks=[];
  // Whatever a scene says of him, and wherever it puts him.
  for(const who of [people.lykos.who,{},{seed:3,hair:0x000000,cloth:0xff0000,skin:[.1,.1,.1]}])for(const clip of ['sit','ground','idle']){
    const life={people:[],everyone:()=>[]},town=()=>({folk,life}),cast=new Cast({town,ground:()=>0,player:()=>({x:0,z:0})}),old=new StoryCast({town,ground:()=>0,player:()=>({x:0,z:0})});looks.push(cast._look('lykos',who));old.place('lykos',{x:0,z:0,clip,who,ghost:true});old._raise(old.people.get('lykos'));looks.push(old.people.get('lykos').p.look);
  }
  for(const l of looks){
    assert.deepEqual(l.row,looks[0].row);assert.deepEqual(l.kin,looks[0].kin);
    near(l.row.slice(0,3),colour(parts.chiton),.002,'wool');near(l.row.slice(8,11),colour(parts.curls),.002,'hair');assert.equal(l.row[11],0,'no grey');
    // Skin: the picture's mean times its tint, in both. The picture of the people kit has the mean of man_a; that of his own body has .30 at the cheek.
    near(l.row.slice(12,15).map((v,k)=>v*report.man_a.skin[k]),colour(parts.body).map(v=>v*.30),.004,'skin');
    assert.equal(l.tall,height);assert.equal(l.garment,'tunic');assert.ok(l.shod);assert.ok(l.parts.some(p=>p.key==='sandals-men'));
    assert.deepEqual(l.kin,[index.lykos,index.lykos,0,COMBED[WHO.comb]+64*(BEARDS[WHO.chin]??0)],'his own face, his curls');
    assert.ok(!l.parts.some(p=>/^beard/.test(p.key))&&l.kin[3]<64,'no beard: he is to be taken for him who walks');
  }
  assert.ok(report[LYKOS.head]);near(skinOf(report),colour(parts.body).map(v=>v*.30),.004,'skin');near(colour(parts.head),colour(parts.body),1e-6,'face and body');
});

test('a hand on the hip does not spread the sleeve like a sail',async()=>{
  const S=await sexOf('women'),W=S.width*4,data=S.texture.image.data,ix=S.rig.index;
  for(const n of ['chiton','peplos']){
    const b=readFileSync(R+`assets/dress/${n}.cloth`),d=await parseCloth(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),J=Array.from(d.joints,j=>ix[d.bones[j]]),arm=v=>{let s=0;for(let k=0;k<4;k++)if(/^L_(UpperArm|Forearm|Finger)/.test(d.bones[d.joints[4*v+k]]))s+=d.weights[4*v+k]/255;return s};
    const mine=[...Array(d.vertices).keys()].filter(v=>arm(v)>.3),far=act=>{
      let most=0;const c=S.clips[act];for(let f=0;f<c.frames;f+=9){const row=(c.row+f)*W;for(const v of mine){let x=0;for(let k=0;k<4;k++){const w=d.weights[4*v+k]/255,a=row+12*J[4*v+k];if(w)x+=w*(data[a]*d.position[3*v]+data[a+1]*d.position[3*v+1]+data[a+2]*d.position[3*v+2]+data[a+3])}most=Math.max(most,x)}}
      return most};
    const hangs=far('standR'),hip=far('hip');assert.ok(hip-hangs<.10,`${n}: the sleeve stands ${hip.toFixed(2)} m from the middle, and ${hangs.toFixed(2)} with the arm down`);
  }
  // It is still a hand on a hip: at the side, below the belt, the elbow behind it.
  const c=S.clips.hip,at=k=>{const r=S.rig.rest[ix[k]].elements,o=c.row*W+12*ix[k];return [0,1,2].map(i=>data[o+4*i]*r[12]+data[o+4*i+1]*r[13]+data[o+4*i+2]*r[14]+data[o+4*i+3])},[h,e]=[at('L_Hand'),at('L_Forearm')];
  assert.ok(h[0]>.12&&h[0]<.30&&h[1]>.84&&h[1]<1.05,'hand '+h.map(v=>v.toFixed(2)));assert.ok(e[2]<h[2]-.08,'elbow '+e.map(v=>v.toFixed(2)));void T;
});
