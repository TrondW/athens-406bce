// Into the running story, for the shots of games.py: node ask.mjs $PWD game =…/opening.js 60
await (
(async()=>{
  const x=__VISIT;if(!x.game?.on)await x.playStory('begin');const g=x.game,T=await import('/src/game/story-text.js'),A=await import('/src/game/story-acts.js'),side=(await import('/src/game/story-side.js')).spots,K=(await import('/src/game/packs.js')).packed??{};
  window.__WALKER.showAvatar=true;await window.__WALKER.callHero?.();window.__WALKER.setThirdPerson(true);
  const sleep=s=>new Promise(r=>setTimeout(r,s*1000));
  const S=globalThis.__SC={x,g,T,A,sleep,side,
    async act(n,quest,step){if(g.talk.open)g.talk.close();const o=__ATHENS.floatingOrigin;if(!isFinite(o.offsetX)){o.offsetX=o.offsetZ=0;__ATHENS.camera.position.set(0,5,0);__ATHENS.camera.quaternion.identity();__ATHENS.worldRoot.position.set(0,0,0)}if(!g.on||g.state.act!==n||quest){g.begin(n);for(let i=0;i<90&&!g.cardEl.hidden;i++){if(!g.lifting){g.deck&&(g.deck.length=1);g.cardT=9;g.nextCard()}await sleep(.25)}}
      if(quest){const q=g.quests.byId.get(quest);g.state.step[quest]=q.steps.findIndex(s=>s.id===step)}return [g.state.act,g.on,g.cardEl.hidden]},
    async hill(){for(let i=0;i<100;i++){const w=x.walker.worldPos;if(Math.hypot(w.x-A.spots.place[0],w.z-A.spots.place[1])>30)x.walker.enterAt(...A.spots.place,0,0);if(g.assembly?.men?.length>600)break;await sleep(.25)}return [g.assembly?.men?.length,[...g.holds],x.walker.worldPos.x]},
    async at(p,yaw=0,hour){if(hour!=null)x.setTime(hour);x.walker.enterAt(p[0],p[1],yaw,-.02);await sleep(2.5);return [x.walker.worldPos.x,x.walker.worldPos.z]},
    async talk(id){if(g.talk.open)g.talk.close();const s=T.scenes[id]??{};if(s.place)for(let i=0;i<60&&!(g.assembly?.men?.length>300);i++)await sleep(.25);if(s.place)g.assembly?.enter?.(s.place);g._talk(id,()=>{});await sleep(1.6);return S.now()},
    now(){const h=g.hero,s=g.cast.people.get('lykos'),e=g.talk.open?g.talk._eyes('lykos'):null;return {open:g.talk.open,id:g.talk.id,shot:g.talk.shot,away:h?.away,vis:h?.visible,scene:!!h?.scene,ms:+(h?.ms??0).toFixed(2),p:s?.p&&[s.p.act,+s.p.x.toFixed(2),+s.p.y.toFixed(2),+s.p.z.toFixed(2),s.p.shown],eye:e&&[e.x,e.y,e.z].map(v=>+v?.toFixed(2)),beat:g.talk.beat&&(g.talk.beat.text??g.talk.beat.say??g.talk.beat.kind)}},
    /** A picture of this kind now, whatever the beat is; the beat waits. */
    shot(k){const t=g.talk;t.wait=1e9;t.t=0;t.shoot(k);t.sinceCut=0;return [t.shot,!!t.frame,t.frame&&t.frame.fov]},
    /** Beats on until the text is there. */
    async to(text){const t=g.talk;for(let i=0;i<90&&t.open;i++){const b=t.beat,s=b?.text??b?.say??'';if(s.includes(text))break;if(b?.kind==='choice')t.pick(0);else{t.t=9;t.wait=1e9;t.next()}await sleep(.05)}t.wait=1e9;return S.now()},
    /** One of the works, at its place, with the things of its quest there. */
    async work(kind,quest,step,p,hour,n=3){if(g.hands){g.hands.end?.();g.hands?.close?.();g.hands=null;g.free('hands')}await S.act(n);g.quests.start?.(quest);S.set(quest,step);await S.at([p[0]+3,p[1]+2.5],0,hour);await sleep(3.5);S.ui(false);g._hands(kind,()=>{});for(let i=0;i<40&&!g.hands?.hero;i++)await sleep(.1);await sleep(1.2);return S.nowWork()},
    set(quest,step){const q=g.quests.byId.get(quest);g.state.step[quest]=q.steps.findIndex(s=>s.id===step);g.state.tracked=quest;return g.quests.active().map(q=>q.id)},
    nowWork(){const h=g.hero,s=g.cast.people.get('lykos');return {hands:g.hands?.constructor?.name,away:h?.away,vis:h?.visible,scene:!!h?.scene,ms:+(h?.ms??0).toFixed(2),at:g.hands?.at,swapped:!!g.hands?.own,p:s?.p&&[s.p.act,+s.p.x.toFixed(2),+s.p.y.toFixed(2),+s.p.z.toFixed(2),s.p.shown,s.p.own]}},
    stop(){g.hands?.close?.();g.hands=null;g.free('hands');return !!g.hero.scene},
    async sit(p,hour){await S.at(p,0,hour);S.ui(false);g._sit({at:[p[0]+3,p[1]+3],hour:(hour+3)%24});await sleep(.6);g.vigil.t=2;return [!!g.vigil?.me,g.hero.away]},
    async dress(w={}){const {PICTURE}=await import('/src/life/wear/catalogue.js');await g.hero.body.dress({...PICTURE,...w,state:{}});await sleep(1);return [!!g.hero.body.parts.staff,!!g.hero.body.parts.mantle,Object.keys(g.hero.body.parts).length]},
    /** The townsman in his place, or himself again: the same moment of the same scene. */
    async double(on){const h=g.hero,c=g.cast,p=c.people.get('lykos')?.p;if(on){h.plays(null);h.away=true;c.played=null;if(p)p.shown=true}else{h.away=!h.plays(c,{works:!!g.hands})}await sleep(.3);return [h.away,p?.shown,p?.time]},
    hold(t){const p=g.cast.people.get('lykos').p;p.rate=0;p.mix=0;p.time=t;return p.act},
    /** The time of each of his pictures, and how far he moves in one: [most, mean, most of the next 60]. */
    clock(){const h=g.hero;if(h.timed)return;const f=h.frame.bind(h),L=h.timed=[];h.frame=dt=>{const t=performance.now();f(dt);const P=h.body.pose.P('Pelvis'),o=h.motion;L.push([performance.now()-t,o.x,o.y+P.y,o.z,!!h.scene,h.away?1:0])}},
    times(n=0){const L=g.hero.timed.slice(n),a=L.map(l=>l[0]).sort((x,y)=>x-y);return {n:L.length,first:L.slice(0,4).map(l=>+l[0].toFixed(1)),max:+a.at(-1)?.toFixed(1),p95:+a[Math.floor(a.length*.95)]?.toFixed(1),median:+a[a.length>>1]?.toFixed(2)}},
    ui(on){x.root.style.visibility=on?'':'hidden';return on},
  };
  return S.now();
})()
);return Object.keys(__SC)
