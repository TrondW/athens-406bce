// In the outfit of the picture the left arm carries the mantle and its hand has the staff. It is taken from them only by what needs
// both hands, and comes back without a jerk; what one hand can do, the right one does alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {climbLab,Z} from './support/climb-lab.mjs';
import {netOf} from '../src/game/hero-press.js';
import {gestures} from '../src/game/hero-gestures.js';
import {PICTURE} from '../src/life/wear/catalogue.js';
const {rig,w,hero,build,place,wall}=await climbLab(),m=hero.motion,p=m.pose;await hero.body.dress(Object.values(PICTURE));build([]);place();
const run=(n,each)=>{for(let i=0;i<n;i++){m.stand.next=9;w.update(1/60);each?.(i)}},staff=()=>hero.body.part('gear').staff;run(240);
const ALONE=['nod','bow','wave','greet','point','reach','thanks','knock','sip','wipe','far','brow','shade','stubble','nape','belt','hip','wrist','talk','listen'],BOTH=['pay','eat','drink','push'];

test('one hand is enough: mantle and staff stay where they are',()=>{
  assert(p.Lhand.lent&&staff().mode==='walk');
  for(const n of ALONE){hero.gesture=null;run(50);const at=p.P('L_Hand').clone();let far=0;hero.play(n);run(Math.ceil((gestures[n].time+.3)*60),()=>{assert(p.Lhand.lent,n+' takes the left hand');assert.equal(staff().mode,'walk',n+' puts the staff away');far=Math.max(far,p.P('L_Hand').distanceTo(at))});// With his trunk it goes, by itself not.
    assert(far<.24,`${n}: the hand goes ${far.toFixed(2)} m`)}
});
test('both hands are wanted: the left one goes and comes back softly, and the mantle is not girt for it',()=>{
  for(const n of BOTH){hero.gesture=null;run(80);let fast=0,taken=false,old=p.P('L_Hand').clone();hero.play(n);
    run(Math.ceil((gestures[n].time+1.4)*60),()=>{const h=p.P('L_Hand');fast=Math.max(fast,h.distanceTo(old)*60);old=h.clone();taken||=!p.Lhand.lent;assert.equal(hero.body.parts.mantle?.way??'picture','picture',n)});
    assert(taken,n);assert(p.Lhand.lent&&staff().mode==='walk',n+': he does not take the staff again');assert(fast<3,`${n}: the left hand goes at ${fast.toFixed(1)} m/s`)}
});
test('on his back the staff lies on what he has on, up a wall and on, also when he has just taken off the mantle: never in the cloth, never two centimetres off it',async()=>{
  const root=hero.body.root,p0=new Vector3(),F=new Vector3(),D=new Vector3(),O=new Vector3(),C=new Vector3(),all=[];
  for(const mantle of [null,'m-madder'])for(const h of [1.3,1.7,2.1]){
    const name=`${mantle?'mantle':'tunic'}, ${h} m`;hero.gesture=null;rig.up('KeyW');await hero.body.dress({tunic:'t-cream',belt:'b-woven',hand:'s-staff',mantle});wall(h,3);place();run(90);rig.down('KeyW');for(let i=0;i<300&&Z-w.worldPos.z<2.05;i++)run(1);rig.down('Space');
    let seen=0;run(170,i=>{
      if(i===4)rig.up('Space');if(i===70)rig.up('KeyW');const s=staff();if(s.home<1)return;seen++;
      // His back looks out along O. What lies within 1.6 cm of the line of the wood bears it or is pierced by it; .011 is half its thickness.
      F.copy(s.foot);D.copy(s.top).sub(F).normalize();const b=p.list[p.at.Spine1];O.set(0,0,-1).applyQuaternion(b.Q0.clone().invert()).applyQuaternion(b.Q);O.addScaledVector(D,-O.dot(D)).normalize();C.crossVectors(D,O);let off=9,in_=0;
      for(const o of root.children)if((o.name==='chiton'||o.name==='hero-mantle')&&o.visible){const d=netOf(o).data;for(let k=0;k<d.length;k+=4){
        if(d[k+1]<.05)continue;p0.set(d[k],d[k+1],d[k+2]).sub(F);const a=p0.dot(D);if(a<0||a>1.24)continue;off=Math.min(off,Math.sqrt(Math.max(0,p0.lengthSq()-a*a))-.011);
        const out=p0.dot(O);if(Math.abs(p0.dot(C))<.012&&out<.08)in_=Math.max(in_,out+.011)}}
      all.push([off,`${name}, picture ${i}: ${(100*off).toFixed(1)} cm off the cloth`],[in_-.002,`${name}, picture ${i}: ${(100*in_).toFixed(1)} cm in the cloth`]);
    });
    assert(seen>40,`${name}: ${seen} pictures on his back`);
  }
  rig.up('KeyW');all.sort((a,b)=>b[0]-a[0]);console.log(all.slice(0,5).map(a=>a[1]).join('\n'));assert(all[0][0]<.02,all[0][1]);
});
test('when that hand leaves it, the front of the mantle stays before his waist and is not drawn into points by his wrist',()=>{
  // What his forearm and his hand hold of the front, seen from his trunk: how far it is from where it hung while they are elsewhere. And its threads: how many are drawn out by three centimetres.
  const mantle=hero.body.part('cloth').mantle,s=mantle.h.solver,g=mantle.h.g,st=s.wearing.st,arm=/^L_(Forearm|elbow|turn|wrist|Hand|Finger|bend)/,front=u=>u>.3&&u<.78,at=new Map(),threads=[];
  const ids=[...Array(s.n).keys()].filter(i=>front(mantle.along[i])&&[0,1,2,3].reduce((a,k)=>a+(arm.test(g.bones[st.joints[4*i+k]])?st.weights[4*i+k]:0),0)>.3);
  for(let q=0;q<g.direct.length;q+=2)at.set(g.direct[q],g.direct[q+1]);for(const [q,i] of at)if(front(q%g.wide/g.wide))for(const d of [1,g.wide])if(at.has(q+d))threads.push([i,at.get(q+d)]);
  const l=p.list[p.at.Spine],P=s.P,seen=()=>{const q=l.Q.clone().multiply(l.Q0.clone().invert()).invert();return ids.map(i=>l.P.clone().set(P[4*i],P[4*i+1],P[4*i+2]).sub(l.P).applyQuaternion(q))},length=()=>threads.map(([i,j])=>Math.hypot(P[4*i]-P[4*j],P[4*i+1]-P[4*j+1],P[4*i+2]-P[4*j+2])),middle=a=>a.sort((x,y)=>x-y)[a.length>>1];
  assert(ids.length>15&&threads.length>1000);const out=[];
  for(const n of BOTH){hero.gesture=null;run(200);const hung=seen(),was=length(),far=[];let drawn=0;hero.play(n);
    run(Math.ceil(gestures[n].time*60),k=>{if(k%6||mantle.lent>0)return;far.push(middle(seen().map((v,i)=>v.distanceTo(hung[i]))));drawn=Math.max(drawn,length().filter((x,i)=>x-was[i]>.03).length)});
    const f=middle(far);if(process.env.SAY)console.log(n,`${far.length} looks, the wool ${f.toFixed(3)} m from its place, ${drawn} threads drawn out`);if(!(f<.10)||drawn>10)out.push(`${n}: the wool goes ${f?.toFixed(2)} m with the hand, ${drawn} threads are drawn out`)}
  assert.deepEqual(out,[]);
});
