// What one sees between Lykos' lips and between his lids: a small picture is drawn here from the points of generated/people/hero-head.bin,
// a tenth of a millimetre to a dot, and it is asked which part of him lies in front. HEAD=/another/hero-head.bin looks at another head.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readHeroHead,headGeometry,heroFace} from '../src/game/hero-head-data.js';
import {MOODS,REACTIONS,HABITS,STRAIN,SUN,CALM,sides} from '../src/game/hero-feelings.js';

const file=readFileSync(process.env.HEAD??new URL('../generated/people/hero-head.bin',import.meta.url)),H=readHeroHead(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),g=headGeometry(H),face=heroFace(H,g),p=g.attributes.position.array,ix=H.a.index,DOT=1e-4;
const zero=Object.fromEntries(face.names.map(n=>[n,0])),set=v=>face.set({...zero,...Object.fromEntries(Object.entries(v).filter(([k])=>k in zero).map(([k,x])=>[k,Math.min(1,Math.max(0,x))]))});
/** Triangles near a place, and the picture of them, turned by `yaw`: for each dot the number of the triangle in front, or -1. */
function view([X,Y,Z],wide,high,deep,tier='near'){
  const tri=[];H.tier[tier].parts.forEach((q,k)=>{for(let i=q.start;i<q.start+q.count;i+=3){const a=3*ix[i];if(Math.abs(H.position[a]-X)<wide*.7&&Math.abs(H.position[a+1]-Y)<high*1.2&&H.position[a+2]>Z-deep)tri.push([ix[i],ix[i+1],ix[i+2],k])}});
  const W=Math.round(wide/DOT),R=Math.round(high/DOT),z=new Float32Array(W*R),id=new Int32Array(W*R);
  return {tri,W,R,id,draw(yaw=0){
    z.fill(-9);id.fill(-1);const c=Math.cos(yaw),s=Math.sin(yaw),at=i=>{const x=p[3*i]-X,y=p[3*i+1]-Y,d=p[3*i+2]-Z;return [(c*x-s*d)/DOT+W/2,y/DOT+R/2,s*x+c*d]};
    for(const [t,[i,j,k]] of tri.entries()){
      const A=at(i),B=at(j),C=at(k),all=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(all<=0)continue; // it faces away
      for(let y=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])));y<=Math.min(R-1,Math.max(A[1],B[1],C[1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])));x<=Math.min(W-1,Math.max(A[0],B[0],C[0]));x++){
        const u=((B[0]-x)*(C[1]-y)-(C[0]-x)*(B[1]-y))/all,v=((C[0]-x)*(A[1]-y)-(A[0]-x)*(C[1]-y))/all;if(u<0||v<0||u+v>1)continue;
        const d=u*A[2]+v*B[2]+(1-u-v)*C[2],o=y*W+x;if(d>z[o]){z[o]=d;id[o]=t}
      }
    }
    return id;
  }};
}
const lips=view([0,1,2].map(k=>H.position[3*H.marks.stomion+k]),.070,.036,.07),MM=DOT*DOT*1e6;
/** Square millimetres of teeth, of the tongue and of the red behind the lips that are in view. */
function between(yaw){const n=[0,0,0,0];for(const t of lips.draw(yaw)){if(t<0)continue;const [a,b,c,k]=lips.tri[t];if(k)n[k]++;else if(H.a.mouth&&Math.min(H.a.mouth[a],H.a.mouth[b],H.a.mouth[c])>90)n[3]++}return {teeth:n[1]*MM,tongue:n[2]*MM,deep:n[3]*MM}}
/** How far a row of heights strays from its own even run: a tooth of a saw, not a bow. Millimetres. */
function rough(row,reach=15){let most=0;for(let i=reach;i<row.length-reach;i++){let s=0,n=0;for(let k=-reach;k<=reach;k++)if(Number.isFinite(row[i+k])){s+=row[i+k];n++}if(n>reach&&Number.isFinite(row[i]))most=Math.max(most,Math.abs(row[i]-s/n))}return most*DOT*1e3}
const shut=[['at rest',{}],['breathing',{jawOpen:.012}],['calm',sides(CALM)],...['sad','warm','stern','wry','sorry','sure'].map(k=>[k,sides(MOODS[k])]),...['brush','land','well','up','glad'].map(k=>[k,sides(REACTIONS[k].face)]),...['press','swallow','side'].map(k=>[k,sides(HABITS[k].face)]),['against the sun',sides(SUN)],['at a pull',sides(STRAIN)]];

