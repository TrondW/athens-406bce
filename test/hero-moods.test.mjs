// The moods of Lykos in the talks: every line that turns his face is still said by him, and every scene is still there.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {TURNS,UNDER,turnOf} from '../src/game/hero-moods.js';
import {MOODS} from '../src/game/hero-feelings.js';
const dir=new URL('../src/game/',import.meta.url),said=new Set(),ids=new Set();let lines=0;
for(const f of ['story-text.js',...readdirSync(dir).filter(f=>/^pack-/.test(f))]){
  const m=await import(new URL(f,dir)),seen=new Set();for(const s of Object.values(m))if(s&&typeof s==='object')for(const k in s.scenes??s)ids.add(k);
  const walk=o=>{if(typeof o==='function'&&!o.length){try{o=o()}catch{return}}if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);if(Array.isArray(o)&&o[0]==='lykos'&&typeof o[1]==='string'){said.add(o[1]);lines++}if(typeof o.say==='string'){said.add(o.say);if('value' in o)lines++}for(const v of Object.values(o))walk(v)};walk({...m});
}
test('each turn is a line of his, each scene exists, each mood has a face',()=>{
  const all=[...said].map(t=>t.replace(/[‘’]/g,"'").toLowerCase());assert.ok(lines>900,lines+' lines');
  const lost=TURNS.filter(([k])=>!all.some(t=>t===k||k.length>11&&t.startsWith(k)));assert.deepEqual(lost,[]);
  assert.deepEqual(Object.keys(UNDER).filter(k=>!ids.has(k)),[]);for(const m of [...Object.values(UNDER),...TURNS.map(t=>t[1])])assert.ok(MOODS[m],m);
  assert.ok(TURNS.length>=120,TURNS.length+' turns');assert.equal(new Set(TURNS.map(t=>t[0])).size,TURNS.length,'one line, one mood');
  assert.equal(turnOf('Whose friend are you?'),null);assert.equal(turnOf('No.'),null);assert.equal(turnOf("It's the bit where they stop being funny."),null);
});
