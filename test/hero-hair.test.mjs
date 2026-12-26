// The hair and the stubble of Lykos: hair by hair on his own head, held by it, moved by it, and far fewer from far away.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,statSync} from 'node:fs';
import {R,T,dressed} from './support/hero-rig.mjs';

const {body,motion}=await dressed(),{hairFiles,buildHair,shareAt,HERO_HAIR}=await import('../src/game/hero-hair.js');
const {curls:hair,soft,shade,chin}=body.parts,head=body.parts.head,{F}=await hairFiles({},'full'),{a}=F,at=head.geometry.attributes.position;
const place=(s,p,out=new T.Vector3())=>out.set(...[0,1,2].map(c=>a.at[3*(s*F.points+p)+c]/32767*F.scale+F.origin[c]));
const seat=(corners,shares,i,out=new T.Vector3())=>{const w0=shares[2*i]/255,w1=shares[2*i+1]/255,v=new T.Vector3();out.set(0,0,0);for(const [e,w] of [w0,w1,1-w0-w1].entries())out.addScaledVector(v.fromBufferAttribute(at,corners[3*i+e]),w);return out};

test('one file, small enough, and grown on the head he wears',()=>{
  // 2.2, not 2.0 MB as before: since the third round each point of a hair keeps how light it was in the owner's pictures (0.2 MB).
  assert.ok(statSync(R+HERO_HAIR).size<2.2e6);assert.equal(F.head.points,at.count,'run pipeline/build_hero_hair.py after a new head');
  let far=0;for(let s=0;s<F.strands;s+=7)far=Math.max(far,place(s,0).distanceTo(seat(a.root,a.share,s)));
  assert.ok(far<.004,`a hair begins ${(far*1000).toFixed(1)} mm from its place on the scalp`);
});
test('thick hair of some centimetres, no hair in his face or far from his head',()=>{
  assert.ok(F.strands>15000&&F.strands<24000);const v=new T.Vector3(),mid=new T.Vector3(0,1.7,.005);let low=9,out=0,brow=9;
  for(let s=0;s<F.strands;s++)for(let p=0;p<F.points;p++){place(s,p,v);low=Math.min(low,v.y);out=Math.max(out,v.distanceTo(mid));if(Math.abs(v.x)<.05&&v.z>.09)brow=Math.min(brow,v.y)}
  // 1.580, not 1.585 as in the first round: the nape now runs out in an uneven V, as in the owner's pictures, and its middle reaches 2 mm lower.
  assert.ok(low>1.580,'below the nape '+low);assert.ok(out<.16,'stands off '+out);assert.ok(brow>1.712,'hangs into the eyes '+brow);
});
test('the hair hangs on the bone of the head, and goes to the solid pass and the soft one alike',()=>{
  const bone=hair.parent;assert.ok(/Head$/.test(bone.name));assert.equal(soft.parent,bone);assert.equal(soft.geometry,hair.geometry);assert.ok(soft.renderOrder>10001,'the soft edge has to come after the sky and its stars');assert.ok(hair.renderOrder<10000);
  assert.equal(soft.material.depthWrite,false);assert.equal(hair.material.depthWrite,true);
});
test('far away there are fewer hairs and fewer points; a level is never asked for more than it has',()=>{
  const range=()=>hair.geometry.drawRange.count/3,all=[];for(const d of [1,4,20]){body.see(d,56,1);all.push(range())}body.see(4,56,1);
  assert.ok(all[0]<340000&&all[1]<85000&&all[2]<10000,all.join(' '));
  // What is really drawn is less: the list ends with the hairs that are seen. From nine metres on 6,000 triangles are all he may cost.
  assert.ok(all[2]*.066/.10<6000,'from afar '+all[2]*.066/.10);
  let before=1;for(let d=.2;d<40;d*=1.1){const s=shareAt(d);assert.ok(s<=before&&s>0);before=s}
  assert.ok(shareAt(1.9)*1.12<=.35,'at 1.9 m the middle list is too short');assert.ok(shareAt(8.2)*1.12<=.067,'at 8.2 m the far list is too short');
});
test('hair sways when he runs and lies still when he stands',()=>{
  const guides=hair.material.userData.guides;motion.place(0,0,0,0,()=>0);body.reset();let most=0;
  const run=(v,n)=>{let far=0;for(let i=0;i<n;i++){run.z=(run.z??0)+v/60;motion.update(1/60,{x:0,y:0,z:run.z,vx:0,vz:v,grounded:true,vy:0,ground:()=>0,look:[0,0]});body.follow(1/60,motion);if(i>n/2)for(const g of guides)far=Math.max(far,g.length())}return far};
  most=run(4.6,120);assert.ok(most>.003&&most<.022,'running: '+most);const still=run(0,240);assert.ok(still<.004,'standing: '+still);
});
test('a lock is stiffer the further it bends: at a run none hangs at the stop, and each swings with the step',()=>{
  const guides=hair.material.userData.guides,all=[],tracks=guides.map(()=>[]);motion.place(0,0,0,0,()=>0);body.reset();
  for(let i=0,z=0;i<240;i++){z+=4.6/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:4.6,grounded:true,vy:0,ground:()=>0,look:[0,0]});body.follow(1/60,motion);if(i>=120)for(const [k,g] of guides.entries()){all.push(g.length());tracks[k].push(g.clone())}}
  all.sort((x,y)=>x-y);const middle=all[all.length>>1],high=all[Math.floor(all.length*.98)];assert.ok(middle>.002&&middle<.010,'half of the time below '+middle);assert.ok(high<.0155,'at the stop: '+high);
  const swing=t=>Math.max(...t.map(p=>Math.max(...t.map(q=>p.distanceTo(q)))));assert.ok(swing(tracks[0].slice(0,42))>.004,'the hair over his brow swings '+swing(tracks[0].slice(0,42)));
});
test('his cut, followed out of the pictures: the hair on top some centimetres, the brow open in the middle, short at the nape and thin before the ear',()=>{
  const v=new T.Vector3(),root=new T.Vector3();let ear=0,long=0,brow=0,burn=0,nape=[],side=0;
  for(let s=0;s<F.strands;s++){place(s,0,root);let l=0;const last=root.clone();if(Math.abs(root.x)>.058&&root.z>-.006&&root.z<.024&&root.y<1.686)ear++;for(let p=1;p<F.points;p++){place(s,p,v);l+=v.distanceTo(last);last.copy(v)}
    // 35 mm, not 45 as in the second round: the tufts of the pictures are 35 to 50 mm long, and the long bands of that round are gone.
    if(l>.035&&root.y>1.75)long++;if(root.z>.10&&Math.abs(root.x)<.03&&root.y<1.755)brow++;if(root.y<1.675&&root.z>.02)burn++;if(root.y<1.625&&root.z<-.02)nape.push(l);if(root.y>1.70&&root.y<1.72&&Math.abs(root.x)>.07)side=Math.max(side,Math.abs(v.x))}
  assert.ok(long>6000,'long hairs on top '+long);assert.equal(ear,0,'hairs in the ear');assert.ok(brow<500,'roots low on the brow '+brow);assert.ok(burn>60&&burn<700,'before the ears '+burn);nape.sort((a,b)=>a-b);assert.ok(nape[nape.length>>1]<.020,'at the nape '+nape[nape.length>>1]);assert.ok(side<.112,'at the sides '+side);
});
test('two lamps light him hair by hair, the others together, and by day none of it runs',async()=>{
  const {hairLamps,lampSlots}=await import('../src/game/hero-hair-light.js'),{lampUniforms}=await import('../src/core/night-lights.js'),u=lampSlots(),at=new T.Vector3(0,0,-1),n=lampUniforms.lampCount.value;
  lampUniforms.lampCount.value=0;hairLamps(u,lampUniforms,at);assert.equal(u.hairLampOn.value,0);
  const lamp=(i,x,y,z,w)=>{lampUniforms.lampAt.list[i].set(x,y,z,w);lampUniforms.lampFace.list[i].set(0,0,0,1)};lamp(0,5,0,-1,.6);lamp(1,1,0,-1,.6);lamp(2,-2,0,-1,.6);lamp(3,0,0,-4,.6);lampUniforms.lampCount.value=4;hairLamps(u,lampUniforms,at);
  assert.equal(u.hairLampOn.value,1);assert.deepEqual(u.hairLamp.value.map(v=>v.x),[1,-2,0]);const {x,y}=u.hairLampHard.value;assert.ok(x>y&&y>0&&x<1,'the nearest counts most '+[x,y]);assert.ok(u.hairLampRest.value.w>0&&u.hairLampRest.value.x>0,'the fourth lights him softly from its side');
  // Two that change places: nothing jumps, for what is worked out hair by hair is only what each has over the third.
  lamp(3,-2.0001,0,-1,.6);lamp(2,1.999,0,-1,.6);hairLamps(u,lampUniforms,at);assert.ok(u.hairLampHard.value.y<.01);lampUniforms.lampCount.value=n;
});
// Until round 2 only in talks: on the page of his clothes, before pale houses, his crown ended in light grey steps, for the haze of the street lay on his loose hairs.
test('from near the loose hairs are drawn once more to say how far away they are, by lamplight also that they are hair; from afar never',async()=>{
  const {rim}=body.parts,m=rim.material,g=hair.material.userData.guides;assert.ok(rim&&g);const {lampUniforms}=await import('../src/core/night-lights.js'),n=lampUniforms.lampCount.value;
  const camera=new T.PerspectiveCamera(56,1.6,.1,100),look=()=>rim.onBeforeRender({getRenderTarget:()=>({height:810})},null,camera);camera.position.set(0,1.6,2);camera.updateMatrixWorld();
  body.see(1,56,1);lampUniforms.lampCount.value=0;look();body.follow(1/60,motion);assert.equal(rim.visible,true);assert.equal(m.colorWrite,false,'by day it writes how far away they are and nothing else');
  body.see(30,56,1);body.follow(1/60,motion);assert.equal(rim.visible,false);body.see(1,56,1);
  lampUniforms.lampAt.list[0].set(.4,0,-2,.62);lampUniforms.lampFace.list[0].set(0,0,0,1);lampUniforms.lampCount.value=1;look();body.follow(1/60,motion);assert.equal(rim.visible,true);assert.equal(m.colorWrite,true);
  // Into the picture goes only the mark in the fourth channel.
  assert.deepEqual([m.blendSrc,m.blendDst,m.blendSrcAlpha,m.blendDstAlpha],[T.ZeroFactor,T.OneFactor,T.OneFactor,T.ZeroFactor]);
  lampUniforms.lampCount.value=n;look();body.follow(1/60,motion);
});
test('nothing breaks after a jump through the city or a long picture',()=>{
  const guides=hair.material.userData.guides;motion.place(500,3,-200,1,()=>3);for(const dt of [0,.1,.1,.016,.1])body.follow(dt,motion);for(const g of guides)assert.ok(Number.isFinite(g.x)&&g.length()<.022);body.reset();for(const g of guides)assert.equal(g.length(),0);
});
test('the stubble stands on chin, lip and jaw, and goes along when he opens his mouth',async()=>{
  assert.ok(F.beard>8000);let near=0;const v=new T.Vector3();for(let i=0;i<F.beard;i++){seat(a.chin,a.chinShare,i,v);if(v.y<1.60&&v.z>.07)near++;assert.ok(v.y>1.54&&v.y<1.675,'stubble at '+v.y)}assert.ok(near>1500,'on the chin '+near);
  const moves=chin.material.userData.moves,d=moves.image.data,far=()=>{let m=0;for(let i=0;i<a.slot.length;i++)m=Math.max(m,Math.hypot(d[4*i],d[4*i+1],d[4*i+2]));return m};assert.ok(d.length>=4*a.slot.length);
  body.see(1,56,1);body.face.hold={jawOpen:.8};for(let i=0;i<3;i++)body.follow(1/60,motion);const open=far();body.face.hold={jawOpen:0};for(let i=0;i<3;i++)body.follow(1/60,motion);assert.ok(open>.006,'the chin goes down '+open);assert.ok(far()<open*.4,'and comes back');body.face.hold=null;
});
test('the shade on his skin uses the points of the head itself',()=>{
  assert.equal(shade.geometry.attributes.position,at);assert.ok(shade.geometry.index.count<=body.parts.head.geometry.index.count,'one more layer of his head at the most');const under=shade.geometry.attributes.under;let dark=0;for(let i=0;i<under.count;i++){assert.ok(under.getX(i)>=0&&under.getX(i)<=1);if(under.getX(i)<.7)dark++}assert.ok(dark>400,'dark under the hair '+dark);
});
test('the light version is made of the same file, with half the hairs in the memory of the card',async()=>{
  const {loadHeroBody}=await import('../src/game/hero-body.js'),light=await loadHeroBody({level:'light'}),n=b=>b.parts.curls.geometry.attributes.position.count;
  assert.ok(n(light)<n(body)*.33);for(const d of [1,4,20]){light.see(d,56,1);assert.ok(light.parts.curls.geometry.drawRange.count/3<85000)}
});
test('under a hat the hair lies flat, and stands up again when it comes off',()=>{
  const u=hair.material.userData.hat;hair.userData.cover({normal:[0,2,.2],at:[0,1.75,0]});assert.ok(Math.abs(u.w-1.75*u.y)<1e-9&&Math.abs(Math.hypot(u.x,u.y,u.z)-1)<1e-9);hair.userData.cover(null);assert.ok(u.w>10);
});
test('the hair he borrowed is gone',()=>assert.ok(!existsSync(R+'generated/people/hero-hair.dress')));
test('the engine puts no normal of its own into his hair, and what is soft leaves the normal of the skin under it',async()=>{
  const {attachOwnNormal}=await import('../src/core/gl-own-normal.js');
  for(const m of [hair,soft,shade,chin,body.parts.hull])assert.equal(attachOwnNormal(m.material),false,m.name+' would glow white');
  for(const m of [soft,shade,chin])assert.deepEqual([m.material.blendSrcAlpha,m.material.blendDstAlpha],[T.ZeroFactor,T.OneFactor],m.name);
});
test('light and dark lie in tufts, as in the pictures: neighbours are alike, the head as a whole is not one tone',()=>{
  const tone=(s,p)=>a.tone[s*F.points+p]>>4,cells=new Map(),v=new T.Vector3();let all=0,all2=0,n=0;
  for(let s=0;s<F.strands;s++)for(const p of [4,6]){place(s,p,v);const t=tone(s,p),k=[v.x,v.y,v.z].map(c=>Math.round(c/.006)).join();all+=t;all2+=t*t;n++;(cells.get(k)??cells.set(k,[]).get(k)).push(t)}
  const spread=all2/n-(all/n)**2;let inside=0,m=0;for(const c of cells.values())if(c.length>3){const q=c.reduce((x,y)=>x+y)/c.length;for(const t of c)inside+=(t-q)**2;m+=c.length}
  // One lock far lighter than all others is a scratch on his head from five metres off.
  assert.ok(a.tone.every(t=>t>>4<12),'a tuft lighter than any in the pictures');
  assert.ok(spread>2,'all of one tone '+spread);assert.ok(inside/m<spread*.75,`no tufts: ${(inside/m).toFixed(2)} within six millimetres, ${spread.toFixed(2)} on the whole head`);
});
test('behind, where the player sees him, light and dark run with the hair from the crown to the nape and do not change along it',()=>{
  const m=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();let n=0,dabs=0;
  for(let s=0;s<F.strands;s++){
    place(s,4,m);if(m.z>-.02||m.y>1.745||m.y<1.62)continue;let long=0,low=15,high=0;
    for(let p=1;p<F.points;p++){long+=place(s,p-1,u).distanceTo(place(s,p,v));if(p>2){const t=a.tone[s*F.points+p]>>4;low=Math.min(low,t);high=Math.max(high,t)}}
    if(long>.02){n++;if(high-low>=4)dabs++}
  }
  // 39 in a hundred in the sixth round: short light and dark patches, which crawled when he ran.
  assert.ok(n>3000);assert.ok(dabs/n<.08,`${(100*dabs/n).toFixed(0)} of a hundred hairs behind are light and dark by turns`);
});
test('the sideburns thin out into the stubble and have no lower line',()=>{
  const u=new T.Vector3(),v=new T.Vector3(),through=(y,side)=>{let n=0;for(let s=0;s<F.strands;s++)for(let p=1;p<F.points;p++){place(s,p,v);if(v.y>y||v.x*side<.052||v.z<.028||v.z>.062)continue;if(place(s,p-1,u).y>y)n++}return n};
  for(const side of [1,-1]){const whole=through(1.665,side),half=through(1.660,side),end=through(1.655,side);assert.ok(whole>30);assert.ok(half<whole*.8&&end<whole*.25,`side ${side}: ${whole}, ${half}, ${end} hairs, 5 mm apart`)}
});
test('broken tufts stand out of his outline from every side, also at the three metres the player sees him from, and none is a horn',()=>{
  // The outline by its angle round the middle of the head, against the same outline smoothed: in the third round nothing stood out by three millimetres from behind.
  const shown=[],v=new T.Vector3(),w=new T.Vector3();for(let s=0;s<F.strands;s++)if(a.look[4*s]/255<shareAt(3))shown.push(s);
  for(let yaw=0;yaw<180;yaw+=45){const c=Math.cos(yaw*Math.PI/180),n=Math.sin(yaw*Math.PI/180),far=new Float64Array(80);
    for(const s of shown){place(s,0,v);for(let p=1;p<F.points;p++){place(s,p,w);for(let e=0;e<4;e++){const u=v.clone().lerp(w,e/4),x=u.x*c-u.z*n,y=u.y-1.70,b=Math.floor((Math.atan2(y,x)*180/Math.PI+10)/2.5);if(b>=0&&b<80)far[b]=Math.max(far[b],Math.hypot(x,y))}v.copy(w)}}
    let out=0,most=0;for(let b=0;b<80;b++){const near=[...far.subarray(Math.max(0,b-5),b+6)].sort((x,y)=>x-y),d=far[b]-near[near.length>>1];if(d>.003)out++;most=Math.max(most,d)}
    assert.ok(out>=7,`seen from ${yaw} degrees ${out} places stand out`);assert.ok(most<.016,`seen from ${yaw} degrees a horn of ${(most*1000).toFixed(1)} mm`)}
});
test('no comb of hairs lies across the others on top of his head',()=>{
  const mid=[],way=[],cells=new Map(),key=(x,y,z)=>x*4096*4096+y*4096+z,root=new T.Vector3(),tip=new T.Vector3();
  for(let s=0;s<F.strands;s++){place(s,0,root);if(root.y<1.74)continue;const m=place(s,F.points>>1),q=[m.x,m.y,m.z].map(c=>Math.floor(c/.006)+1024),i=mid.length;mid.push(q);way.push(place(s,F.points-1,tip).sub(root).normalize().clone());const k=key(...q);(cells.get(k)??cells.set(k,[]).get(k)).push(i)}
  let across=0;for(let i=0;i<mid.length;i++){const l=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const j of cells.get(key(mid[i][0]+x,mid[i][1]+y,mid[i][2]+z))??[])if(j!==i)l.push(Math.abs(way[i].dot(way[j])));if(l.length>8){l.sort((x,y)=>x-y);if(l[l.length>>1]<.35)across++}}
  assert.ok(across/mid.length<.013,`${across} of ${mid.length} hairs lie across their neighbours`);
});
test('over the brow hang thin locks with skin between them, and no closed band',()=>{
  const v=new T.Vector3(),w=new T.Vector3(),wide=[],y=1.744,seen=new Uint8Array(900);
  for(let s=0;s<F.strands;s++){place(s,F.points-1,v);if(v.y<1.752&&Math.abs(v.x)<.045&&v.z>.085)wide.push(a.look[4*s+1]/255);
    place(s,0,v);for(let p=1;p<F.points;p++){place(s,p,w);if((v.y-y)*(w.y-y)<0&&w.z>.08){const x=v.x+(w.x-v.x)*(y-v.y)/(w.y-v.y),half=a.look[4*s+1]/255*.0005;for(let i=Math.max(0,Math.floor((x-half+.045)*1e4));i<Math.min(900,(x+half+.045)*1e4);i++)seen[i]=1}v.copy(w)}}
  wide.sort((x,z)=>x-z);const covered=seen.reduce((x,z)=>x+z)/900;
  assert.ok(wide.length>80&&wide[wide.length>>1]<.42,`a hair on his brow is ${wide[wide.length>>1]?.toFixed(2)} mm wide`);assert.ok(covered>.12&&covered<.40,`${Math.round(covered*100)} percent of the brow is covered there`);
});
/** Everything hair covers, seen from far off at an angle round his head: a cell is half a millimetre. */
const mask=yaw=>{const c=Math.cos(yaw*Math.PI/180),n=Math.sin(yaw*Math.PI/180),W=320,H=240,m=new Uint8Array(W*H),v=new T.Vector3(),w=new T.Vector3();
  for(let s=0;s<F.strands;s++){place(s,0,v);const wide=a.look[4*s+1]/255;for(let p=1;p<F.points;p++){place(s,p,w);const x0=(v.x*c-v.z*n+.08)*2000,y0=(1.80-v.y)*2000,x1=(w.x*c-w.z*n+.08)*2000,y1=(1.80-w.y)*2000,front=v.x*n+v.z*c;
    if(front>.045){const k=Math.ceil(Math.hypot(x1-x0,y1-y0)*2)+1,half=wide*(1-.6*p/F.points);for(let i=0;i<=k;i++){const x=x0+(x1-x0)*i/k,y=y0+(y1-y0)*i/k;for(let q=Math.floor(x-half+.5);q<=x+half-.5||q===Math.floor(x-half+.5);q++)if(q>=0&&q<W&&y>=0&&y<H)m[Math.floor(y)*W+q]=1}}v.copy(w)}}return {m,W,H}};
