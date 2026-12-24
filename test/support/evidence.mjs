// Records of dated walks, probes and pictures lie in docs/coordination. Most
// of them are large and stay out of the repository, so a clean checkout does
// not have them. A check that needs one says which and skips. It must not stop
// the whole file while loading. With the file there it runs in full.
//
//   test('…',needs(evidence('walk-20261218.json')),()=>{…});
//
// Paths are relative to the root of the checkout.
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const at=path=>new URL('../../'+path,import.meta.url);
export const evidence=name=>'docs/coordination/evidence/'+name;
export const present=path=>existsSync(at(path));
export const digest=path=>createHash('sha256').update(readFileSync(at(path))).digest('hex');

// Options for test(): empty when every file is here.
export function needs(...files){
  const gone=files.filter(path=>!present(path));
  return gone.length?{skip:`evidence ${gone.join(', ')} ${gone.length>1?'are':'is'} not in this checkout`}:{};
}

// A record made with one state of the city proves nothing about a later one.
// `sources` returns {path: sha256} as written down with the record. When one of
// them has changed, the check says so and names the tool that makes a new one.
export function snapshot({made,sources,tool},...files){
  const gone=needs(...files);
  if(gone.skip)return gone;
  const changed=Object.entries(sources()).flatMap(([path,sha])=>present(path)&&digest(path)===sha?[]:[path]);
  return changed.length?{skip:`snapshot of ${made}, the city has changed since (${changed.join(', ')}): rerun ${tool}`}:{};
}

// Contents of a JSON record, or undefined in a checkout without it.
export const record=path=>present(path)?JSON.parse(readFileSync(at(path),'utf8')):undefined;

// A module kept with the evidence, or one that reads some of it while loading.
// Without those files the result has no exports.
export const optional=(path,...files)=>[path,...files].every(present)?import(at(path)):{};
