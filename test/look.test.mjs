// The look of the game is ours: olive and struck silver, letters cut as the Athenians cut them (DESIGN.md). Its colours and
// letters stand in one place, src/ui/look.css, and once more in look.js for what is drawn on a canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import * as look from '../src/ui/look.js';

const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const files=(dir,end)=>readdirSync(new URL(dir,root),{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(dir+f.name+'/',end):f.name.endsWith(end)?[dir+f.name]:[]);
const sheets=()=>[...files('src/ui/',".css"),...files('src/life/',".css")].filter(f=>f!=='src/ui/look.css');
const bare=css=>css.replace(/\/\*[\s\S]*?\*\//g,'');

test('a canvas takes the same colours as the page',()=>{
  const css=bare(read('src/ui/look.css')),of=n=>css.match(new RegExp('--'+n+':\\s*(#[0-9a-f]{6})\\b'))?.[1];
  for(const [js,name] of Object.entries({night:'night',olive:'olive',oliveUp:'olive-up',oliveMid:'olive-mid',silver:'silver',silver2:'silver-2',silver3:'silver-3',steel:'steel',white:'white',pale:'pale',quiet:'quiet',leaf:'leaf',copper:'copper',gold:'gold',ink:'ink',soft:'soft',leafInk:'leaf-ink',copperInk:'copper-ink',goldInk:'gold-ink'})){
    assert.ok(of(name),'look.css has no --'+name);assert.equal(look[js],of(name),js);
  }
});

test('no other sheet mixes a colour or picks a typeface of its own',()=>{
  const slips=[];
  for(const f of sheets())for(const line of bare(read(f)).split('\n')){
    if(line.startsWith('.plain-font{'))continue; // the reader's own choice in the settings
    // Black and white with some of it left out are shadow and shine, not colours.
    for(const c of line.match(/(?<!url\(|[\w-])#[0-9a-fA-F]{3,8}\b/g)??[])if(!/^#(0{3,8}|0{3}[0-9a-f]|0{6}[0-9a-f]{2}|f{3}[0-9a-f]?|f{6}([0-9a-f]{2})?)$/i.test(c))slips.push(f+': '+c);
    for(const c of line.match(/\b(rgba?|hsla?|oklch)\([^)]*\)/g)??[])if(!/^rgba?\(0[, ]+0[, ]+0/.test(c))slips.push(f+': '+c);
    for(const c of line.match(/Georgia|Palatino|Iowan|Times|Helvetica|Arial|Inter\b|system-ui|(?<!sans-)\bserif\b/g)??[])slips.push(f+': '+c);
  }
  assert.deepEqual(slips,[]);
});

test('what is drawn on a canvas for the interface keeps to them as well',()=>{
  // Coins and the things a craft shows are pictures of things and have their own colours; the blue is for the setting that tells safe ground without green.
  const slips=[],own=new Set([...Object.values(look).filter(v=>typeof v==='string'&&v[0]==='#'),'#1d4f91']);
  for(const f of [...files('src/ui/','.js'),...files('src/life/hud/','.js'),...files('src/life/people/','.js'),...files('src/life/herms/','.js')]){
    if(/look\.js$|coins\.js$/.test(f))continue;
    for(const c of read(f).match(/#[0-9a-fA-F]{6}\b/g)??[]){const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));if(!own.has(c.toLowerCase())&&Math.max(r,g,b)-Math.min(r,g,b)>12)slips.push(f+': '+c)}
    if(/Georgia|Palatino|Iowan/.test(read(f)))slips.push(f+': letters');
  }
  assert.deepEqual(slips,[]);
});

test('the page asks nobody else for letters',()=>{
  const all=read('index.html')+sheets().concat('src/ui/look.css').map(read).join('');
  assert.doesNotMatch(all,/fonts\.(googleapis|gstatic)\.com|DEV ONLY/);
});
