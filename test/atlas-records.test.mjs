import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {guideTarget} from '../src/ui/research-guide.js';
import {AthensMapOverlay} from '../src/ui/athens_map_overlay.js';

// Exercise the shipped atlas panel and its message sender without an HTTP
// listener. This verifies content and actions, not browser focus or layout.
const html=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8');
const data=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
const source=html.slice(html.indexOf('function atlas('));
function between(start,end){
  const i=source.indexOf(start),j=source.indexOf(end,i+1);
  assert.ok(i>=0&&j>i,'Missing atlas section '+start);
  return source.slice(i,j);
}
function panels(embedded){
  const frame={},origin='https://athens.invalid';
  let message,focus,elements;
  const parent=embedded?{postMessage:(pin,target)=>{
    assert.equal(target,origin);
    message=pin;
  }}:frame;
  const render=runInNewContext([
    'const {finds,sources,tasks,briefs,plates}=data;',
    between('const records=new Map','const citation='),
    between('const phases=','const queryFields='),
    'const features=[]; let selected;',
    between('function showTask(t)','function choose('),
    '(id)=>{selected=id;detail()}',
  ].join('\n'),{
    data,URL,parent,window:frame,location:{origin},focusSite:f=>{focus=f.id},
    $:id=>elements[id]??=({scrollIntoView(){},value:''}),
  });
  return id=>{
    elements={};message=focus=undefined;
    render(id);
    const panel=elements.record.innerHTML;
    elements.focus?.onclick?.();
    if(embedded)elements.guide?.onclick?.();
    return {panel,focus,message};
  };
}

test('each atlas panel links its sources and related records and only placed sites get controls',t=>{
  const display=panels(false),ids=new Set(data.finds.map(f=>f.id));
  const sources=new Map(data.sources.map(s=>[s.id,s]));
  const entities={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"};
  const decode=s=>s.replace(/&(?:amp|lt|gt|quot|#39);/g,entity=>entities[entity]);
  let links=0,refs=0,missing=0;
  for(const f of data.finds){
    const {panel,focus}=display(f.id);
    assert.equal(panel.includes('id="focus"'),!!f.marker,f.id);
    assert.equal(focus,f.marker?f.id:undefined,f.id);
    assert.ok(!panel.includes('id="guide"'),f.id);
    const list=panel.split('<ul class="refs">')[1].split('</ul>')[0];
    const citations=[...list.matchAll(/href="([^"]+)">([^<]*)<\/a>/g)]
      .map(([,url,title])=>[decode(url),decode(title)]);
    assert.deepEqual(citations,f.sources.map(id=>{
      const source=sources.get(id);
      assert.ok(source,f.id+' lacks source '+id);
      return [new URL(source.url).href,source.title];
    }),f.id);
    assert.ok(citations.length>0,f.id);
    refs+=citations.length;
    for(const [,other] of panel.matchAll(/data-id="([^"]+)"/g)){
      assert.ok(ids.has(other),f.id+' references '+other);links++;
    }
    if(!f.marker){assert.match(panel,/No defensible map position/);missing++}
  }
  t.diagnostic(data.finds.length+' panels, '+refs+' citations, '+links+' internal links, '+missing+' positions withheld');
});

test('every research guide preserves its phase, position and precision at 12 metres and on arrival',t=>{
  const embedded=panels(true);
  let readings=0,withheld=0;
  for(const f of data.finds){
    const {message,panel}=embedded(f.id);
    const m=f.marker;
    assert.equal(panel.includes('id="guide"'),!!m,f.id);
    if(!m){assert.equal(message,undefined);withheld++;continue}
    assert.equal(message.id,f.id);
    assert.equal(message.fit,f.fit);
    assert.deepEqual(message.reference,m.point);
    for(const study of [false,true]){
      const pin=guideTarget(message,study);
      const [x,z]=study&&f.id.startsWith('circuit-')?m.point:m.scene??m.point;
      assert.deepEqual([pin.x,pin.z],[x,z],f.id);
      const offset=Math.hypot(x-m.point[0],z-m.point[1]);
      for(const distance of [12,0]){
        const pinLabel={};
        AthensMapOverlay.prototype.updateGuide.call({pin,pinLabel},{x,z:z+distance},{x:0,z:-1},true);
        const text=pinLabel.textContent;
        assert.ok(text.startsWith((distance?'↑ ':'● ')+f.name+' · '+distance+' m · '),f.id);
        assert.equal(text.includes('Outside 406 BCE · '),f.fit==='excluded',f.id);
        assert.equal(text.includes('Date uncertain · '),f.fit==='uncertain',f.id);
        if(m.uncertainty>0)assert.ok(text.includes(m.uncertainty+' m search radius'),f.id);
        if(offset>.01){
          assert.ok(text.includes(f.kind==='harbour'?'Shore viewpoint':'Model location'),f.id);
          assert.ok(text.includes(offset.toFixed(1)+' m from '+message.basis.toLowerCase()),f.id);
        }else assert.ok(text.includes(message.basis),f.id);
        readings++;
      }
    }
  }
  assert.equal(readings,4*(data.finds.length-withheld));
  t.diagnostic(readings+' guide readings, '+withheld+' unplaced records without navigation');
});
