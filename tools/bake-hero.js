// Runs in the page of the city, for tools/bake-shaders.mjs: Lykos puts on everything that a part can draw, holds a thing of each
// kind, drinks, pays and eats, tries a tunic on at the stall, looks at himself on the page of his clothes, rides and swims. Each is
// drawn for some pictures from near, from the walk's distance and from far, by day and by lamp. What the card has not drawn here
// halts the picture when it is first seen in play.
//   (await import('/tools/bake-hero.js')).round({say}) → {stops, slowest: [[ms, what]…]}: the longest picture at each stop
//   round({hours:[]})  only the stalls, his clothes, the ride and the swim: a minute instead of eight
// In a running game, without a bake, the same list tells what still halts at its first use.
const wait=ms=>new Promise(done=>setTimeout(done,ms)),frame=()=>new Promise(done=>requestAnimationFrame(done));
/** Outfits in which every garment that can be drawn is worn at least once. */
export function outfits({wear,places},canDraw){
  const by=Object.fromEntries(places.map(p=>[p,wear.filter(w=>w.place===p&&canDraw(w.id)).map(w=>w.id)])),n=Math.max(...Object.values(by).map(l=>l.length));
  // Every second one without a mantle, so that tunic and belt are drawn too; after it the mantles again.
  const at=(p,i)=>by[p][i%by[p].length]??null,list=[];for(let i=0;i<n;i++)list.push(Object.fromEntries(places.map(p=>[p,p==='mantle'?null:at(p,i)])));
  by.mantle.forEach((m,i)=>list.push({...list[i%n],mantle:m}));return list;
}
export async function round({hours=[11,21.5],place=[-352,-405,2.6],rides=[-1060,-470,-1.4],sea=[[-6900,3500],[-7400,2900]],say=()=>{}}={}){
  const {walker:w,game}=__VISIT,engine=__ATHENS,slowest=[];let stops=0;
  w.showAvatar=true;await w.callHero?.();const hero=w.hero,{body}=hero,film=hero.film;
  const [catalogue,{canDraw}]=await Promise.all([import('/src/life/wear/catalogue.js'),import('/src/game/hero-wear.js')]);
  // How far the lens is, for his levels of detail only.
  const lens=far=>{hero.film=()=>({eye:{x:hero.position.x+far,y:hero.position.y+1.5,z:hero.position.z},fov:56})};
  const settle=async()=>{for(let i=0;i<40&&((engine.lateShaders?.stats.waiting??0)+(engine.streams?.pending??0));i++)await wait(250)};
  const stop=async(name,f,ms=500)=>{let worst=0,last=performance.now(),on=true;(async()=>{while(on){await frame();const n=performance.now();worst=Math.max(worst,n-last);last=n}})();
    try{await f?.();await wait(ms)}catch(e){say(`${name}: ${e.message}`)}on=false;stops++;slowest.push([Math.round(worst),name]);say(`${name} ${worst.toFixed(0)} ms`)};
  const go=async(x,z,yaw)=>{w.enterAt(x,z,yaw,0);await wait(2500);await settle()};
  // An hour that lies behind the clock is the next day, and the next day begins with the page of the morning.
  const hourIs=async h=>{__setHour(h);await wait(1500);for(let i=0;i<4&&game?.life?.screen;i++){game.life.close();await wait(700)}__setHour(h)};
  // The page is in the document before it is seen (it waits for the lens), and what is not seen has no innerText.
  const press=async(t,ms=700)=>{let b;for(let i=0;i<24&&!b;i++){b=[...document.querySelectorAll('.leaf button')].find(b=>b.textContent.trim().toLowerCase().startsWith(t.toLowerCase()));if(!b)await wait(250)}if(!b)return say('no button '+t);b.click();await wait(ms)};
  const before={...body.wardrobe.wanted},hour=__getHour?.()??17.75;w.setThirdPerson(true);
  try{
    const dressed=async h=>{
      await hourIs(h);await go(...place);const by=h>19?'lamp':'day';
      for(const [i,o] of outfits(catalogue,canDraw).entries()){
        const what=Object.values(o).filter(Boolean).join(' ');
        await stop(`${by}: ${what}`,()=>body.dress(o));
        // All distances for the first of each kind of cut; for the others the one of the walk will do.
        for(const far of i%3?[1]:[1,4,12])await stop(`${by}: ${what}, from ${far} m`,()=>lens(far),600);lens(4);
      }
      await body.dress(catalogue.PICTURE);
      for(const id of ['jug','hydria','pot','coals','oil'])await stop(`${by}: holds ${id}`,()=>hero.hold(id),900);await hero.hold(null);
      for(const g of ['drink','sip','pay','eat','staff'])await stop(`${by}: ${g}`,()=>hero.play(g),2600);
      lens(1);await stop(`${by}: speaks`,()=>hero.body.face.act.say('Good day. I came in with the grain ship.'),1500);lens(4);
    };
    if(hours.length)await dressed(hours[0]);
    // At the stall and before his clothes: the cloth he holds up, the light of the page.
    const life=game?.life;
    if(life){
      await go(-344.4,-377.4,3.14);hero.film=film;
      const [{fitting},{sellers},{railOf,promised},{clothes}]=await Promise.all([import('/src/life/wear/fitting.js'),import('/src/life/market/sellers.js'),import('/src/life/wear/shops.js'),import('/src/life/wear/wardrobe-page.js')]),slot=life.s.slot;
      // One piece of each kind, off whichever rail has one that he does not own.
      for(const place of catalogue.places){
        const [s,x]=sellers.map(s=>[s,railOf(s.id,slot,life.wear).find(x=>x.place===place&&!promised(x,slot)&&canDraw(x.id))]).find(([,x])=>x)??[];if(!x){say('no stall has anything for: '+place);continue}
        await stop(`the stall of ${s.id}: ${x.id} held`,()=>fitting(life,s,{pick:x.id}),3500);
        await stop(`the stall: ${x.id} tried on`,()=>press(place==='hand'?'Take it in':'Try '),4200);await stop(`the stall: ${x.id} off again`,()=>press(place==='hand'?'Put it back':'Take '),3500);
        life.close();await wait(1500);
      }
      await stop('his clothes',()=>clothes(life),3000);life.close();await wait(1500);
    }
    await go(...rides);
    const k=hero.horse;await stop('the horse',async()=>{if(!k)return;if(!k.body)await k.load();k.mount();for(let i=0;i<60&&!k.ridden;i++)await wait(250)},2500);if(!k?.ridden)say('no ride: '+k?.state);k?.dismount?.();await wait(4000);k?.away?.();
    // Along the shore he goes to where he cannot stand. The floor of the game lies 1.31 m under the water at most.
    const deep=()=>{const down=(x,z)=>w.seaLevel-w._groundYAt(x,z);for(const [x,z] of sea)for(let r=0;r<2600;r+=12)for(let a=0;a<24;a++){const X=x+r*Math.cos(a*Math.PI/12),Z=z+r*Math.sin(a*Math.PI/12);if(down(X,Z)>1.29&&down(X+9,Z)>1.29&&down(X,Z+9)>1.29)return [X,Z]}return null},at=deep();
    if(at){await go(...at,0);await stop('swims',()=>wait(2500),1500);if(!hero.swim?.on)say('no swimming at '+at.map(Math.round))}else say('no deep water found');
    // The lamp last: after it a new day would begin.
    for(const h of hours.slice(1))await dressed(h);
  }finally{hero.film=film;await hero.hold(null);await body.dress(before);__setHour(hour)}
  return {stops,slowest:slowest.sort((a,b)=>b[0]-a[0]).slice(0,25)};
}
