// What the renderer decided for each mesh of the running city, and whether a change of code altered it.
//   node …/bin/shoot.mjs COPY OUT --js tools/render-roles.js "view…" > page.log
//   node tools/render-roles.mjs take page.log record.json       keep the record of that page
//   node tools/render-roles.mjs compare before.json after.json  list the differences, exit 1 if there are any
//   node tools/render-roles.mjs names record.json               who is still judged by name, and which names mislead;
//                                                               exit 1 above the budget in tools/render-roles.json
//   node …/bin/shoot.mjs COPY OUT --js tools/render-names.js "view…" > walk.log
//   node tools/render-roles.mjs rooms walk.log [before.log]     the same count after walking into the temples and houses;
//                                                               with an older log also what changed for the fires, the
//                                                               lit windows, the far forms and the dressing of the walls
import {readFileSync,writeFileSync} from 'node:fs';
const [job,a,b]=process.argv.slice(2);
if(job==='take'){
  const line=readFileSync(a,'utf8').split('\n').find(l=>l.startsWith('js: '));
  if(!line)throw Error('the page returned no record');
  const data=JSON.parse(line.slice(4));
  writeFileSync(b,JSON.stringify(data));
  console.log(data.meshes.length,'meshes,',new Set(data.meshes.map(m=>m.surface)).size,'surfaces, streamer',data.streamer,JSON.stringify(data.counts??{}),JSON.stringify(data.materials??{}));
}else if(job==='compare'){
  const fields=['cast','caster','receive','street','list','far','batch','depth','walk','surface'];
  const read=f=>{const m=new Map();for(const r of JSON.parse(readFileSync(f)).meshes){const k=[r.path,r.name,r.kind,r.size].join(' § ');(m.get(k)??m.set(k,[]).get(k)).push(r)}return m};
  const x=read(a),y=read(b),kinds=new Map();let same=0,gone=0,come=0;
  const note=(kind,where)=>{(kinds.get(kind)??kinds.set(kind,[]).get(kind)).push(where)};
  for(const k of new Set([...x.keys(),...y.keys()])){
    const p=x.get(k)??[],q=y.get(k)??[];
    const row=r=>JSON.stringify(fields.map(f=>r[f])),left=q.map(row),rest=[];
    for(const r of p){const i=left.indexOf(row(r));if(i<0)rest.push(r);else{left.splice(i,1);same++}}
    const others=q.filter(r=>{const i=left.indexOf(row(r));if(i<0)return false;left.splice(i,1);return true});
    rest.forEach((r,i)=>{const s=others[i];if(!s){gone++;note('only before',k);return}
      for(const f of fields)if(r[f]!==s[f])note(f+': '+String(r[f]).slice(0,170)+'  ->  '+String(s[f]).slice(0,170),k)});
    for(const r of others.slice(rest.length)){come++;note('only after',k)}
  }
  for(const [kind,where] of [...kinds].sort((p,q)=>q[1].length-p[1].length).slice(0,80))console.log(where.length,'×',kind,'\n     ',where.slice(0,3).join('\n      '));
  console.log(same,'meshes the same,',gone,'only before,',come,'only after,',kinds.size,'kinds of difference');
  process.exit(kinds.size?1:0);
}else if(job==='names'){
  const d=JSON.parse(readFileSync(a)),plain=s=>s.replace(/:[ct]-?\d+_-?\d+/g,'').replace(/\d+/g,'#');
  const tally=(title,rows)=>{const m=new Map();for(const r of rows)m.set(r,(m.get(r)??0)+1);
    console.log(title,rows.length);for(const [k,n] of [...m].sort((p,q)=>q[1]-p[1]))console.log('  ',n,k)};
  const mesh=r=>plain(r.name||r.path.split('/').at(-1)+'/')+' ',j=JSON.stringify;
  tally('meshes judged by name:',d.meshes.filter(r=>r.role?.by==='name').map(r=>mesh(r)+j(r.role.role)));
  tally('meshes whose name says otherwise:',d.meshes.filter(r=>r.role?.name).map(r=>mesh(r)+j(r.role.role)+' name: '+j(r.role.name)));
  tally('materials judged by name:',d.finishes.filter(r=>r.by==='name').map(r=>r.material+' '+j(r.finish)+' on '+plain(r.mesh)));
  tally('materials whose name says otherwise:',d.finishes.filter(r=>r.name).map(r=>r.material+' '+j(r.finish)+' name: '+j(r.name)));
  const budget=JSON.parse(readFileSync(new URL('./render-roles.json',import.meta.url))).page;
  const over=d.counts.name>budget.meshes||d.materials.name>budget.materials;
  console.log(d.counts.name,'of',budget.meshes,'meshes,',d.materials.name,'of',budget.materials,'materials allowed by name');
  process.exit(over?1:0);
}else if(job==='rooms'){
  const read=f=>JSON.parse(readFileSync(f,'utf8').split('\n').find(l=>l.startsWith('js: ')).slice(4)),d=read(a);
  let meshes=0,materials=0;
  for(const v of d.visits){meshes+=v.meshes.length;materials+=v.materials.length;
    console.log(v.id.padEnd(24),v.fresh,'new meshes,',v.meshes.length,'judged by name,',v.materials.length,'materials',[...new Set([...v.meshes,...v.materials])].slice(0,6).join(', '))}
  if(b){
    // Numbered names share a line; a line is listed only if its tally changed.
    const old=read(b),kinds=new Map(),tally=(x,of)=>{const m=new Map();for(const r of x.rows){const k=[r.path,r.name,r.material].join(' § ').replace(/\d+/g,'#'),t=m.get(k)??m.set(k,{r,n:{}}).get(k),v=of(r);t.n[v]=(t.n[v]??0)+r.n}return m};
    console.log('fires',old.lamps.length,'->',d.lamps.length,JSON.stringify(old.lamps)===JSON.stringify(d.lamps)?'the same':'DIFFERENT','; lit windows',old.windows,'->',d.windows);
    for(const [f,of] of [['far form',r=>r.suits],['wall dressing',r=>r.sort?.[0]??'left out']]){
      const x=tally(old,of),y=tally(d,of),show=n=>Object.keys(n).sort().join(' and ');
      for(const [k,{r,n}] of y){const p=x.get(k);if(!p||show(p.n)===show(n))continue;
        const g=f+': '+show(p.n)+' -> '+show(n)+' '+r.finish.kind;(kinds.get(g)??kinds.set(g,new Set()).get(g)).add((r.name||r.path.split('/').at(-1)+'/').replace(/\d+/g,'#'))}}
    for(const [k,names] of [...kinds].sort())console.log(k,names.size,[...names].slice(0,14).join(', '));
  }
  const budget=JSON.parse(readFileSync(new URL('./render-roles.json',import.meta.url))).rooms;
  console.log(meshes,'of',budget.meshes,'meshes,',materials,'of',budget.materials,'materials allowed by name');
  process.exit(meshes>budget.meshes||materials>budget.materials?1:0);
}else throw Error('take, compare, names or rooms');
