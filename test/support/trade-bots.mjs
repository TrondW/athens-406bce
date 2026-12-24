// Three people at every trade: one who knows it, one who is trying, one who
// presses what comes to hand. They only use what a player has: the keys, and
// what can be seen. They run in node and in the desk page alike.
import {letters} from '../../src/life/trades/works/stele.js';
const DIR=['left','up','right','down'];
/** Lets somebody work: wraps update(), so that the pages and the tests move alike. */
export function drive(work,kind='perfect',seed=1){
  let r=seed*9301+49297;const rnd=()=>(r=(r*9301+49297)%233280)/233280,q={perfect:0,average:1,bad:2}[kind],mind={rnd,q,wait:0,memo:{}};
  const keep=n=>{for(const k of [...work.keys])if(!n.includes(k))work.keys.delete(k);for(const k of n)work.keys.add(k)};
  const step=bots[work.constructor.name],old=work.update.bind(work);
  work.update=dt=>{if(work.stage==='open')work.start();if(work.stage==='play'){const n=step(work,mind,dt);if(n)keep(n)}old(dt)};
  return work;
}
/** Runs until it is over; how long it took and what came of it. */
export function finish(work,{dt=1/30,max=400}={}){let t=0;while(work.stage!=='show'&&t<max){work.update(dt);t+=dt}return {time:t,score:work.score??null,detail:work.detail}}
export const run=(work,sec,dt=1/60)=>{for(let t=0;t<sec&&work.stage!=='show';t+=dt)work.update(dt);return work};
const every=(m,dt,s)=>{m.wait-=dt;if(m.wait>0)return false;m.wait=s;return true};
const bots={
  Wheel(w,m,dt){
    if(m.q===2){if(every(m,dt,.5)){m.go=[['up'],['left'],['right'],['down'],['up','right']][Math.floor(m.rnd()*5)];if(w.time>32)w.press('alt')}return m.go??[]}
    if(w.wet<(m.q?.2:.45))w.press('act');const f=w.pot;
    if(w.h<f.h-(m.q?.03:.006))return ['up'];if(m.q&&!every(m,dt,.2))return m.go??[];
    const o=w.worst(),tol=m.q?.030:.010;if(o.by<tol||w.time>(m.q?55:85)){w.press('alt');return []}
    return m.go=[Math.abs(o.y-w.y)>(m.q?.05:.015)&&!(o.y>w.y&&w.y>w.h-.04)?o.y>w.y?'up':'down':o.sign>0?'right':'left'];
  },
  Paint(w,m,dt){
    if(w.choosing){if(every(m,dt,.4)){if(w.wish&&w.ids.includes(w.wish)&&w.id!==w.wish)w.press('right');else w.press('act')}return []}
    if(!w.now){if(w.n<w.path.length&&every(m,dt,m.q*.8+.3))w.press('act');return []}
    if(m.q===2){if(every(m,dt,.35))m.go=[DIR[Math.floor(m.rnd()*4)]];return m.go??[]}
    const p=w.path[w.n],s=w.now,ahead=m.q?5:6;if(m.q&&!every(m,dt,.22))return m.go??[];
    const j=Math.min(p.length-1,s.i+ahead),a=Math.atan2(p[j][1]-s.y,p[j][0]-s.x),k=((Math.round(a/(Math.PI/4))%8)+8)%8;
    return m.go=[['right'],['right','down'],['down'],['down','left'],['left'],['left','up'],['up'],['up','right']][k];
  },
  Kiln(w,m,dt){
    if(m.q===2){if(every(m,dt,1.1))w.press(['act','act','alt','up','act','left'][Math.floor(m.rnd()*6)]);return []}
    if(!every(m,dt,m.q?.85:.3))return [];const hi=m.q?935:925,off=m.q?(m.rnd()-.5)*50:0;
    if(w.phase===1){if(w.T+off>900)w.press('up');else if(w.T<790?w.f<(m.q?.72:.52):w.f<.95)w.press('act')}
    else if(w.phase===2){if(w.t-w.moved>(m.q?9:0)&&w.seal>(m.q?.75:.97))w.press('up');else if(w.smoke<.45)w.press('alt');else if(w.T+off<hi-(m.q?35:10)&&w.f<.8)w.press('act')}
    else if(w.T<(m.q?790:850)&&w.f<.5)w.press('act');return [];
  },
  Row(w,m,dt){
    const s=w.plan[Math.min(w.i,w.plan.length-1)];if(m.q===2){if(every(m,dt,.3+m.rnd()*.9))m.on=!m.on;return m.on?['act']:[]}
    const lag=m.q?(m.rnd()*.02+.13)/s.sec:.02;const u=w.u-lag;if(m.last!==w.i){m.last=w.i;m.slip=m.q&&m.rnd()<.12}
    return !s.rest&&!m.slip&&u>=0&&u<.44?['act']:[];
  },
  Quay(w,m,dt){
    if(w.at==='drop'){const n=m.q===2?Math.floor(m.rnd()*4):w.sacks[w.i];if(w.dropped<n&&every(m,dt,.35))w.press('act');return []}
    if(w.at==='ask'){if(every(m,dt,.5)){const want=m.q===2?2:w.nums.indexOf(w.total);if(m.q===1&&m.rnd()<.25||w.pick===want)w.press('act');else w.press(w.pick<want?'right':'left')}return []}
    if(m.q===2){if(every(m,dt,.8))m.go=[['left'],['right'],[]][Math.floor(m.rnd()*3)];return m.go??[]}
    if(m.q&&!every(m,dt,.24))return m.go??[];const a=w.a+w.v*(m.q?.12:.35),tol=m.q?.14:.03;return m.go=a>tol?['left']:a<-tol?['right']:[];
  },
  Stele(w,m,dt){
    if(!w.fixed&&w.li===2&&!m.q)w.press('alt');if(m.q===1&&!w.fixed&&w.li===4&&!m.memo.a){m.memo.a=1;if(m.rnd()<.6)w.press('alt')}
    const s=w.stroke();if(!s||w.rest>0)return [];if(m.q===2){if(every(m,dt,.5+m.rnd()*.6))m.go=m.rnd()<.35?[]:dirs(s).slice();return m.go??[]}
    const key=w.li+'/'+w.si;if(m.memo.k!==key){m.memo.k=key;m.end=m.q?.86+m.rnd()*.22:.985;m.pause=m.q?.32:.10}
    if((m.pause-=dt)>0||w.p>=m.end)return [];return dirs(s);
  },
  Press(w,m,dt){
    const j={lees:0,oil:1,both:2}[w.k??'lees'];if(m.q===2){if(every(m,dt,1.2)){w.press(m.rnd()<.5?'left':'right');m.on=m.rnd()<.62}return m.on?['act']:[]}
    m.lag=w.spout===j?0:(m.lag??0)+dt;if(m.lag>(m.q?.75:.18)){w.press(w.spout<j?'right':'left');m.lag=m.q?.4:.1}
    const hi=m.q?.84:.80,lo=m.q?.52:.70;if(w.p>hi)m.on=false;else if(w.p<lo)m.on=true;return (m.on??true)?['act']:[];
  },
  Bowl(w,m,dt){
    // On the rim nobody tells him: the middling one goes by feeling, and is off by a little each time.
    const rim=w.k===w.rings.length-1&&!w.calm;if(m.q===1&&rim){m.th??=.70+m.rnd()*.34;m.hot??=790+m.rnd()*150;if(w.mode==='fire'){if(w.T>m.hot){m.hot=m.th=undefined;w.press('alt')}return []}if(w.mode==='beat'&&w.hard>m.th){w.press('alt');return []}}
    if(w.mode==='fire'){if(w.T>(m.q===2?600+m.rnd()*500:m.q?870+m.rnd()*60:820))w.press('alt');return []}if(w.mode!=='beat')return [];
    if(m.q===2){if(every(m,dt,.35+m.rnd()*.7)){if(m.rnd()<.06)w.press('alt');else w.press('act')}return []}
    if(!(rim&&m.q===1)&&w.hard>(m.q?.86:.78)){w.press('alt');return []}const {i,off}=w.slot(),g=w.rings[w.k],u=((w.a/6.283185*g.n)%g.n+g.n)%g.n,late=u-Math.round(u);
    if(g.hit[i]<.3&&w.swing<=.45){if(!m.q?off<.06:late>.02+m.rnd()*.2&&late<.4)w.press('act')}return [];
  },
  Band(w,m,dt){
    if(!every(m,dt,m.q?.62:.32))return [];const n=w.made.length;if(m.q<2&&n&&w.made[n-1]!==w.seq[n-1]&&(m.q===0||m.rnd()<.6)){w.press('alt');return []}
    if(n<w.seq.length){const s=m.q===2?(m.rnd()<.5?w.seq[n]:Math.floor(m.rnd()*4)):m.q&&m.rnd()<.10?Math.floor(m.rnd()*4):w.seq[n];w.press(DIR[s])}return [];
  },
  Bread(w,m,dt){
    if(!every(m,dt,m.q===2?1.1:m.q?.42:.16))return [];if(m.q===2){w.press([...DIR,'act','act'][Math.floor(m.rnd()*6)]);return []}
    const lo=m.q?.80:.93,ripe=w.place.map((p,i)=>[p.on?p.b:w.left>0?1.0:-1,i]).filter(([b])=>b>=lo).sort((a,b)=>b[0]-a[0])[0];if(!ripe)return [];const i=ripe[1];
    if(w.at===i)w.press('act');else if((w.at>=3)!==(i>=3))w.press(i>=3?'down':'up');else w.press((i%3-w.at%3+3)%3===1?'right':'left');return [];
  },
};
const dirs=s=>{const a=s[0],b=s.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],m=Math.max(Math.abs(dx),Math.abs(dy)),n=[];if(Math.abs(dx)>m*.42)n.push(dx>0?'right':'left');if(Math.abs(dy)>m*.42)n.push(dy>0?'down':'up');return n};
