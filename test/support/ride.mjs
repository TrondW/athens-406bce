// How even is the ride? A horse is ridden through a plan by the rules of
// horse.js, and everything a rider would feel as a jolt is measured:
//   up, pitch   greatest acceleration of the trunk, m/s2 and rad/s2
//   hoof        greatest speed of a hoof against the body, m/s
//   short       how far a leg fails to reach its hoof, cm
//   slip        how far a hoof moves while it is down, cm
//   odd         footfalls more than three tenths of a stride early or late (from trot to canter two legs must shift by .265)
//   lost        seconds with too few hooves down at a walk or a stand
//   side        greatest acceleration of the withers sideways, from leaning into a turn, m/s2
//   lean        how far he leans at most, degrees
//   node test/support/ride.mjs [other/horse-gait.js] [--rows]
const DT=1/60,name=v=>v<2.4?'walk':v<4.8?'trot':'canter';

/** G: the module horse-gait.js. plan: [[seconds, gait or speed or 'back', {hard}], …]. pivot: he turns also at a stand, about a place so many metres before his middle. from: seconds left out at the start. each: called with the gait after every step. */
export function ride(G,{plan,from=0,to=1e9,spin=0,pivot=null,ground=()=>0,dt=DT,each=null}){
  const {HorseGait,Pace,SIZE,gaits}=G,beats=[],rows=[];let t=0,x=0,z=0,yaw=0,v=0,turned=0,was=0;
  const g=new HorseGait({onHoof:f=>beats.push({i:f.i,t,turned})}),pace=Pace&&new Pace();g.place(0,0,0,ground);
  const speed=w=>typeof w==='number'?w:w==='halt'?0:w==='back'?-.75:(gaits[w]??gaits.canter).speed,local=(X,Z)=>{const s=Math.sin(yaw),c=Math.cos(yaw);return [(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c]};
  for(const [seconds,wish,opt={}] of plan)for(const end=t+seconds-1e-9;t<end;t+=dt){
    const top=speed(wish),w=typeof spin==='function'?spin(t):spin;
    if(pace)v=pace.update(dt,{top,hard:!!opt.hard,spin:w});else v+=Math.max(-(opt.hard?2.4:1.9)*dt,Math.min((v>3?2:1.5)*dt,top-v));
    const q=w*(pivot===null?Math.min(1,Math.abs(v)/1.2):1)*dt,L=pivot??0;yaw+=q;x+=Math.sin(yaw)*v*dt-L*q*Math.cos(yaw);z+=Math.cos(yaw)*v*dt+L*q*Math.sin(yaw);
    g.update(dt,pace?{x,z,yaw,gait:pace.gait,push:pace.push,coil:pace.coil,ground}:{x,z,yaw,gait:name(v),ground});
    each?.(g);const d=g.phase-was;was=g.phase;turned+=d-Math.round(d);
    rows.push({t,v,gait:g.gait,wW:g.wW??1,turned,y:g.body.y*SIZE,p:g.body.pitch,s:-SIZE*Math.sin((g.cant??0)+g.body.roll*(g.cant==null)),down:g.feet.map(f=>f.mode!=='air'&&f.mode!=='step'),at:g.feet.map(f=>[f.X,f.Z]),rel:g.feet.map(f=>local(f.X,f.Z)),short:g.short*SIZE,bent:g.feet.map(f=>f.pose.bent),a:g.feet.map(f=>[...f.pose.a])});
  }
  const o={up:0,pitch:0,hoof:0,short:0,slip:0,odd:0,lost:0,knee:0,side:0,lean:0},acc=(k,i)=>(rows[i+1][k]-2*rows[i][k]+rows[i-1][k])/dt/dt,most=(k,x)=>{x=Math.abs(x);if(x>o[k]){o[k]=x;o[k+'At']=rows.now}};
  for(let i=1;i<rows.length-1;i++){
    const r=rows[i],n=rows[i+1];if(r.t<from||r.t>to)continue;rows.now=r.t;
    most('up',acc('y',i));most('pitch',acc('p',i));most('side',acc('s',i));most('lean',Math.asin(r.s/SIZE)*57.3);most('short',r.short*100);
    for(let k=0;k<4;k++){
      most('hoof',Math.hypot(n.rel[k][0]-r.rel[k][0],n.rel[k][1]-r.rel[k][1])/dt);
      if(r.down[k]&&n.down[k])most('slip',Math.hypot(n.at[k][0]-r.at[k][0],n.at[k][1]-r.at[k][1])*100);
      for(let j=0;j<4;j++)most('knee',(n.a[k][j]-r.a[k][j])/dt);
    }
    if((r.gait==='halt'||r.wW>.97&&r.v<1.8)&&r.down.filter(Boolean).length<2)o.lost+=dt;
  }
  for(let i=0;i<beats.length;i++){
    const b=beats[i];if(b.t<from||b.t>to)continue;
    const p=beats.findLast((q,k)=>k<i&&q.i===b.i);if(p&&p.t>.8&&Math.abs(b.turned-p.turned-1)>.30&&rows[Math.min(rows.length-1,Math.round(b.t/dt))].v>.5){o.odd++;(o.odds??=[]).push([b.i,+b.t.toFixed(2),+(b.turned-p.turned).toFixed(2)])}
  }
  return {...o,rows,beats,g,far:z};
}

const slope=k=>(x,z)=>z*k;
/** Every moment that is worth a look. gallop only where the module has one. */
export const acts={
  'steady walk':{plan:[[7,'walk']],from:4,steady:1},'steady trot':{plan:[[9,'trot']],from:6,steady:1},'steady canter':{plan:[[12,'canter']],from:9,steady:1},'steady gallop':{plan:[[14,'gallop']],from:11,steady:1},
  'stand > walk':{plan:[[1,'halt'],[3,'walk']],from:.9},'walk > trot':{plan:[[5,'walk'],[3.5,'trot']],from:4.9},'trot > canter':{plan:[[7,'trot'],[4,'canter']],from:6.9},'canter > gallop':{plan:[[9,'canter'],[4,'gallop']],from:8.9},'stand > gallop':{plan:[[1,'halt'],[8,'gallop']],from:.9},
  'gallop > canter':{plan:[[12,'gallop'],[4,'canter']],from:11.9},'canter > trot':{plan:[[9,'canter'],[4,'trot']],from:8.9},'trot > walk':{plan:[[7,'trot'],[4,'walk']],from:6.9},'walk > stand':{plan:[[5,'walk'],[4,'halt']],from:4.9},
  'trot, let go':{plan:[[7,'trot'],[5,'halt']],from:6.9},'canter, let go':{plan:[[9,'canter'],[7,'halt']],from:8.9},'gallop, let go':{plan:[[12,'gallop'],[8,'halt']],from:11.9},
  'trot, halt!':{plan:[[7,'trot'],[4,'halt',{hard:1}]],from:6.9},'canter, halt!':{plan:[[9,'canter'],[5,'halt',{hard:1}]],from:8.9},'gallop, halt!':{plan:[[12,'gallop'],[6,'halt',{hard:1}]],from:11.9},
  'let go, sent on':{plan:[[9,'canter'],[1,'halt'],[2,'canter'],[2,'halt'],[4,'canter']],from:8.9},'halt!, sent on':{plan:[[9,'canter'],[.9,'halt',{hard:1}],[4,'canter']],from:8.9},'dithering':{plan:[[6,'walk'],...Array.from({length:12},(_,i)=>[.45,i%2?'walk':'canter']),[3,'halt']],from:5.9},
  'walk, turning':{plan:[[8,'walk']],from:3,spin:.8},'trot, turning':{plan:[[10,'trot']],from:6,spin:.8},'canter, turning':{plan:[[13,'canter']],from:9,spin:.6},'canter, weaving':{plan:[[16,'canter']],from:8,spin:t=>.7*Math.sin(t*1.3)},
  'canter, into a turn':{plan:[[14,'canter']],from:9.5,spin:t=>t<10?0:.72*Math.min(1,(t-10)*3.9)},'gallop, into a turn':{plan:[[17,'gallop']],from:12.5,spin:t=>t<13?0:.5*Math.min(1,(t-13)*5.6)},
  'stand > trot':{plan:[[1,'halt'],[4,'trot']],from:.9},'stand > canter':{plan:[[1,'halt'],[5,'canter']],from:.9},'steps back':{plan:[[1,'halt'],[4,'back'],[2,'halt']],from:.9,back:true},'back, then on':{plan:[[1,'halt'],[3,'back'],[3,'walk']],from:.9,back:true},
  'round on the spot':{plan:[[6,'halt']],from:.9,pivot:.35,spin:t=>1.5*Math.max(0,Math.min(1,(t-1)*2.8,(4.5-t)*2.8))},
  'up a slope':{plan:[[9,'canter'],[5,'halt']],from:4,ground:slope(.14)},'down a slope':{plan:[[9,'canter'],[5,'halt']],from:4,ground:slope(-.14)},
};
export const table=(G,only=null)=>Object.entries(acts).filter(([n,a])=>(!only||only(n))&&(G.gaits.gallop||!a.plan.some(p=>p[1]==='gallop'))).map(([n,a])=>[n,ride(G,a)]);

if(process.argv[1]?.endsWith('support/ride.mjs')){
  const file=process.argv.slice(2).find(a=>!a.startsWith('--')),G=await import(file?new URL(file,`file://${process.cwd()}/`):'../../src/game/horse-gait.js'),n=(x,d=1)=>x.toFixed(d).padStart(7);
  console.log(''.padEnd(17),' up m/s2  pitch   hoof  short   slip  joint   odd   lost   side   lean');
  for(const [k,r] of table(G))console.log(k.padEnd(17),n(r.up),n(r.pitch),n(r.hoof),n(r.short),n(r.slip,2),n(r.knee),String(r.odd).padStart(5),n(r.lost,2),n(r.side),n(r.lean),process.argv.includes('--at')?`  up@${r.upAt?.toFixed(2)} pitch@${r.pitchAt?.toFixed(2)} hoof@${r.hoofAt?.toFixed(2)} short@${r.shortAt?.toFixed(2)} joint@${r.kneeAt?.toFixed(2)} ${JSON.stringify(r.odds??'')}`:'');
  if(process.argv.includes('--rows'))for(const k of ['walk > trot','trot > canter','canter > gallop','gallop, let go','canter, halt!']){const a=acts[k];if(!G.gaits.gallop&&/gallop/.test(k))continue;const r=ride(G,a),q=r.rows.filter(r=>r.t>=a.from).filter((_,i)=>i%3===0).slice(0,110);console.log(k);for(let i=0;i<4;i++)console.log('  ',['NH','NF','OH','OF'][i],q.map(r=>r.down[i]?'#':'.').join(''));console.log('     ',q.map(r=>({halt:'.',walk:'w',trot:'t',canter:'c',gallop:'g'})[r.gait]).join(''))}
}
