import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WOMAN_SKIN} from '../src/living/folk.js';
import {dames} from '../src/living/folk-wardrobe.js';

// The photographed arm of the women's body, measured in linear light. The
// shader divides it by the reference below, so the two must agree or the arms
// come out chalk white beside the face.
const arm={forearm:[.66,.365,.252],upper:[.604,.315,.192],shoulder:[.582,.292,.17],hand:[.673,.369,.267]};
const light=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];

test('a woman’s arms are as light as her face',()=>{
  for(const [name,c] of Object.entries(arm)){const k=light(c)/light(WOMAN_SKIN);assert.ok(k>.9&&k<1.3,name+' '+k.toFixed(2))}
});
test('women’s skin is paler than men’s and still warm',()=>{
  for(const [r,g,b] of dames){assert.ok(r>g*1.4&&g>b*1.2,[r,g,b].join());assert.ok(r<.68)}
});
test('the reference comes from the body itself, not from the file that carries it',()=>{
  assert.match(readFileSync(new URL('../src/living/folk.js',import.meta.url),'utf8'),/woman_a\.skin=\[\.\.\.WOMAN_SKIN\]/);
});