test('the hair over his brow has no rim: its lower border runs nowhere even for long, from the front and from both sides',()=>{
  // The border: from below, the first place where hair covers five eighths of three millimetres. In the fourth round it ran within two millimetres of one height for a centimetre and a half.
  for(const [yaw,from,to] of [[0,-.045,.045],[45,-.075,0],[-45,0,.075]]){const {m,W,H}=mask(yaw),h=[];
    for(let x=Math.round((from+.08)*2000);x<(to+.08)*2000;x++){let y=H-4;for(;y>3;y--){let sum=0;for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)sum+=m[(y+i)*W+Math.min(W-1,Math.max(0,x+j))];if(sum>=.62*49)break}h.push(y/2)}
    let even=0;for(let i=0;i<h.length;i++){let lo=h[i],hi=h[i],k=i;for(;k<h.length;k++){lo=Math.min(lo,h[k]);hi=Math.max(hi,h[k]);if(hi-lo>2)break}even=Math.max(even,(k-i)/2)}
    assert.ok(even<13.5,`from ${yaw} degrees the border runs even for ${even} mm`);assert.ok(Math.max(...h)-Math.min(...h)>=15,`from ${yaw} degrees it varies by ${Math.max(...h)-Math.min(...h)} mm`)}
});
test('by lamplight the unseen skin over his hair ends where his hair ends: no strip of sky takes the light of the lamp',()=>{
  const hull=body.parts.hull,s={uniforms:{},vertexShader:'#include <common>',fragmentShader:'#include <map_fragment>'};hull.material.onBeforeCompile(s);
  // The rule stands in the shader; here it is worked out again, with its own numbers and the thickness the card gets.
  assert.match(s.fragmentShader,/skull=max\(skull,h\.g\);if\(skull>\.5\)break;all\+=h\.r\*\.012;\}if\(\(skull<\.5\|\|vHairy<HULL_SCALP\)&&all\*150\.<HULL_SKY\)discard;/);
  const {HULL_SKY,HULL_SCALP,HULL_RIM}=hull.material.defines,{hairBox,boxAt,boxSize}=s.uniforms,map=hairBox.value,{data,width:X,height:Y,depth:Z}=map.image,parts=data.length/(X*Y*Z),read=data instanceof Uint16Array?T.DataUtils.fromHalfFloat:data instanceof Uint8Array?x=>x/255:x=>x;
  const thick=(x,y,z)=>{const u=[(x-boxAt.value.x)/boxSize.value.x*X-.5,(y-boxAt.value.y)/boxSize.value.y*Y-.5,(z-boxAt.value.z)/boxSize.value.z*Z-.5],i=u.map(Math.floor),f=u.map((q,k)=>q-i[k]);let r=0,g=0;
    for(let k=0;k<8;k++){const cx=Math.min(X-1,Math.max(0,i[0]+(k&1))),cy=Math.min(Y-1,Math.max(0,i[1]+(k>>1&1))),cz=Math.min(Z-1,Math.max(0,i[2]+(k>>2))),w=(k&1?f[0]:1-f[0])*(k>>1&1?f[1]:1-f[1])*(k>>2?f[2]:1-f[2]),o=parts*((cz*Y+cy)*X+cx);r+=w*read(data[o]);g+=w*read(data[o+1])}return [r,g]};
  const p=hull.geometry.attributes.position,nor=hull.geometry.attributes.normal,out=new T.Vector3(),hairy=hull.geometry.attributes.hairy,tri=hull.geometry.index.array,skin=head.geometry.index.array,W=480,v=[0,1,2].map(()=>new T.Vector3()),q=new T.Vector3(),w=new T.Vector3();
  const strip=(yaw,up,sky)=>{const eye=new T.Vector3(Math.sin(yaw*Math.PI/180)*.7,1.70+up,Math.cos(yaw*Math.PI/180)*.7),front=new T.Vector3(0,1.70,0).sub(eye).normalize(),right=new T.Vector3().crossVectors(front,new T.Vector3(0,1,0)).normalize(),top=new T.Vector3().crossVectors(right,front),full=new Uint8Array(W*W),bare=new Uint8Array(W*W);
    const see=o=>{q.subVectors(o,eye);const z=q.dot(front);return [W/2+q.dot(right)/z*1400,W/2-q.dot(top)/z*1400]};
    const fill=(A,B,C,f)=>{const [ax,ay]=A,[bx,by]=B,[cx,cy]=C,d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(d)<1e-9)return;for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)));y<=Math.min(W-1,Math.max(ay,by,cy));y++)for(let x=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));x<=Math.min(W-1,Math.max(ax,bx,cx));x++){const e=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/d,g=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/d;if(e>=0&&g>=0&&e+g<=1)f(x,y,e,g,d)}};
    for(let i=0;i<skin.length;i+=3)fill(...[0,1,2].map(e=>see(v[e].fromBufferAttribute(at,skin[i+e]))),(x,y)=>{full[y*W+x]=1});
    for(let s=0;s<F.strands;s++){let A=see(place(s,0,w));for(let j=1;j<F.points;j++){const B=see(place(s,j,w)),k=Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])*1.5)+1;for(let i=0;i<=k;i++){const x=Math.round(A[0]+(B[0]-A[0])*i/k),y=Math.round(A[1]+(B[1]-A[1])*i/k);if(x>=0&&x<W&&y>=0&&y<W)full[y*W+x]=1}A=B}}
    for(let i=0;i<tri.length;i+=3){for(let e=0;e<3;e++)v[e].fromBufferAttribute(p,tri[i+e]);fill(...v.map(see),(x,y,e,g,d)=>{if(d>0||full[y*W+x])return;   // turned away from the lens, or covered
        const here=q.copy(v[0]).multiplyScalar(1-e-g).addScaledVector(v[1],e).addScaledVector(v[2],g).clone(),h=hairy.getX(tri[i])*(1-e-g)+hairy.getX(tri[i+1])*e+hairy.getX(tri[i+2])*g;if(h<.06)return;const ray=here.clone().sub(eye).normalize(),look=t=>thick(here.x+ray.x*t,here.y+ray.y*t,here.z+ray.z*t);
        let near=0,skull=0;for(let k=-1;k<6;k++)near+=look(k*.004)[0];let all=near*.004;const o=out.set(0,0,0).addScaledVector(q.fromBufferAttribute(nor,tri[i]),1-e-g).addScaledVector(q.fromBufferAttribute(nor,tri[i+1]),e).addScaledVector(q.fromBufferAttribute(nor,tri[i+2]),g).normalize(),edge=T.MathUtils.smoothstep(-ray.dot(o),.10,.40);if(all*150<HULL_RIM*.80*(1-edge)+(.12-.09*h*h)*edge)return;for(let k=0;k<13;k++){const [r,b]=look(.028+k*.012);skull=Math.max(skull,b);if(skull>.5)break;all+=r*.012}if((skull<.5||h<+HULL_SCALP)&&all*150<sky)return;bare[y*W+x]=1})}
    let sheet=0;for(let y=1;y<W-1;y++)for(let x=1;x<W-1;x++){let k=1;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)k&=bare[(y+i)*W+x+j];sheet+=k}return [bare.reduce((x,y)=>x+y),sheet]};
  assert.match(s.fragmentShader,/mix\(HULL_RIM\*\(hairLampOn>0\.\?\.80:1\.\),hairLampOn>0\.\?mix\(\.12,\.03,vHairy\*vHairy\):\.15,smoothstep\(\.10,\.40,-dot\(ray,normalize\(vOut\)\)\)\)\)discard;/);
  let before=0;for(const [yaw,up] of [[0,.02],[45,.02],[90,.02],[-60,.02],[20,.35],[180,.10]]){const [bare,sheet]=strip(yaw,up,+HULL_SKY);assert.equal(sheet,0,`from ${yaw} degrees a patch without hair`);assert.ok(bare<40,`from ${yaw} degrees ${bare} points without hair`);before+=strip(yaw,up,0)[1]}
  assert.ok(before>50,'without the rule the old strip is found: '+before);
});
test('no dark band lies on the bare brow under the fringe, as if he wore a cap',()=>{
  // The head has its scalp painted 7 to 9 mm farther down the brow than the locks begin. The shade and the unseen skin over the hair may only be dark where hairs stand.
  const roots=[],v=new T.Vector3(),under=shade.geometry.attributes.under,mark=head.geometry.attributes.mark;for(let s=0;s<F.strands;s++){seat(a.root,a.share,s,v);if(Math.abs(v.x)<.05&&v.z>.074)roots.push(v.clone())}
  let bare=0,painted=0,dark=0;for(let i=0;i<at.count;i++){v.fromBufferAttribute(at,i);if(Math.abs(v.x)>.035||v.z<.085||v.y<1.70||v.y>1.79)continue;let near=9;for(const r of roots)near=Math.min(near,r.distanceTo(v));if(near<.007)continue;bare++;if(mark.getX(i)>.3)painted++;dark=Math.max(dark,under.getZ(i))}
  assert.ok(bare>40,'points of the bare brow '+bare);assert.ok(painted>5,'painted ones among them '+painted);assert.ok(dark<.12,'the shade takes the bare brow for scalp: '+dark);
});
