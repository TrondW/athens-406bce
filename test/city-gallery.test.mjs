import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('the optional city walk cycles only game photos, skips missing locations and pauses for inspection',()=>{
  const html=readFileSync(new URL('../tools/city-gallery.html',import.meta.url),'utf8');
  const book=[['study','a','b'],[],['study','c']].map((frames,i)=>({
    id:'site'+i,title:'Location '+i,issues:[],history:[],
    frames:frames.map(url=>({game:url!=='study',url,label:url,source:'camera'}))
  }));
  class Element{
    children=[];offsetLeft=0;clientWidth=200;
    add(e){this.children.push(e)}
    append(...e){this.children.push(...e)}
    replaceChildren(){this.children=[]}
    setAttribute(k,v){this[k]=v}
    removeAttribute(k){delete this[k]}
  }
  const elements={},listeners={};
  const document={getElementById:id=>elements[id]??=new Element(),createElement:()=>new Element(),
    addEventListener:(type,fn)=>listeners[type]=fn};
  let next=null;
  const context={document,location:{hash:''},Image:Element,Option:Element,
    setInterval:fn=>{assert.equal(next,null);next=fn;return 1},
    clearInterval:()=>{next=null}};
  const script=html.split('<script>')[1].split('</script>')[0];
  runInNewContext(script.replace('/*CITY_DATA*/null',JSON.stringify({book,summary:{}})),context);
  const {hero,tour,place}=elements;
  assert.equal(next,null);
  assert.equal(hero.src,'study');
  tour.onclick();
  assert.equal(hero.src,'a');
  next();assert.equal(hero.src,'b');
  next();assert.equal(hero.src,'c');assert.equal(place.value,'site2');
  next();assert.equal(hero.src,'a');assert.equal(place.value,'site0');
  listeners.click({target:hero});assert.equal(next,null);
  tour.onclick();next();document.hidden=true;
  listeners.visibilitychange();assert.equal(next,null);
  assert.equal(hero.src,'b');assert.equal(tour['aria-pressed'],'false');
});
