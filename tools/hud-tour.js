// Every screen of the game by name, for the desk page (tools/hud-desk.html):
//   await HUD.show('satchel')     opens it as the game does and waits until it stands still
//   HUD.faults()                  words that are too small, cut off, off the screen, or lie on each other
export const works={brick:{},tiles:{},well:{},ridge:{},'g-caulk':{},'g-measure':{},'g-haul':{},'g-lamp':{},'w-ration':{},'w-chorus':{},'w-lever':{},'d-torch':{},'d-boat':{},Wheel:{kind:'skyphos'},Paint:{subject:'owl'},Kiln:{},Row:{},Quay:{},Stele:{},Press:{},Bowl:{},Band:{},Bread:{},Coins:{}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export function tour(HUD){
  const L=()=>HUD.xp.game.life;
  const clear=()=>{document.getElementById('sheet')?.remove();const l=L();l.close?.();if(l.job){l.job.gone?.();l.job.end?.();l.job=null}HUD.xp.closeMenu();HUD.map.setOpen(false);HUD.xp.hint.hidden=true;l.host.free('life')};
  const pages={
    walk(){HUD.tick(.6)},
    look(){HUD.xp.about.toggle();HUD.tick(.8)},
    satchel(){const m=L().mine('market');m.owlDue=false;m.owl=true;L().key('KeyI')},
    async stall(){const {stall}=await import('/src/life/market/stall-page.js'),{sellers}=await import('/src/life/market/sellers.js');stall(L(),sellers[0])},
    home(){const m=L().mine('home');m.stage=2;L().flags['home:deed']='half';L().key('KeyH')},
    async night(){(await import('/src/life/home/night.js')).night(L(),{home:true,text:'He slept under his own roof.',where:'home'})},
    async asleep(){await pages.night();document.querySelector('.night-go').click()},
    async morning(){await pages.asleep();await wait(500);HUD.tick(1)},
    async days(){const d=await import('/src/life/days/index.js');d.page(L(),d.deck[0])},
    people(){HUD.xp.openMenu('people')},city(){HUD.xp.openMenu('city')},book(){HUD.xp.openMenu('book')},now(){HUD.xp.openMenu('now')},
    // The same page two months on: a house half built, work, and people.
    later(){const l=L(),h=l.mine('home'),p=l.mine('people');Object.assign(h,{stage:3,people:['mikon'],parts:4});l.flags['home:deed']='parts';l.name.add('potters',30,'');l.s.slot=Math.max(l.s.slot,60);l.s.job='wheel';p.nb.sostratos={met:58,n:4,m:'yes',at:58,self:0,news:0};HUD.xp.openMenu('now')},
    async dawn(){const m=await import('/src/life/hud/index.js');L().s.job='wheel';m.morning(L(),[{kind:'feast',text:'Soon: the Lenaia.',waits:true},{kind:'work',text:'Throwing at Menon’s wheel, five days: 2 drachmas 3 obols.',obols:15},{kind:'food',text:'Bread for two: 5 obols.',obols:-5},{kind:'spoilt',text:'Small fish: gone off.'},{kind:'home',text:'Two neighbours worked on the house with him.'},{kind:'debt',text:'18 obols to Nikostratos tomorrow, on the old and new day.',waits:true}])},
    // Every small picture, and the wide ones, on one sheet.
    async sketches(){const {names,paint}=await import('/src/life/hud/sketch.js'),d=document.createElement('div');d.id='sheet';d.style.cssText='position:fixed;inset:0;z-index:99;background:#f6efdf;overflow:auto;display:flex;flex-wrap:wrap;gap:8px;padding:8px;align-content:start';document.body.append(d);
      const one=(n,o,w,h,big)=>{const c=document.createElement('canvas');c.style.cssText=`width:${w}px;height:${h}px`;d.append(c);paint(c,n,o,{big})};for(const s of [0,1,2,5,7])one('house',{stage:s,building:s===2},132,96);for(const n of names)if(n!=='house')one(n,{},132,96);one('person',{sex:'women'},132,96);for(const n of ['wheel','row','feast','market','hunger','quay','band','kiln','ship','walk'])one(n,{},460,130,true)},
    climb(){const w=HUD.walker,was=w.hero;w.hero={offer:'Climb the ladder',horse:null,act(){}};HUD.tick(.5);setTimeout(()=>{w.hero=was},900)},settings(){HUD.xp.openMenu('settings')},controls(){HUD.xp.openMenu('controls')},menu(){HUD.xp.openMenu()},
    map(){HUD.map.setOpen(true)},
    court(){L().work('Court',{},()=>{})},
    async strip(){const {strip}=await import('/src/life/people/strip.js');strip(L(),{who:['x'],beats:[['x','You’re from the house beside Myrto. I saw you carry the door.'],{choose:'x',options:[{say:'It was heavier than it looked.',value:'a'},{say:'I have to go on.',value:'end'}]}]},{names:{x:'Kephisias'}})},
  };
  return {
    names:[...Object.keys(pages),...Object.keys(works)],
    async show(name,ms=450){
      clear();if(!L().open)L().begin();if(L().purse.obols<60)L().give({obols:90,goods:{bread:3,figs:4,olives:2,jug:1}});HUD.hour(10);
      if(pages[name])await pages[name]();else{await L().work(name,works[name]??{},()=>{});if(L().job?.stage==='open')L().job.start()}
      HUD.tick(.3);await wait(ms);return this.faults();
    },
    faults(){
      const out=[],seen=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&+s.opacity>.05&&e.getClientRects().length?r:null};
      for(const e of document.querySelectorAll('.xp *,.map *')){
        const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own&&e.tagName!=='BUTTON')continue;const r=seen(e);if(!r)continue;
        const t=(e.textContent??'').trim().replace(/\s+/g,' ').slice(0,28),px=parseFloat(getComputedStyle(e).fontSize),top=e.closest('.leaf,.hand,.craft,.menu,.court,.dress,.map,.people-strip'),front=document.elementFromPoint(Math.min(innerWidth-2,Math.max(1,r.left+r.width/2)),Math.min(innerHeight-2,Math.max(1,r.top+r.height/2)));
        if(!top&&document.querySelector('.leaf,.hand,.craft,.court,.dress,.menu:not([hidden])'))continue;
        if(own&&px<15.5)out.push('small '+px.toFixed(1)+' '+t);
        if(r.left<-1||r.right>innerWidth+1)out.push('off '+t);
        if(own&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='hidden')out.push('cut '+t);
        if(e.tagName==='BUTTON'&&HUD.xp.touch.on&&r.height<43)out.push('low '+Math.round(r.height)+' '+t);
        if(e.tagName==='BUTTON'&&front&&r.top>0&&r.bottom<innerHeight&&!e.contains(front)&&!front.contains(e))out.push('under '+t+' < '+(front.className||front.tagName));
      }
      return [...new Set(out)].slice(0,14).join(' | ')||'fine';
    },
  };
}
