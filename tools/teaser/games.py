#!/usr/bin/env python3.11
"""games.py  writes games.json: the shots in the running game"""
import json
G=[]
def add(id,**k):G.append(dict(id=id,play=True,**k))
SM="const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);"
def cam(p,t,q,u,T,f,g=None,ground=True):
    lift='for(const v of [p,q])v[1]+=__heightAt(v[0],v[2]);' if ground else ''
    return "t=>{const L=(a,b)=>a.map((v,i)=>v+(b[i]-v)*t/%s),p=L(%s,%s),q=L(%s,%s);%sreturn {pos:p,target:q,fov:%s}}"%(T,p,q,t,u,lift,f if g is None else f'{f}+({g-f})*t/{T}')
# the bargain, with the real page
add('j-haggle',ui=True,seconds=2.9,warm=6,js="""await __TS.clear();__TS.ui(true);__VISIT.caption.hidden=true;const {byId}=await import('/src/life/market/sellers.js'),{stall}=await import('/src/life/market/stall-page.js');const s=byId.get('sostratos');__WALKER.enterAt(s.at[0],s.at[1]-2.2,Math.PI,-.05);__VISIT.setTime(9.5);await __TS.sleep(3);const M=__TS.g.life.market??__TS.g.life.byId.get('market');for(const k of Object.keys(M.day?.(s)?.no??{}))delete M.day(s).no[k];stall(__TS.g.life,s);await __TS.sleep(.4);const p=__TS.g.life.screen,hit=x=>{const b=[...p.el.querySelectorAll('button')].find(b=>b.textContent.includes(x));b?.click();return !!b};window.__hit=hit;p.choose('oldcloak','buy');await __TS.sleep(.4);window.__said=0;const ok=hit('Talk about the price');await __TS.sleep(1.8);return [ok,p.el.className]""",
 run="(t,dt)=>{if(t>1.25&&!window.__said){window.__said=1;window.__hit('too much')}}")
# the chorus in the theatre, each foot on its mark
add('k-chorus',ui=True,seconds=2.9,warm=2,js="""await __TS.step('b3-lenaia','play',{act:5,hour:9.5,wait:3});const S=(await import('/src/game/pack-three.js')).spots,s=S.wing,d=S.dance;__WALKER.enterAt(s[0],s[1],Math.atan2(s[0]-d[0],s[1]-d[1]),-.03);__VISIT.caption.hidden=true;__TS.ui(true);await __TS.work('Steps',{mode:'perform'},1.2);const j=__TS.g.life.job;__setLoopPaused(true);for(let i=0;i<999&&j.at<3.2;i++){__playStep(1/30);for(const o of j.list)if(!o.done&&Math.abs(o.t-j.at)<.02)j.press(o.key,true);if(i%6===5)await new Promise(r=>setTimeout(r,16))}return [j.at,j.hits]""",
 run="(t,dt)=>{const j=__TS.g.life.job;for(const o of j?.list??[])if(!o.done&&Math.abs(o.t-j.at)<.018)j.press(o.key,true)}",
 cam=cam([107.4,105.3,97.6],[94.6,100.4,95.2],[106.6,104.9,97.7],[94.2,100.5,95.0],2.9,52,ground=False))
# a ruin becomes a home, a stage on every half beat
add('l-home',seconds=2.9,warm=4,js="""await __TS.clear();__TS.ui(false);const H=__HOME,p=H.homeAt(14,3);__WALKER.enterAt(p[0],p[1],H.homeYaw(0),0);__VISIT.setTime(15.9);__setWeather('clear');await __TS.sleep(1.5);const plot=__ATHENS.homePlot;__setLoopPaused(true);window.__stage=async n=>{plot.show({stage:n,choice:'kiln',placed:n>=7?['lamp','herm','wreath','kline','vase','waterjar','cushions']:[],building:false});const t0=performance.now();while(plot.making&&performance.now()-t0<9000){plot.work(40);await new Promise(r=>setTimeout(r,4))}window.__at=n;for(let i=0;i<8;i++)__playStep(1e-3)};for(let n=1;n<8;n++)await __stage(n);await __stage(0);return plot.stage""",
 run="async(t,dt)=>{const n=Math.min(7,Math.floor(t/.3125+1e-6));if(n!==window.__at)await window.__stage(n)}",
 cam="t=>{const H=__HOME,k=t/2.9,p=H.homeAt(-1.2+.9*k,5.2-.5*k),q=H.homeAt(.1,-6.6);return {pos:[p[0],H.HOME.level+11-1.0*k,p[1]],target:[q[0],H.HOME.level+.2,q[1]],fov:59}}")
# the ship he rowed, hauled out at Zea: from the marble eye along the oar ports to the man on the beach
add('g-ship',seconds=2.9,warm=20,js="""await __TS.clear();__TS.ui(false);__VISIT.caption.hidden=true;__VISIT.game.life.wear.put('t-sack');__VISIT.setTime(8.2);__setWeather('clear');__WALKER.enterAt(-6667.3,3858.3,.87,.06);__WALKER.setThirdPerson(true);await __TS.sleep(3);__setLoopPaused(true);const p=__WALKER.worldPos;return [p.x,p.y,p.z]""",
 cam=cam([-6687.2,1.75,3857.4],[-6680.6,2.45,3853.2],[-6675.4,1.8,3862.4],[-6668.6,2.3,3856.3],2.9,44,40,ground=False))
# the fire in the old temple: he runs to it
add('m-fire',seconds=2.9,warm=12,js="""await __TS.step('b2-temple','last',{act:4,hour:2.6,wait:2.5});__TS.ui(false);const w=__WALKER;w.enterAt(-65.6,-41.3,Math.atan2(-65.6+53.5,-41.3+44.4),-.04);w.setThirdPerson(true);__setLoopPaused(true);await __TS.sleep(.3);return [w.worldPos.x,w.worldPos.z]""",
 run="(t,dt)=>{const w=__WALKER,p=w.worldPos,x=-53.2-p.x,z=-44.2-p.z,d=Math.hypot(x,z)||1;w.autoWalk=d>1?{x:x/d,z:z/d,pace:1}:null;w._codes.add('ShiftLeft');if(t>2.85){w.autoWalk=null;w._codes.delete('ShiftLeft')}}",
 cam=cam([-67.6,1.2,-40.9],[-52,3.0,-46],[-65.2,1.2,-41.3],[-51,3.5,-46.4],2.9,54))
# the trial
J="""await __TS.step('b2-court','trial',{act:4,hour:9.2,at:[-230.3,-438.5],yaw:1.29,wait:2});await __TS.work('Court',{case:'court'},2.2);__TS.ui(false);const h=__VISIT.game.hero.motion;return [h.x,h.z,h.yaw]"""
add('n-court',seconds=2.9,warm=20,js=J,cam=cam([-232.3,.95,-440.8],[-228.3,1.75,-436.2],[-231.7,1.1,-440.9],[-228.6,1.75,-436.4],2.9,46))
add('n-face',seconds=2.9,warm=20,js=J,cam=cam([-227.9,1.78,-438.9],[-230.3,1.80,-438.45],[-228.3,1.8,-438.8],[-230.3,1.82,-438.45],2.9,25))
json.dump(G,open('games.json','w'),indent=1)
