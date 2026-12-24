// Rooms and models that arrive during play may bring a material no shader has
// been made for. Drawn at once, the page stands still until the driver has
// linked it, up to half a second. So such a mesh waits unseen for the few
// frames that the driver needs beside us.
export function createLateShaders({programOf,compile,all=()=>[],asked=new WeakSet(),longest=20,clock=()=>performance.now()/1000}){
  const fresh=[],waiting=[],changes=new Map();
  const mats=o=>Array.isArray(o.material)?o.material:[o.material];
  // Known is not enough: the next tile of the same stuff arrives while the driver still links the first one's.
  // Nor is linked: the first question to a program waits for all that the graphics process has before it.
  const linked=m=>!m||!!programOf(m)&&asked.has(programOf(m)),ready=m=>!m||!!programOf(m)?.isReady();
  let next=0;
  /** Asks what is linked and was never asked: whatever is asked here will not be asked in the middle of a picture. */
  function ask(){
    const list=all(),end=clock()+.001;
    for(let i=list.length;i>0;i--){
      const p=list[next=(next+1)%list.length];
      if(asked.has(p)||!p.isReady())continue;
      asked.add(p);p.getUniforms();if(clock()>end)return true;
    }
    return false;
  }
  const stats={held:0,waiting:0,changed:0,forced:[]};
  return {stats,
    /** Call for a mesh that was just prepared. Holds it back if it must wait. */
    hold(o){
      if(!o.layers.mask||mats(o).every(linked))return false;
      fresh.push(o);waiting.push({o,mask:o.layers.mask,since:clock(),seen:false});o.layers.mask=0;stats.held++;return true;
    },
    /** A material in use is to get another program: `on(true)` asks for it, `on(false)` goes back. The old one
     *  draws until the new one is linked. `keep` and `use` get and set the program that draws. */
    change(m,o,on,{keep,use}){if(!changes.has(m)){changes.set(m,{o,on,keep,use,since:clock()});stats.changed++}},
    /** Once a frame, before drawing. Returns true when something came into view. */
    update(){
      let read=false;
      if(fresh.length){
        const asking=fresh.splice(0);
        try{compile(asking)}catch(e){console.warn('[shaders] late compile',e)}
        // Nothing is compiled while a mirror picture is half drawn: what got no program is asked for again.
        for(const o of asking)if(o.layers.mask===0&&mats(o).some(m=>m&&!programOf(m)))fresh.push(o);
      }
      for(const [m,c] of changes){
        if(!c.next){
          const old=c.keep(m);c.on(true);try{compile([c.o])}catch(e){console.warn('[shaders] late change',e)}
          const now=programOf(m);if(now&&now!==old){c.next=now;c.on(false);c.use(m,old)}
          else if(clock()-c.since>longest)changes.delete(m);else c.on(false);
          continue;
        }
        const late=clock()-c.since>longest;if(!late&&!c.next.isReady())continue;
        if(!late&&!asked.has(c.next)){if(!read){read=true;asked.add(c.next);c.next.getUniforms?.()}continue}
        c.on(true);changes.delete(m);
      }
      let shown=false;
      for(let i=waiting.length-1;i>=0;i--){
        const w=waiting[i],late=clock()-w.since>longest;
        // Always at least one frame, so that the driver can start.
        if(!w.seen){w.seen=true;continue}if(!late&&!mats(w.o).every(ready))continue;
        // The first question to a new program takes long: one of them a frame.
        const fresh=!late&&mats(w.o).map(m=>m&&programOf(m)).find(p=>p&&!asked.has(p));
        if(fresh){if(read)continue;read=true;asked.add(fresh);fresh.getUniforms?.();if(!mats(w.o).every(linked))continue}
        if(late)stats.forced.push(mats(w.o).map(m=>m?.name+(m&&programOf(m)?'':' without a program')).join());
        w.o.layers.mask=w.mask;waiting.splice(i,1);shown=true;
      }
      if(!read)ask();
      stats.waiting=waiting.length;return shown;
    }};
}
