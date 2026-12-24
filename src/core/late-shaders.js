// Rooms and models that arrive during play may bring a material no shader has
// been made for. Drawn at once, the page stands still until the driver has
// linked it, up to half a second. So such a mesh waits unseen for the few
// frames that the driver needs beside us.
export function createLateShaders({programOf,compile,longest=240}){
  const fresh=[],waiting=[];
  const mats=o=>Array.isArray(o.material)?o.material:[o.material];
  const asked=new WeakSet();
  const stats={held:0,waiting:0};
  return {stats,
    /** Call for a mesh that was just prepared. Holds it back if it must wait. */
    hold(o){
      if(!o.layers.mask||mats(o).every(m=>!m||programOf(m)))return false;
      fresh.push(o);waiting.push({o,mask:o.layers.mask,age:0});o.layers.mask=0;stats.held++;return true;
    },
    /** Once a frame, before drawing. Returns true when something came into view. */
    update(){
      let read=false;
      if(fresh.length)try{compile(fresh.splice(0))}catch(e){console.warn('[shaders] late compile',e)}
      let shown=false;
      for(let i=waiting.length-1;i>=0;i--){
        const w=waiting[i];
        // Always at least one frame, so that the driver can start.
        if(!w.age++||w.age<longest&&!mats(w.o).every(m=>!m||programOf(m)?.isReady()))continue;
        // The first question to a new program takes long: one of them a frame.
        const fresh=w.age<longest&&mats(w.o).map(m=>m&&programOf(m)).find(p=>p?.getUniforms&&!asked.has(p));
        if(fresh){if(!read){read=true;asked.add(fresh);fresh.getUniforms()}continue}
        w.o.layers.mask=w.mask;waiting.splice(i,1);shown=true;
      }
      stats.waiting=waiting.length;return shown;
    }};
}
