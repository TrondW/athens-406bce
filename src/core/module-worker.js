// Page import maps do not reach workers, so a worker cannot load a module that
// says `import … from 'three'`. This reads a module and everything it imports,
// writes full addresses in place of the names, and starts a worker on the
// result. A module that asks for its own address (import.meta.url) gets the
// real one, not that of its copy. The modules must not import each other in a circle.
// The name follows `from`, or `import` itself. Any other string in the module,
// such as the first one of an exported table, is not a module.
export const named=/((?:^|[;\n}])\s*(?:(?:import|export)\b[^'"();=]*?\bfrom|import)\s*)(['"])([^'"\n]+)\2/g;
export async function moduleWorker(entry,base=import.meta.url){
  const urls=new Map(),blobs=[];
  const load=address=>{
    if(!urls.has(address))urls.set(address,(async()=>{
      // The library itself needs no change, but for its part that names another part.
      if(/\/three\.(?!tsl)[a-z]+\.js$/.test(address))return address;
      const answer=await fetch(address);if(!answer.ok)throw new Error(address+' '+answer.status);
      const text=await answer.text(),names=new Map();
      for(const [,,,name] of text.matchAll(named))names.set(name,/^[./]/.test(name)?new URL(name,address).href:import.meta.resolve(name));
      const at=new Map();for(const [name,full] of names)at.set(name,await load(full));
      const url=URL.createObjectURL(new Blob([text.replace(named,(all,head,quote,name)=>head+quote+at.get(name)+quote).replaceAll('import.meta.url',JSON.stringify(address))],{type:'text/javascript'}));
      blobs.push(url);return url;
    })());
    return urls.get(address);
  };
  const worker=new Worker(await load(new URL(entry,base).href),{type:'module'});
  // The worker says 'ready' once its modules have loaded.
  await new Promise((yes,no)=>{worker.onmessage=yes;worker.onerror=e=>{e.preventDefault?.();no(new Error(e.message||'worker did not start'))}});
  blobs.forEach(URL.revokeObjectURL);
  return worker;
}
