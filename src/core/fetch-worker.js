// Reads the files of the city into the browser's store while the page builds the city.
// A page whose own thread is busy starts no new request: with <link rel=preload> alone the
// network stood still for half a minute, and the city then waited for its people. Whatever the
// page asks for later is already here, or on its way.
self.onmessage=async({data:{files,lanes=6}})=>{
  const left=[...files],read=async()=>{
    for(let f;(f=left.shift());)try{
      const r=await fetch(f),from=r.body?.getReader();if(!from)continue;
      while(!(await from.read()).done){}
      self.postMessage('came');
    }catch{}
  };
  await Promise.all(Array.from({length:lanes},read));
  self.postMessage('read');self.close();
};
