// The face of Lykos in action: what his mouth does with a line, where he looks, when he blinks, what things do to him.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {T,dressed} from './support/hero-rig.mjs';
import {lineOf,sounds,shapes} from '../src/game/hero-speech.js';
import {MOODS,REACTIONS,CALM,STRAIN,SUN,PANT,HABITS,sides,moodOf,politeAt} from '../src/game/hero-feelings.js';
import {Exchange} from '../src/game/hero-talk.js';
import {emit} from '../src/game/bus.js';

const {body,motion}=await dressed();
const DT=1/60,line=(text,o)=>{const l=lineOf(text,o),rows=[];for(let t=0;t<=l.seconds+.3;t+=DT)rows.push(l.at(t,{t}));return {l,rows}},most=(rows,k)=>Math.max(...rows.map(r=>r[k])),near=(rows,t,k)=>rows.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a)[k];

test('lips shut on m, b and p, open on a, round on oo; f takes the lower lip under the teeth',()=>{
  const {l,rows}=line('Papa, a boat, my moon.');for(const s of l.segs)if(s.k==='m'){const open=near(rows,s.t,'jawOpen')-near(rows,s.t,'mouthClose');assert.ok(open<.06,`${s.k} at ${s.t.toFixed(2)}: still open by ${open.toFixed(2)}`)}
  assert.ok(most(line('father').rows,'jawOpen')>.42);assert.ok(most(line('food').rows,'mouthPucker')>.55);assert.ok(most(line('five').rows,'mouthRollLower')>.5);assert.ok(most(line('sheep').rows,'mouthStretch')>.24);assert.ok(most(line('sheep').rows,'jawOpen')<.3);
});
test('one shape goes over into the next: no jump, and at the end the mouth is shut',()=>{
  for(const how of ['speak','mutter','sing','call']){const {rows}=line('My father sails with the fleet. Whose bread is that? No, I never saw him!',{how});
    for(let i=1;i<rows.length;i++)for(const k in rows[i])if(k!=='t')assert.ok(Math.abs(rows[i][k]-rows[i-1][k])<.24,`${how}, ${k} at ${rows[i].t.toFixed(2)}: ${rows[i-1][k].toFixed(2)} to ${rows[i][k].toFixed(2)}`);
    for(const k in rows[0])if(k!=='t'){assert.ok(Math.abs(rows.at(-1)[k])<.12,`${how}: ${k} is left at ${rows.at(-1)[k].toFixed(2)}`)}}
  assert.ok(most(line('father',{how:'mutter'}).rows,'jawOpen')<.6*most(line('father').rows,'jawOpen'));
});
test('he speaks as fast as people do, and in the time he is given',()=>{
  const text='I came in with the grain ship. She lay two days off Sounion and nobody would say why.',l=lineOf(text),n=text.length/l.seconds;assert.ok(n>10&&n<18,n.toFixed(1)+' letters a second');
  assert.ok(Math.abs(lineOf(text,{seconds:5}).seconds-5)<.01);assert.ok(l.rests.length===1&&l.beats.length>5);assert.equal(lineOf('').seconds,0);assert.equal(lineOf('...').seconds,0);
  assert.deepEqual(lineOf('No, I never saw him.').signs.map(s=>s.what),['no']);
});
test('every word of the story has a sound, and none is without a vowel',()=>{
  const words=new Set();for(const f of ['story-text','pack-people','pack-market','pack-three'])for(const w of readFileSync(new URL(`../src/game/${f}.js`,import.meta.url),'utf8').replace(/[’]/g,"'").match(/'[^'\n]{12,}'/g)?.join(' ').match(/\b[a-z]{2,}\b/g)??[])words.add(w);
  assert.ok(words.size>1500,words.size+' words');const mute=[...words].filter(w=>/[aeiouy]/.test(w)&&!/[AaVeiIOUuRD]/.test(shapes(w)));assert.ok(mute.length<4,mute.join(' '));void sounds;
});
test('only names that the head knows',()=>{
  for(const [n,o] of Object.entries({...MOODS,...Object.fromEntries(Object.entries({...REACTIONS,...HABITS}).map(([k,r])=>[k,r.face])),CALM,STRAIN,SUN,PANT}))for(const k in sides(o))assert.ok(['lids','tilt','drop','lean','lift','chest','hands','eyes','away','quick'].includes(k)||body.face.names.includes(k),n+': '+k);
  assert.equal(moodOf('Whose bread is this?'),'curious');assert.equal(moodOf('Thank you.'),'warm');assert.equal(moodOf('The third house.'),null);assert.equal(moodOf('Whose friend are you, then, and what for.'),null);assert.equal(moodOf('It is the bit where they stop being funny.'),null);
});

const {act}=body.face,{pose}=body,v=new T.Vector3(),q=new T.Quaternion();motion.place(0,0,0,0,()=>0);body.reset();
let eye=[0,0];{const g=body.face.gaze;body.face.gaze=(a,b)=>{eye=[a,b];g(a,b)}}
const get=n=>body.face.get(n),frame=(each,look=[0,0])=>{motion.update(DT,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look});body.follow(DT,motion);each?.();pose.write()},run=(s,each,look)=>{for(let t=0;t<s;t+=DT)frame(()=>each?.(t),look)};
const fresh=()=>{act.feel(null);act.look(null);act.hush();motion.act=null;motion.effort=0;motion.place(0,0,0,0,()=>0);body.reset();run(1.5)};
/** The way he looks, in his own space: eyes and head together. */
const sees=()=>{const [a,b]=eye;v.set(Math.sin(a)*Math.cos(b),-Math.sin(b),Math.cos(a)*Math.cos(b));const h=pose.list[pose.at.Head];return v.applyQuaternion(q.copy(h.Q).multiply(h.Q0.clone().invert()))};
const eyes=()=>{const h=pose.list[pose.at.Head];return new T.Vector3(0,1.686,.094).sub(h.P0).applyQuaternion(h.Q.clone().multiply(h.Q0.clone().invert())).add(h.P)};