// Until round 4 the lower lip came through the upper one at every sixth place and caught the sun: white chips in a closed mouth. The first cure let them only touch, and teeth stood in the slit.
test('a closed mouth shows no tooth and nothing of its inside, at rest, breathing and in every feeling that keeps it shut',()=>{
  for(const [name,v] of shut)for(const yaw of [-Math.PI/4,0,Math.PI/4]){set(v);const s=between(yaw);assert.ok(s.teeth+s.tongue<1.6&&s.deep<.3,`${name}, ${Math.round(yaw*57.3)} degrees: ${s.teeth.toFixed(2)} mm² of teeth, ${s.deep.toFixed(2)} of the inside`)}
  set({});for(const yaw of [-Math.PI/4,0,Math.PI/4]){const s=between(yaw);assert.ok(s.teeth<.05,'at rest '+s.teeth)}
});
test('the line where the lips meet runs evenly: neither lip comes through the other',()=>{
  const low=t=>H.a.jaw[lips.tri[t][0]]+H.a.jaw[lips.tri[t][1]]+H.a.jaw[lips.tri[t][2]]>382;
  for(const [name,v] of shut){
    set(v);const id=lips.draw(0),{W,R}=lips,row=[];
    // The middle three centimetres: at the corners the skin hangs on the jaw by degrees.
    for(let x=W/2-150;x<W/2+150;x++){let y=0;for(let k=R-1;k>0;k--)if(id[k*W+x]>=0&&low(id[k*W+x])){y=k;break}row.push(y)}
    assert.ok(rough(row)<.17,`${name}: it strays by ${rough(row).toFixed(2)} mm`);
  }
});
test('an open mouth shows both rows of teeth and the tongue, and its lips have an even edge',()=>{
  for(const jaw of [.35,.5,.7,.9]){set({jawOpen:jaw});const s=between(0);assert.ok(s.teeth>60&&s.teeth<330,jaw+': teeth '+s.teeth);assert.ok(s.tongue>(jaw<.4?3:30),jaw+': tongue '+s.tongue);
    const id=lips.draw(0),{W,R,tri}=lips,low=new Set();let upper=0,lower=0;for(const t of id)if(t>=0&&tri[t][3]===1)H.a.jaw[tri[t][0]]>128?lower++:upper++;assert.ok(upper*MM>30&&lower*MM>8,`${jaw}: upper ${upper*MM}, lower ${lower*MM}`);
    // From the middle downwards: where the first skin of the lower lip begins.
    const row=[];for(let x=W/2-160;x<W/2+160;x++){let y=NaN;for(let k=R-1,in_=false;k>0;k--){const t=id[k*W+x];if(t>=0&&tri[t][3]!==0)in_=true;else if(in_&&t>=0&&H.a.jaw[tri[t][0]]>128&&(H.a.mouth?.[tri[t][0]]??0)<60){y=k;break}}row.push(y)}
    assert.ok(rough(row,10)<.35,`${jaw}: the lower lip strays by ${rough(row,10).toFixed(2)} mm`)}
});
// A judge of round 2: "the lower row is brighter and larger than the upper one, both clenched". In a living mouth the upper row leads.
test('of an open vowel the upper row is seen first, and of the lower one no more than its edge',()=>{
  for(const jaw of [.25,.35,.5]){set({jawOpen:jaw});let upper=0,lower=0;for(const t of lips.draw(0))if(t>=0&&lips.tri[t][3]===1)H.a.jaw[lips.tri[t][0]]>128?lower++:upper++;assert.ok(upper>1.5*lower,`${jaw}: upper ${(upper*MM).toFixed(0)}, lower ${(lower*MM).toFixed(0)} mm²`)}
  set({});
});
// The share of the difference in all the teeth in view is no measure any more: since the lower row sits deeper there are fewer of them in view, and the lower lip of the far head stands the same half
// millimetre higher before them as it did. So both rows are held on their own: the upper one to its share, the lower one to six tenths of a millimetre of height, less than a dot of the picture there.
test('from two metres on he has the same teeth, and every point that is drawn is moved and sent',()=>{
  const at=[0,1,2].map(k=>H.position[3*H.marks.stomion+k]),far=view(at,.070,.036,.07,'middle'),count=o=>{let up=0,low=0;for(const t of o.draw(0))if(t>=0&&o.tri[t][3]===1)H.a.jaw[o.tri[t][0]]>128?low++:up++;return [up*MM,low*MM]};
  for(const jaw of [.35,.7]){set({jawOpen:jaw});const [a,c]=count(lips),[b,d]=count(far);assert.ok(Math.abs(a-b)<.05*a&&Math.abs(c-d)<.6*52,`${jaw}: ${a.toFixed(0)} and ${c.toFixed(0)} mm² of teeth near, ${b.toFixed(0)} and ${d.toFixed(0)} far`)}
  const own=headGeometry(H),f=heroFace(H,own),{position:P,normal:N}=own.attributes,t=H.tier.middle,drawn=new Set(H.a.index.subarray(t.start,t.start+t.count));f.tier('middle');f.set({...zero,jawOpen:.7});
  for(const a of [P,N])for(const i of drawn)assert.ok(a.updateRanges.some(r=>3*i>=r.start&&3*i+3<=r.start+r.count),'not sent: '+i);
  let off=0;for(const i of drawn)for(let k=0;k<3;k++)off=Math.max(off,Math.abs(P.array[3*i+k]-p[3*i+k]));assert.ok(off<1e-6,'not moved: '+off);set({});
});
test('shut lids leave no slit from corner to corner, and their edge is one curve through the whole blink',()=>{
  for(const [e,s] of [[0,'L'],[1,'R']]){
    const eye=view(H.eyes[e].centre,.034,.024,.004),ring=H.loops['lidRing'+s],side=e?-1:1,n=ring.length,x=ring.map(i=>side*H.position[3*i]),inner=x.indexOf(Math.min(...x)),outer=x.indexOf(Math.max(...x)),way=d=>{const l=[];for(let i=inner;;i=(i+d+n)%n){l.push(ring[i]);if(i===outer)return l}},mean=l=>l.reduce((a,i)=>a+H.position[3*i+1],0)/l.length,[a,b]=[way(1),way(-1)],top=mean(a)>mean(b)?a:b;
    for(const w of [.25,.5,.75,.9,1]){
      set({eyeBlinkLeft:w,eyeBlinkRight:w});let most=0;
      // Three points of the edge in a row: how far the middle one lies off the line between the others, against its neighbours' bow.
      const bow=[];for(let i=1;i<top.length-1;i++){const [a,b,c]=[top[i-1],top[i],top[i+1]].map(k=>[p[3*k],p[3*k+1]]),l=Math.hypot(c[0]-a[0],c[1]-a[1]);bow.push(((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/l*1e3)}
      for(let i=2;i<bow.length-1;i++)most=Math.max(most,Math.abs(bow[i]-bow[i-1]));assert.ok(most<.30,`${s} ${w}: a step of ${most.toFixed(2)} mm in the edge`);
    }
    // Behind the edge lies what one must not see: the inner side of the lids and the ball.
    for(const yaw of [-.6,0,.6]){const id=eye.draw(yaw),{W,R}=eye;let open=0;const xs=ring.map(i=>p[3*i]-H.eyes[e].centre[0]),lo=Math.min(...xs)+.002,hi=Math.max(...xs)-.002;
      for(let y=0;y<R;y++)for(let k=0;k<W;k++){const X=(k-W/2)*DOT;if(yaw===0&&(X<lo||X>hi))continue;const t=id[y*W+k];if(t<0?yaw===0&&Math.abs(y-R/2)*DOT<.008:H.a.rim&&Math.min(...eye.tri[t].slice(0,3).map(i=>H.a.rim[i]))>250)open++}
      assert.ok(open*MM<.35,`${s}, ${yaw}: ${(open*MM).toFixed(2)} mm² between the lids`)}
  }
  set({});
});
test('adding up only the muscles that have changed gives the same face as adding all of them',()=>{
  const names=face.names,rand=(s=>()=>(s=s*16807%2147483647)/2147483647)(7),v={};for(let k=0;k<60;k++){const n=names[Math.floor(rand()*names.length)];v[n]=rand()<.3?0:rand();face.set({[n]:v[n]});if(k===30){face.tier('middle');face.tier('near')}}
  const far=g.attributes.position.array.slice(),turned=g.attributes.normal.array.slice(),clean=headGeometry(H),one=heroFace(H,clean);one.set({...zero,...v});let off=0;for(let i=0;i<far.length;i++)off=Math.max(off,Math.abs(far[i]-clean.attributes.position.array[i]),.01*Math.abs(turned[i]-clean.attributes.normal.array[i]));assert.ok(off<1e-6,String(off));set({});
});
