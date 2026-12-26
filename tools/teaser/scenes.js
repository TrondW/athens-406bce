// Steps of the story called up by name (window.__TS), after opening.js
const S=window.__SC,g=S.g,x=S.x;const sleep=S.sleep;
window.__TS={g,x,sleep,
 async clear(){const w=window.__WALKER;w.autoWalk=null;w._codes?.clear?.();g.life?.job?.end?.(null);g.life&&(g.life.job=null);if(g.talk.open)g.talk.close();g.hands?.close?.();g.hands=null;g.free('hands');g.life?.close?.();g.host?.free?.('life')},
 done(id){const q=g.quests,st=g.state,need=i=>{for(const n of q.byId.get(i)?.needs??[])if(!st.done.includes(n)){st.done.push(n);delete st.step[n];need(n)}};need(id)},
 async step(quest,step,{act,hour,at,yaw,r=2.4,wait=3}={}){const T=window.__TS;await T.clear();if(act)await S.act(act);T.done(quest);const q=g.quests.byId.get(quest),s=q.steps.find(s=>s.id===step);g.state.done=g.state.done.filter(d=>d!==quest);if(q.when)g.life.notBefore?.(g.life.meets.slotOf?.(q.when)??0);g.quests.start?.(quest);S.set(quest,step);const p=at??s.at;if(hour!=null)x.setTime(hour);const w=yaw??Math.random()*0;x.walker.enterAt(at?p[0]:p[0]+r,p[1],at?w:Math.atan2(r,0),-.03);await sleep(wait);return {active:g.quests.active().map(q=>q.id),step:g.quests.step(quest)?.id,hour:x.getHour(),at:[x.walker.worldPos.x,x.walker.worldPos.z].map(v=>+v.toFixed(1)),spot:s.at,sky:q.sky}},
 async work(name,opts={},wait=4){const T=window.__TS;await T.clear();window.__score=undefined;g.life.work(name,opts,(s,d)=>{window.__score=s});await sleep(wait);return {job:g.life.job?.constructor?.name,keys:Object.keys(g.life.job??{}).slice(0,40),score:window.__score}},
 ui(on){x.root.style.visibility=on?'':'hidden'},
};
return Object.keys(__TS);