test('he says a line with his lips and is silent after it',()=>{
  fresh();const s=act.say('My father was a baker.');assert.ok(s>1&&s<4);let open=0;run(s,()=>{open=Math.max(open,get('jawOpen'))});assert.ok(open>.3,'open '+open);run(.8);assert.equal(act.speaking,0);assert.ok(get('jawOpen')<.05,'left open '+get('jawOpen'));
  act.say('But listen to me, all of you.');run(.5);act.hush();run(.5);assert.equal(act.speaking,0);
});
test('he looks into the eyes of whom he talks with: the eyes at once, the head after them, and they stay on it',()=>{
  fresh();const you={x:.75,y:1.52,z:1.0};act.look(()=>you);const angle=()=>sees().angleTo(new T.Vector3(you.x,you.y,you.z).sub(eyes()));let on=0,all=0,quick=null,late=0;
  run(8,t=>{const a=angle();if(quick===null&&a<.07)quick=t;if(t>1.2){all++;if(a<.09)on++;late=Math.max(late,Math.hypot(...eye))}});
  assert.ok(quick!==null&&quick<.75,'found after '+quick);assert.ok(on/all>.6,`on it ${(100*on/all).toFixed(0)} % of the time`);assert.ok(late<.62,'an eye turned by '+late);
  // Looked for with the head, the eyes need not stand in their corners.
  let side=0,n=0;run(4,()=>{side+=Math.abs(eye[0]);n++});assert.ok(side/n<.28,'eyes aside by '+(side/n).toFixed(2));act.look(null);
});
test('he blinks as people do, fast down and slower up',()=>{
  fresh();let n=0,shut=false,down=0,up=0,was=0,longest=0,since=0;run(60,()=>{const b=get('eyeBlinkLeft');if(b>.6&&!shut){shut=true;n++}if(b<.3)shut=false;if(b>was)down++;if(b<was)up++;was=b;since=b>.9?since+DT:0;longest=Math.max(longest,since)});
  assert.ok(n>9&&n<45,n+' in a minute');assert.ok(up>1.5*down*.7,`${down} down, ${up} up`);assert.ok(longest<.2,'shut for '+longest);
});
test('a run opens his mouth, a blow shuts his eyes, a step on the way does neither; and it passes',()=>{
  fresh();const calm=get('jawOpen');motion.effort=0;run(.1);let open=0;for(let i=0;i<120;i++){motion.effort=.9;frame();open=Math.max(open,get('jawOpen'))}assert.ok(open>.18,'panting '+open);motion.effort=0;run(4);assert.ok(get('jawOpen')<calm+.05);
  emit('bump',{force:'run',x:0,z:1,side:1});let wince=0,brow=0;run(.3,()=>{wince=Math.max(wince,get('eyeSquintLeft'));brow=Math.max(brow,get('browDownLeft'))});assert.ok(wince>.4&&brow>.4,`${wince} ${brow}`);run(1.6);assert.ok(get('eyeSquintLeft')<.1,'still '+get('eyeSquintLeft'));
  emit('land',{height:.1});let shut=0;run(.12,()=>{shut=Math.max(shut,get('mouthPressLeft'))});assert.ok(shut<.3);
});
test('a feeling comes and goes; what others set in his face stays theirs',()=>{
  fresh();act.feel('warm');run(2);assert.ok(get('mouthSmileLeft')>.5&&get('cheekSquintLeft')>.3);act.feel(null);run(3);assert.ok(get('mouthSmileLeft')<.03);
  act.feel({worry:.9,knit:.1,smile:0,lids:.2});run(1.5);assert.ok(get('browInnerUp')>.5);act.feel('sad',.2);run(4);assert.ok(get('browInnerUp')<.2,'passed '+get('browInnerUp'));
  body.face.set({cheekPuff:.5});run(.2);assert.equal(get('cheekPuff'),.5);body.face.set({cheekPuff:0});
});
// Asked by the lids: a brow he also lifts for nothing now and then.
test('after a long climb he stands and looks, once',()=>{
  fresh();for(let i=0;i<=600;i++){motion.y=i*.06;body.follow(DT,motion)}let wide=0;for(let t=0;t<4;t+=DT){motion.y=36;body.follow(DT,motion);wide=Math.max(wide,get('eyeWideLeft'))}assert.ok(wide>.3,'awe '+wide);
  for(let t=0;t<12;t+=DT){motion.y=36;body.follow(DT,motion)}wide=0;for(let t=0;t<4;t+=DT){motion.y=36;body.follow(DT,motion);wide=Math.max(wide,get('eyeWideLeft'))}assert.ok(wide<.2,'again '+wide);motion.y=0;
});
test('the answer he chose is said before he listens to the next line',()=>{
  const played=[],heard=[],said=[];let left=0;const face={act:{say:(t,o)=>{said.push([t,o.seconds??null]);return left=o.seconds??t.length/14},hush(){left=0},hears:t=>heard.push(t),get speaking(){return left}}};
  const hero={leads:true,body:{height:1,face},motion:{act:null},walker:{worldPos:{x:0,z:0},velocity:{},reducedMotion:false,_feetY:0},play(n){played.push(n);this.motion.act=n},going:[0,0]},other={at:()=>({x:0,y:1.6,z:1.4}),turn(){},leave(){}};
  const e=new Exchange(hero,other);e.says('them','Whose are you?');assert.deepEqual(played,['listen']);e.says('me','Of Lykon, the baker, and of nobody else in this whole street, I promise.',{chosen:true});e.says('them','Then you know the oven.');assert.equal(played.at(-1),'talk');assert.ok(said.at(-1)[1]<=2.6,'an answer keeps nobody waiting');
  e.body(DT);assert.equal(played.at(-1),'talk');left=0;e.body(DT);assert.equal(played.at(-1),'listen');assert.equal(heard.at(-1),'Then you know the oven.');e.end();
});
test('the lines find their places in the shader of the skin',async()=>{
  const m=body.parts.head.material,s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};m.onBeforeCompile(s,{});
  assert.ok(s.uniforms.flPicture&&/textureGrad\(flPicture/.test(s.fragmentShader)&&/vLines=facesLines/.test(s.vertexShader));assert.match(m.customProgramCacheKey(),/lines/);
  fresh();act.feel('afraid');run(2);assert.ok(s.uniforms.flBrow.value.x>.6,'forehead '+s.uniforms.flBrow.value.x);act.feel(null);run(3);assert.ok(s.uniforms.flBrow.value.x<.25,'smooth again '+s.uniforms.flBrow.value.x);
});

