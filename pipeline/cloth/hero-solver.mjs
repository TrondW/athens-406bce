// node pipeline/cloth/hero-solver.mjs        pipeline/cloth/hero-solver.c → assets/dress/hero-solver.wasm
//
// clang (the one of the Mac) turns the one C file into an object. It calls nothing outside and has no static data, so with
// the sections for a linker taken out it is a whole module; its memory comes from JavaScript.
import {execFileSync} from 'node:child_process';import {readFileSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const HERE=path.dirname(fileURLToPath(import.meta.url)),out=path.join(tmpdir(),`hero-solver-${process.pid}.o`);
execFileSync('clang',['--target=wasm32','-msimd128','-O3','-ffast-math','-fno-builtin','-Wall','-c',path.join(HERE,'hero-solver.c'),'-o',out],{stdio:'inherit'});
const b=readFileSync(out),parts=[b.subarray(0,8)];rmSync(out);let i=8;
while(i<b.length){const kind=b[i];let n=0,s=0,j=i+1,c;do{c=b[j++];n|=(c&127)<<s;s+=7}while(c>127);if(kind!==0)parts.push(b.subarray(i,j+n));i=j+n}
const m=Buffer.concat(parts),asks=WebAssembly.Module.imports(new WebAssembly.Module(m)).map(a=>a.name);
if(asks.some(a=>!/^__(linear_memory|stack_pointer|indirect_function_table)$/.test(a)))throw Error('It asks for more than memory: '+asks);
writeFileSync(path.join(HERE,'../../assets/dress/hero-solver.wasm'),m);console.log(m.length,'bytes',WebAssembly.Module.exports(new WebAssembly.Module(m)).map(e=>e.name).join(' '));
