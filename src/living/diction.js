// Silent dialogue. The line determines gesture timing, including gaps and
// turns of thought. This is an approximation of reading, not audio lip sync.
import {curves} from '../data/diction.js';

function curve(samples,t) {
  const v = t*(samples.length-1);
  const i = Math.floor(v);
  return samples[i]+(samples[i+1]-samples[i])*(v-i);
}

export function reading(line) {
  let time=.24, stress=true, count=0, lastEmphasis=-1;
  const words=[], gestures=[];
  for (const token of line.toLowerCase().match(/[a-z’']+|[.,!?:;…—]/g) ?? []) {
    if(!/[a-z]/.test(token)){
      time += /[.?!…]/.test(token) ? .39 : .22;
      stress=true;
      continue;
    }
    const nuclei = token.replace(/([a-z])e$/,'$1').match(/[aeiouy]+/g) || ['e'];
    const accent = (stress || token.length>4 || count%5===3) && time-lastEmphasis>.59;
    const duration = .047 + .039*Math.min(6,token.length) + .129*nuclei.length;
    if(accent) {
      gestures.push({start:time-.16, length:.51+.051*nuclei.length, amount:stress?1:.68});
      lastEmphasis=time;
    }
    for (let j=0;j<nuclei.length;j++){
      const vowel=nuclei[j], beat=duration/nuclei.length;
      const closed = j===0 && /^[mbp]/.test(token);
      words.push({
        start:time+j*beat+(closed?.04:0), length:beat*(closed?.87:1.02),
        amount:(accent&&j===0?1:.69)*(/a|o/.test(vowel)?1:.71),
        round:/[ou]/.test(vowel) ? .97 : 0,
      });
    }
    time+=duration+.036;
    stress=false;
    count++;
  }
  return {words,gestures,duration:count?time+.23:0};
}

// Use a single vector for the one conversational partner. All other actors
// mask the vector to zero using their existing per-instance speaking weight.
export function sampleReading(script,time,pose) {
  let jaw=0, round=0, accent=0, nod=0;
  if (script && time>=0 && time<script.duration) {
    for (const w of script.words){
      if (w.start>time) break;
      const t=(time-w.start)/w.length;
      if(t>=1)continue;
      jaw=Math.max(jaw,w.amount*curve(curves.jaw,t));
      round=Math.max(round,w.round*curve(curves.round,t));
    }
    for (const g of script.gestures){
      if(g.start>time) break;
      const t=(time-g.start)/g.length;
      if(t>=1)continue;
      accent=Math.max(accent,g.amount*curve(curves.accent,t));
      nod+=g.amount*curve(curves.nod,t);
    }
  }
  return pose.set(jaw,round,accent,nod);
}