/** Where his nose points: [to his left, down], in the level space he stands in. */
const nose=()=>{const h=pose.list[pose.at.Head],f=new T.Vector3(0,0,1).applyQuaternion(h.Q.clone().multiply(h.Q0.clone().invert()));return [Math.atan2(f.x,f.z),-Math.asin(f.y)]};
test('twenty changes of speaker at odd moments: his head never turns more than four degrees from one picture to the next',()=>{
  fresh();act.look(()=>({x:.2,y:1.6,z:1.5}));const was=new T.Quaternion(),now=new T.Quaternion();let worst=0,first=true,at='';motion.act='talk';
  const watch=n=>()=>{const h=pose.list[pose.at.Head];now.copy(h.Q);if(!first){const a=was.angleTo(now);if(a>worst){worst=a;at=n}}first=false;was.copy(now)};
  motion.talking=0;const talks=s=>{const k=watch(motion.act);for(let t=0;t<s;t+=DT){motion.talking=Math.min(1,(motion.talking??0)+DT/.3);frame(k)}};talks(.7);
  for(let i=0;i<20;i++){motion.act=i%2?'talk':'listen';if(i%2)act.say('No, I never saw him! And who would say so?');else{act.hush();act.hears('Whose are you?')}talks([.13,.9,.31,2.17,.05,1.4,.62][i%7])}
  act.look(null);act.hush();motion.act=null;motion.talking=0;assert.ok(worst*180/Math.PI<4,`${(worst*180/Math.PI).toFixed(1)} degrees, on the way to ${at}`);
});
test('somebody behind him: he turns to that side and keeps his face level',()=>{
  for(const x of [.02,-.02,.9]){fresh();act.look(()=>({x,y:1.69,z:-1.5}));let low=0,far=0;run(5,t=>{if(t>1){const [a,b]=nose();low=Math.max(low,Math.abs(b));far=Math.max(far,Math.abs(a))}});
    assert.ok(low*180/Math.PI<5,`x ${x}: nose ${(low*180/Math.PI).toFixed(1)} degrees off level`);assert.ok(far>.8,`x ${x}: only ${far.toFixed(2)} round`)}act.look(null);
});
test('moods differ in how he carries his head, and a quiet face is not a dead one',()=>{
  const at={};for(const m of ['sad','stern','awe','warm','curious']){fresh();act.feel(m);run(2);let n=[0,0],c=0;run(3,()=>{const x=nose();n[1]+=x[1];c++});at[m]=n[1]/c}act.feel(null);
  assert.ok(at.sad>at.awe+.2,`${at.sad} ${at.awe}`);assert.ok(at.stern>at.curious+.06);
  fresh();let small=0,on=false;run(60,()=>{const x=Math.max(get('mouthPressLeft')-.25,get('noseSneerLeft')-.25,get('browOuterUpLeft')-.3,get('mouthLeft')-.2,get('browDownLeft')-.25,get('browInnerUp')-.2);if(x>0&&!on){on=true;small++}if(x<=-.05)on=false});assert.ok(small>=4&&small<=14,small+' small things in a minute');
});
// The judge of round 2: sad, he looked as if it hurt or disgusted him, one corner of the mouth dragged down through the whole sentence; afraid, amazed and curious were one face.
test('sad while he speaks is a matter of the eyes: the corners of the mouth are even, small, and let go on every open vowel',()=>{
  fresh();act.look(()=>({x:0,y:1.6,z:1.5}));act.feel('sad');run(1.5);let most_=0,off=0,open=0,brow=0,n=0,down=-1;act.say('He was my father. I never saw him again. That was in the winter, and nobody came.');
  run(4,()=>{const l=get('mouthFrownLeft'),r=get('mouthFrownRight');most_=Math.max(most_,l,r);off=Math.max(off,Math.abs(l-r));if(get('jawOpen')>.28)open=Math.max(open,l);brow+=get('browInnerUp');down=Math.max(down,nose()[1]+eye[1]);n++});act.hush();act.feel(null);act.look(null);
  assert.ok(most_<.36,'corners down by '+most_.toFixed(2));assert.ok(off<.03,'one more than the other by '+off.toFixed(2));assert.ok(open<.12,'on an open vowel '+open.toFixed(2));assert.ok(brow/n>.8,'brows '+(brow/n).toFixed(2));assert.ok(down>.24,'the eyes fall '+down.toFixed(2));
});
test('afraid, amazed and curious each have brows and lids of their own, also while he speaks',()=>{
  const at={},names=['browInnerUp','browOuterUpLeft','browOuterUpRight','browDownLeft','browDownRight','eyeWideLeft','eyeSquintLeft','eyeSquintRight'];
  for(const m of ['afraid','awe','curious','sad']){fresh();act.look(()=>({x:0,y:1.6,z:1.5}));act.feel(m);run(2);act.say('He was my father. I never saw him again.');const s=names.map(()=>0);let n=0;run(2,()=>{names.forEach((k,i)=>{s[i]+=get(k)});n++});at[m]=s.map(x=>x/n);act.hush()}act.feel(null);act.look(null);
  const k=Object.keys(at);for(const a of k)for(const b of k)if(a<b)assert.ok(Math.hypot(...at[a].map((x,i)=>x-at[b][i]))>.6,`${a} and ${b}: ${Math.hypot(...at[a].map((x,i)=>x-at[b][i])).toFixed(2)}`);
});
test('a jar that breaks opens his eyes: no blink for a third of a second, then he looks at the shards',()=>{
  fresh();emit('jar',{what:'broken',x:1.0,y:.1,z:1.2});let shut=0,wide=0;run(.35,()=>{shut=Math.max(shut,get('eyeBlinkLeft'));wide=Math.max(wide,get('eyeWideLeft'))});assert.ok(shut<.1&&wide>.7,`${shut} ${wide}`);
  let turn=0,down=0;run(1.6,()=>{const [a,b]=nose();turn=Math.max(turn,a+eye[0]);down=Math.max(down,b+eye[1])});assert.ok(turn>.35&&down>.4,`${turn} ${down}`);
});

