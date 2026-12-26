// The rule that keeps the skirt before a thigh lifted up a flight (hero-cloth-steps.test.mjs) must be felt nowhere else. Where both thighs are lifted it
// once held each half of the skirt on its thigh, and from in front one looked in between his knees; and at every step on level ground single threads of the
// skirt twitched by ten to twenty centimetres.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {seatLab} from './support/seat-lab.mjs';import {bare,thighs,skirt} from './support/covered.mjs';
const lab=await seatLab(),WEAR={
  'the sack':{tunic:'t-sack',belt:'b-cord',mantle:null,feet:'f-plain',hand:null},'the cream tunic':{tunic:'t-cream',belt:'b-woven',mantle:null,feet:'f-laced',hand:null},
  'mantle and staff':{tunic:'t-cream',belt:'b-woven',mantle:'m-madder',feet:'f-laced',hand:'s-staff'}};
// Pictures from three places in front in which more than 12 of 145,000 points show the undergarment, in this order of movements. Not none: his skirt is short,
// and squatting and lying down he draws his knees up. Without the rule there are 10 18 47 of them sitting, 12 130 112 squatting and 0 39 0 stooping (sack,
// cream tunic, mantle); where the rule held both thighs there were 45 64 102, 138 138 138 and 39 37 53.
const SEEN={sits:[25,35,65],'squats at a hearth':[60,135,130],stoops:[15,45,15]};
for(const [i,[name,wear]] of Object.entries(WEAR).entries())test(`sitting down, squatting and stooping his skirt falls in between his knees: ${name}`,async t=>{
  await lab.wear(wear);for(const [what,most] of Object.entries(SEEN)){const all=lab.run(what).rows.flatMap(r=>Object.values(r.n)),n=all.filter(x=>x>12).length;t.diagnostic(`${what}: ${n} of ${all.length} pictures, at worst ${Math.max(...all)} points`);assert.ok(n<=most[i],`${what}: the undergarment is seen in ${n} of ${all.length} pictures`)}
});
// Without the rule 0 to 15 of 295 pictures, with it on level ground too 45 to 102, in a crouch 180 of 199. Under the mantle the tunic is pushed about anyway: there it is
// not asked.
for(const name of ['the sack','the cream tunic'])test(`walking, jogging and crouching no thread of the skirt twitches: ${name}`,async t=>{
  await lab.wear(WEAR[name]);for(const what of ['walks','jogs','crouches']){const {jolts,pictures}=lab.run(what,{each:0});t.diagnostic(`${what}: ${jolts} of ${pictures} pictures`);assert.ok(jolts<=.06*pictures,`${what}: in ${jolts} of ${pictures} pictures a thread of the skirt is thrown about by more than 5 cm`)}
});

// He leans down, lies and swings up again within half a second. Measured in every picture, twelve winds each, 4 mm into the wool, as in hero-cloth-steps.test.mjs:
// From 5.1 s on he sits. The skirt lies over his thighs: 1.6 % of them bare at most in the sack, that is two points of the net, 1 % in the cream tunic, none under
// the mantle. It was 12 to 19 %, 10 to 15 % and up to 9 %, when the skirt slid off his knees, his hand on his lap pressed the wool into the thigh, and the tunic
// counted as covered where no mantle lay on it.
// Before that, in the swing, the hem of the sack slips up over the left knee as he puts that leg down, a strip of a few centimetres: in every wind, for 1 to 6 pictures in a
// row, 8 % of the thighs at worst. The place the skirt is led to leaves the knee bare there as well, so leading it earlier or harder does not help. When the skirt slid
// off, it was 20 pictures in a row and 20 %. Two pictures more than measured are allowed, for the wind depends on what ran before.
const SITS=.03,ROW=8,SWING=.12;
for(const [name,winds] of [['the sack',12],['the cream tunic',4],['mantle and staff',4]])test(`sitting up from lying the skirt comes to lie over his knees, and no skin shows on his lap: ${name}`,{timeout:240000},async t=>{
  await lab.wear(WEAR[name]);const use=thighs(lab.body),tris=skirt(lab.body);
  for(let wind=0;wind<winds;wind++){
    let row=0,most=0,swing=0,rest=0,pictures=0;lab.rig.hero.airs=wind*7.3;
    lab.run('sits',{each:0,seen:true,look:now=>{if(now<4.3||now>6)return;const x=bare(lab.body,use,tris.all,.004,tris.front).share;pictures++;if(now<5.1){row=x>.05?row+1:0;most=Math.max(most,row);swing=Math.max(swing,x)}else rest=Math.max(rest,x)}});
    const say=`wind ${wind}: in the swing ${most} pictures in a row over 5 %, at worst ${(100*swing).toFixed(1)} %; seated ${(100*rest).toFixed(1)} %`;t.diagnostic(say);assert.ok(pictures>90,'he is looked at');
    assert.ok(rest<SITS,say);assert.ok(most<=ROW&&swing<SWING,say)}
});
