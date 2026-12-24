// Exercise the actual atlas module without a display. Use the same two files
// served to a visitor. No archive, GL or browser reservation required.
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {servicePath} from '../tools/household-routes.mjs';
import {evidence,needs,optional,record,snapshot} from './support/evidence.mjs';
const page='docs/coordination/WalkAtlas-20261219.html',view=evidence('provision-atlas-view.mjs');
const binding=evidence('service-atlas-binding.mjs'),measured=evidence('provision-barriers-2000-20261219.json'),plot=evidence('provision-atlas-plot.mjs');
const {serviceAtlasMatches,verified}=await optional(binding),{boxSize,insideBox,route}=await optional(view,binding);
const root=new URL('../docs/coordination/',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const raw=read('../Reconstruction.html'),{scene,finds}=JSON.parse(raw.split('id="data">')[1].split('</script>')[0]);
const {houses,life:{network,parcels}}=scene;
const report=record(measured);
// The page lays the walks of 19 December over one export of the atlas and
// refuses any other. With a later atlas its drawing cannot be checked.
const files=[page,view,binding,measured];
const dated=(...more)=>snapshot({made:'19 December',tool:'tools/household-barriers.mjs',sources:()=>({'docs/Reconstruction.html':verified})},...files,...more);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,[a,b].join(' '));
const noop=()=>{};
async function mount(bad=false){
 const html=read('WalkAtlas-20261219.html'),moduleSource=read('evidence/provision-atlas-view.mjs');
 const rects=[],all=new Map(),events={};
 let draw,offset,r;
 const recorder=new Proxy({translate(...args){offset=args},rotate(angle){r=angle},fillRect(...box){if(this.fillStyle==='#ded4bf')rects.push({offset,r,box})}},{get:(o,k)=>o[k]??noop});
 class Node{
  constructor(tag){Object.assign(this,{tag,children:[],dataset:{},value:'',checked:true,clientHeight:6000,clientWidth:6000})}
  replaceChildren(){this.children=[]}
  append(n){this.children.push(...(n.tag==='fragment'?n.children:[n]))}
  setAttribute(k,v){this[k]=v}
  removeAttribute(k){delete this[k]}
  getContext(){return recorder}
  querySelectorAll(){return this.children}
  addEventListener(){}
  getBoundingClientRect(){return {top:0,left:0}}
  setPointerCapture(){}
 }
 const get=id=>all.get(id);
 for(const [,id] of html.matchAll(/ id="([^"]+)"/g))all.set(id,new Node(id));
 for(const [,view] of html.matchAll(/data-view="([^"]+)"/g)){const b=new Node('button');b.dataset.view=view;get('views').append(b)}
 get('group').value='all';
 const location={hash:'',pathname:'/',search:''};
 const context={serviceAtlasMatches,crypto,TextDecoder,location,document:{getElementById:get,createElement:t=>new Node(t),createDocumentFragment:()=>new Node('fragment')},
  fetch:async path=>new Response(path==='../Reconstruction.html'?raw+(bad?' ':''):JSON.stringify(report)),
  history:{pushState(a,b,h){location.hash=h},replaceState(){location.hash=''}},
  requestAnimationFrame(f){draw=f;return 1},ResizeObserver:class{observe(){}},
  window:{addEventListener(k,fn){events[k]=fn}}};
 await runInNewContext(moduleSource.replace("import {serviceAtlasMatches} from './service-atlas-binding.mjs';",'').replaceAll('export function ','function '),context);
 const open=key=>{location.hash='#'+key;events.popstate()};
 const find=(id,part)=>get(id).children.find(n=>n.textContent.startsWith(part));
 return {get,open,find,rects,location,draw:()=>draw()};
}
function verifyCorners(box,angle,target,scale){
 const [x,y,w,d]=box,[,,a,b,r]=target;
 close(angle,-r);
 for(const sign of [-1,1])for(const side of [-1,1]){
  const dx=(x+(sign>0?w:0))/scale,dz=(y+(side>0?d:0))/scale;
  const X=Math.cos(angle)*dx-Math.sin(angle)*dz,Z=Math.sin(angle)*dx+Math.cos(angle)*dz;
  close(X*Math.cos(r)-Z*Math.sin(r),sign*a);
  close(X*Math.sin(r)+Z*Math.cos(r),side*b);
 }
}
test('actual All view frames every shoreline and record vertex and draws each full rotated collision box',dated(),async()=>{
 const {get,draw,rects}=await mount();
 get('views').children.at(-1).onclick();draw();
 assert.equal(rects.length,5045);
 // Derive the scale and centre from independent screen locations.
 const u=rects[0].offset,v=rects[1].offset;
 const scale=(u[0]-v[0])/(houses[0][0]-houses[1][0]);assert.ok(scale>.13);
 const screen=([x,z])=>[u[0]+scale*(x-houses[0][0]),u[1]+scale*(z-houses[0][1])];
 const points=finds.flatMap(f=>f.marker?[f.marker.point,...f.marker.geometry,...(f.marker.scene?[f.marker.scene]:[])]:[]);
 for(const pt of [...points,...report.coast.shores.flat()])for(const k of screen(pt))assert.ok(k>10&&k<5990);
 for(const [i,{offset,r,box}] of rects.entries()){
  const target=houses[i];screen(target).forEach((n,j)=>close(n,offset[j]));
  verifyCorners(box,r,target,scale);
 }
 const original=boxSize(houses[2190],1);
 assert.deepEqual(original,[-4.7,-5.32,9.4,10.64]);
 assert.throws(()=>verifyCorners(original.map(n=>n/2),-houses[2190][4],houses[2190],1));
});
test('the published drawing uses the same axes and dimensions as the model at 6.5 pixels per metre',dated(plot),()=>{
 const svg=execFileSync(process.execPath,['docs/coordination/evidence/provision-atlas-plot.mjs'],{encoding:'utf8',maxBuffer:16000000});
 const result=[...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="#dcd1ba" transform="rotate\(([^ ]+) ([^ ]+) ([^)]+)\)"/g)];
 let n=0;
 for(const h of houses){
  const x=1330+(h[0]+174)*6.5,y=543+(h[1]+817)*6.5;
  if(x<930||x>1790||y<120||y>930)continue;
  const [u,v,w,d,angle,cx,cy]=result[n++].slice(1).map(Number);
  close(cx,x);close(cy,y);verifyCorners([u-x,v-y,w,d],angle*Math.PI/180,h,6.5);
 }
 assert.ok(n>10);assert.equal(result.length,n);
});
test('boxes, hit testing on all four edges and walks follow every plot of the present atlas',needs(view,binding),()=>{
 let trips=0;
 for(const [i,h] of houses.entries()){
  const [x,z,a,b,r]=h;
  verifyCorners(boxSize(h,1),-r,h,1);
  for(const [u,v] of [[a,0],[0,b],[-a,0],[0,-b]])for(const t of [.999,1.001]){
   assert.equal(insideBox(h,[x+t*(u*Math.cos(r)+v*Math.sin(r)),z+t*(v*Math.cos(r)-u*Math.sin(r))]),t<1);
  }
  for(const [k,[j]] of [...parcels[i][14],...network.goods.map(g=>g[i])].entries()){
   const path=route(network,i,k);
   assert.equal(path.length>0,j>=0);assert.deepEqual(path,servicePath(network,i,k));
   if(path.length)trips++;
  }
 }
 assert.ok(trips>0);
});
test('model plots open by ID and exclude false street links',dated(),async()=>{
 const {open,get,find,location,draw}=await mount();
 let self=0,missing=0,trips=0;
 for(const i of houses.keys()){
  open('plot-'+i);
  const panel=get('detail').children;
  assert.equal(find('detail','Open plot').href,'../Reconstruction.html#'+parcels[i][0]);
  let enabled=0;
  for(const [k,[j,m]] of [...parcels[i][14],...network.goods.map(g=>g[i])].entries()){
   if(j<0||m==null){missing++;continue}
   if(j===i){self++;continue}
   enabled++;trips++;
   assert.ok(route(network,i,k).length);
  }
  assert.equal(panel.filter(b=>b['aria-pressed']!=null).length,enabled);
 }
 assert.deepEqual([self,missing,trips],[881,554*7,30556]);
 open('plot-2190');draw();
 const canvas=get('map'),pointer={clientX:3000,clientY:3000,pointerId:1};
 canvas.onpointerdown(pointer);canvas.onpointerup(pointer);
 assert.equal(location.hash,'#plot-2190');
 find('detail','Food · 101').onclick();assert.equal(location.hash,'#plot-2190-food');
 find('detail','Visit Plot 2673').onclick();assert.equal(location.hash,'#plot-2673');
});
test('all unplaced records link to reviews, clear departures link back',dated(),async()=>{
 const {get,open,find,location}=await mount();
 let missing=0,context=0;
 for(const f of finds){
  open(f.id);
  if(!f.marker){
   missing++;const link=find('detail','Location and dating review');assert.ok(existsSync(new URL(link.href,root)));
   if(find('detail','View ')){context++;find('detail','View ').onclick();assert.ok(finds.some(r=>r.marker&&'#'+r.id===location.hash))}
  }
 }
 assert.deepEqual([missing,context],[37,9]);
 for(const pair of report.changed)for(const t of pair){
  open('walk-'+t.seq);const other=pair.find(k=>k.seq!==t.seq);
  find('detail','Compare #'+other.seq+' ').onclick();
  assert.equal(location.hash,'#walk-'+other.seq);
 }
 for(const q of ['Konstantinoupoleos','Monastiriou','Apellou','Evripidou','plot 2190']){
  get('search').value=q;get('search').oninput();
  assert.ok(get('results').children.some(b=>b.dataset.id),q);
 }
});
test('invalid overlays fail closed',needs(...files),async()=>{
 const stale=await mount(true);
 assert.match(stale.get('loading').textContent,/atlas has changed/);
});