/** As frame(), under a sun `high` degrees up that stands before him, with somebody to look at or nobody. */
const light=(high,each)=>{const h=high*Math.PI/180,hero={walker:{engine:{sunDir:{x:0,y:Math.sin(h),z:Math.cos(h)},skyState:{sun:{altitudeDeg:high}}}}};motion.update(DT,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look:[0,0]});const was=motion.jolt;motion.jolt={hero};body.follow(DT,motion);motion.jolt=was;each?.();pose.write()};
/** How far his head lies on one side, degrees. */
const roll=()=>{const h=pose.list[pose.at.Head];return Math.asin(v.set(1,0,0).applyQuaternion(q.copy(h.Q).multiply(h.Q0.clone().invert())).y)*180/Math.PI};
test('in every mood and every light his eyes are open but for a blink: the lids together never come down to the pupil',()=>{
  // Seen in the studio at 1.1 m (reports/hero10/acting-r3.md): with a lid of .19 and a squint of .75 the pupil and the lower half of the iris are free.
  for(const m of [null,...Object.keys(MOODS)])for(const high of [70,8,-20]){fresh();act.feel(m);act.look(()=>({x:.05,y:1.62,z:1.2}));let n=0,shut=0,worst=0,at='';
    for(let i=0;i<360;i++)light(high,()=>{if(i<120)return;n++;const b=get('eyeBlinkLeft');if(b>.20){shut++;return}/* over .19 (HANG) it is a blink on its way */const s=get('eyeSquintLeft');if(b+.25*s>worst){worst=b+.25*s;at=`lid ${b} squint ${s}`}});
    assert.ok(worst<.38,`${m} under a sun at ${high}: ${at}`);assert.ok(shut/n<.34,`${m} at ${high}: shut ${(100*shut/n).toFixed(0)} % of the time`)}
  act.feel(null);act.look(null);
});
test('he speaks with his head upright: never long on one side, whatever he feels',()=>{
  for(const m of [null,...Object.keys(MOODS)]){fresh();act.feel(m);act.look(()=>({x:0,y:1.62,z:1.25}));motion.act='talk';motion.talking=0;act.say('My father sails with the fleet, and nobody has heard of him since the spring. They say that nine ships came home, and that is all.');const r=[];
    for(let i=0;i<420;i++){motion.talking=Math.min(1,motion.talking+DT/.3);frame(()=>{if(i>60)r.push(Math.abs(roll()))})}r.sort((a,b)=>a-b);
    assert.ok(r[r.length>>1]<8,`${m}: ${r[r.length>>1].toFixed(1)} degrees half of the time`);assert.ok(r.at(-1)<12.5,`${m}: ${r.at(-1).toFixed(1)} for a moment`)}
  motion.act=null;motion.talking=0;act.feel(null);act.look(null);act.hush();
});
test('a talk begins and ends in the low sun: nothing in his face jumps',()=>{
  fresh();for(let i=0;i<240;i++)light(12);assert.ok(get('eyeSquintLeft')>.3,'he does not mind the sun: '+get('eyeSquintLeft'));let was=null;
  const watch=n=>()=>{const now=Object.fromEntries(body.face.names.map(k=>[k,get(k)]));if(was)for(const k in now)if(!/eyeBlink|eyeLook|cheekSquint|browDown/.test(k))assert.ok(Math.abs(now[k]-was[k])<=.10,`${n}: ${k} from ${was[k]} to ${now[k]}`);was=now};
  for(const n of [1,2]){act.look(()=>({x:0,y:1.62,z:1.2}));for(let i=0;i<90;i++)light(12,watch('begins '+n));act.look(null);for(let i=0;i<90;i++)light(12,watch('ends '+n))}
});
test('before a wide view: first his eyes, then his lips part, no blink and nothing rounded; three seconds later it is joy',()=>{
  fresh();act.feel('awe');let eyes=null,lips=null,shut=0,funnel=0;run(2.6,t=>{if(eyes===null&&get('eyeWideLeft')>.3)eyes=t;if(lips===null&&get('jawOpen')>.20)lips=t;if(t>.3)shut=Math.max(shut,get('eyeBlinkLeft'));funnel=Math.max(funnel,get('mouthFunnel'))});
  assert.ok(eyes!==null&&lips!==null&&eyes<lips,`eyes ${eyes} lips ${lips}`);assert.ok(shut<.3&&funnel<.08,`${shut} ${funnel}`);assert.ok(get('browOuterUpLeft')<.6);run(4);assert.ok(get('mouthSmileLeft')>.2&&get('jawOpen')<.16,`${get('mouthSmileLeft')} ${get('jawOpen')}`);act.feel(null);
});
test('three seconds of a sprint part his lips; after eight he stands and pants, mouth and shoulders in one beat, and has it back in ten seconds',()=>{
  fresh();const go=(s,speed,each)=>{for(let t=0;t<s;t+=DT){motion.update(DT,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look:[0,0]});motion.speed=speed;body.follow(DT,motion);each?.(t);pose.write()}};
  let open=0;go(4,6.5,()=>{open=Math.max(open,get('jawOpen'))});assert.ok(open>.06,'after four seconds '+open);go(4.5,6.5);let most=0,least=1;go(3,0,()=>{const j=get('jawOpen');most=Math.max(most,j);least=Math.min(least,j)});assert.ok(most>.5&&most-least>.25,`${least} to ${most}`);
  go(8,0);let left=0;go(1,0,()=>{left=Math.max(left,get('jawOpen'))});assert.ok(left<.12,'still '+left);
});
// "Good day. My father builds five fast boats." He beamed to the end of it. A courtesy is half a smile and over with its sentence; what the story asks for stays as it is.
test('a friendly word is friendly as long as its sentence, and a plain one leaves the corners of his mouth alone',()=>{
  assert.deepEqual(['Good day. My father builds boats.','He builds boats. Thank you.','He builds boats.','Thank you!'].map(politeAt),[0,1,-1,0]);
  const smile=(text,o)=>{fresh();act.feel(null);run(2);const s=act.say(text,o),row=[];run(s+.6,()=>row.push(get('mouthSmileLeft')));return {row,s}},most=r=>Math.max(...r);
  const {row,s}=smile('Good day. My father builds five fast boats.'),end=lineOf('Good day. My father builds five fast boats.').rests.find(r=>r.end).t;
  assert.ok(most(row.slice(0,Math.round(60*(end+.2))))>.12,'he greets with '+most(row).toFixed(2));assert.ok(most(row)<.62,'he beams: '+most(row).toFixed(2));
  assert.ok(most(row.slice(Math.round(60*(end+1.1))))<.10,'and builds boats with '+most(row.slice(Math.round(60*(end+1.1)))).toFixed(2));
  assert.ok(most(smile('My father builds five fast boats.').row)<.10);assert.ok(most(smile('Come in and sit down.',{mood:'warm'}).row)>.5);void s;
});
