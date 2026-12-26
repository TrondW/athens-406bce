// What his mouth does while he says a line: from the letters to sounds, from the sounds to shapes, and from shape to shape
// without a stop. No mesh, no clock of its own, no sound file: the lines of the game are read, not heard, so the mouth
// keeps the pace of somebody who speaks them.
//
//   const l=lineOf('Whose are you?', {how:'speak', seconds:null});
//   l.seconds, l.at(t, out)     out: jawOpen, mouthFunnel … (0..1), for the time t since he began
//   l.beats [{t, w}]            the stressed syllables: head, brows and hands go by them
//   l.rests [{t, long, end}]    between phrases: there he takes breath, blinks and looks away. end: of a sentence
//   l.signs [{t, what}]         where he says 'yes' or 'no': the head says it too
//   how: speak, mutter (hardly opens his mouth), sing (long vowels, open throat), call (over a street)
//
// Every sound pulls at each part of the mouth with its own strength, and its pull reaches into the sounds before and
// after it: an s takes the rounding of the oo that follows, a b shuts the lips whatever stands beside it. After Cohen and
// Massaro, "Modeling coarticulation in synthetic visual speech" (1993); the shapes after the visemes of MPEG-4, sizes ours.

// What a sound asks for. o jaw, f funnel, p pucker, w wide, l lower lip down, u upper lip up, c lips shut, r lower lip under the teeth, g tongue.
// A number is what is wanted, [wanted, how strongly] where it matters more or less than usual (1).
// On an open vowel the jaw alone takes the lower lip down with it, and with the lower teeth in it; the upper lip gives the edges of the upper teeth free. With the lower lip
// pulled as well the whole lower row stood in the open, the upper one behind its lip: a bite, not a word.
const S={
  _:{o:[.0,.7],f:[0,.4],p:[0,.4],w:[0,.4],l:[0,.7],u:[0,.7],c:[.0,.8],r:0,g:0},
  m:{o:[.05,.55],c:[1,7],l:[0,2],u:[0,2],r:0,f:[0,.15],p:[0,.15],w:[0,.15]},
  f:{o:[.07,1],c:[0,3],l:[0,2],u:[.30,2],r:[.85,6],f:[0,.2],p:[0,.2],w:[.05,.2]},
  T:{o:[.13,.8],c:[0,2],l:[.15,1],u:[.22,1],g:[.40,4],f:[0,.2],p:[0,.2],w:[.10,.3]},
  t:{o:[.10,.6],c:[0,1.6],l:[.15,.8],u:[.25,.8],g:[.10,2],f:[0,.12],p:[0,.12],w:[.12,.3]},
  k:{o:[.17,.5],c:[0,1.4],l:[.08,.5],u:[.20,.5],f:[0,.10],p:[0,.10],w:[.06,.2]},
  s:{o:[.045,1.6],c:[0,2],l:[.30,1.2],u:[.34,1.2],f:[0,.15],p:[0,.15],w:[.30,.6]},
  S:{o:[.10,1.2],c:[0,2],l:[.35,1],u:[.25,1],f:[.62,2.2],p:[.22,1.4],w:[0,1.2]},
  r:{o:[.13,.6],c:[0,1.4],l:[.18,.6],u:[.08,.6],f:[.22,.9],p:[.34,1.1],w:[0,.6]},
  l:{o:[.20,.6],c:[0,1.6],l:[.13,.8],u:[.24,.8],g:[.22,2],f:[0,.10],p:[0,.10],w:[.08,.3]},
  w:{o:[.07,1.2],c:[0,1],l:[0,1],u:[0,1],f:[.10,1.4],p:[.92,3.2],w:[0,1.6]},
  h:{o:[.24,.25],c:[0,1],f:[0,.05],p:[0,.05],w:[0,.05],l:[.1,.2],u:[.05,.2]},
  A:{o:[.62,2.4],c:[0,2],l:[.0,1.2],u:[.36,1.2],f:[.03,.9],p:[0,.9],w:[.04,.9]},   // father, now
  a:{o:[.52,2.2],c:[0,2],l:[.03,1.2],u:[.42,1.2],f:[0,1],p:[0,1],w:[.24,1]},        // man
  V:{o:[.40,1.8],c:[0,2],l:[.02,1],u:[.28,1],f:[.04,.8],p:[0,.8],w:[.05,.8]},       // cup
  e:{o:[.36,1.8],c:[0,2],l:[.08,1.1],u:[.36,1.1],f:[0,1],p:[0,1],w:[.26,1.1]},      // men
  i:{o:[.22,1.7],c:[0,2],l:[.12,1.1],u:[.32,1.1],f:[0,1],p:[0,1],w:[.30,1.1]},      // ship
  I:{o:[.15,1.9],c:[0,2],l:[.22,1.2],u:[.36,1.2],f:[0,1.2],p:[0,1.2],w:[.58,1.8]},  // sheep
  O:{o:[.46,2.2],c:[0,2],l:[.02,1],u:[.18,1],f:[.46,2],p:[.24,1.6],w:[0,1.4]},      // law, olive
  U:{o:[.13,1.9],c:[0,1.6],l:[.05,1],u:[.03,1],f:[.24,1.8],p:[.80,2.6],w:[0,1.6]},  // food
  u:{o:[.20,1.6],c:[0,1.8],l:[.12,1],u:[.06,1],f:[.24,1.5],p:[.40,1.6],w:[0,1.2]},  // good
  R:{o:[.25,1.7],c:[0,1.8],l:[.10,1],u:[.18,1],f:[.26,1.4],p:[.28,1.4],w:[0,1]},    // bird
  D:{o:[.23,.8],c:[0,1.6],l:[.08,.7],u:[.20,.7],f:[.02,.3],p:[0,.3],w:[.05,.3]},    // the weak vowel: a, the
};
const PARTS=['o','f','p','w','l','u','c','r','g'],VOWEL=new Set('AaVeiIOUuRD');
const PULL=Object.fromEntries(Object.entries(S).map(([k,s])=>[k,PARTS.flatMap(n=>{const v=s[n];return v===undefined?[0,.35]:typeof v==='number'?[v,1]:v})]));
// How long a sound lasts when nothing presses, seconds, and how far its pull reaches.
const LONG={_:.10,m:.080,f:.085,T:.075,t:.055,k:.065,s:.090,S:.100,r:.060,l:.060,w:.070,h:.050,A:.150,a:.145,V:.095,e:.110,i:.085,I:.125,O:.145,U:.125,u:.090,R:.130,D:.055};

// Words that are not said as they are written.
const WORDS=Object.fromEntries(`the TD a D an Dn of Vf to tD you jU your jOr yours jOrs i AI eye AI eyes AIs one wVn once wVns two tU who hU whose hUs whom hUm are Ar was wVs were wR been bin have hav has has had had he hI she SI we wI me mI be bI my mAI by bAI
 do dU does dVs done dVn don't dOunt won't wOunt said sed says ses come kVm some sVm none nVn there Ter their Ter they TeI them Tem this Tis that Tat then Ten than Tan what wVt where wer when wen why wAI here hIr know nOu knows nOus knew njU no nOu not nOt now nAu so sOu go gOu
 any eni many meni people pIpDl could kud would wud should Sud good gud wood wud stood stud foot fut put put full ful pull pul bull bul woman wumDn women wimin father fATR mother mVTR brother brVTR son sVn young jVng blood blVd nothing nVTing other VTR another DnVTR
 enough inVf love lVv money mVni month mVnT front frVnt water wOtR walk wOk talk tOk half haf old Ould cold kOuld gold gOuld told tOuld both bOuT only Ounli over OuvR open OupDn most mOust ghost gOust great greIt break breIk bread bred head hed dead ded ready redi heard hRd earth RT learn lRn early Rli
 heart hArt bear ber wear wer bury beri busy bisi work wRk word wRd world wRld worth wRT horse hOrs door dOr four fOr war wOr warm wOrm want wOnt wants wOnts wash wOS watch wOtS friend frend friends frends again Dgen hour AuR hours AuRs our AuR iron AIRn island AIlDnd
 athens aTDns athena DTInD athenian DTIniDn lykos lIkOs myrto mRtOu zeus sjUs agora agDrD piraeus pAIrIDs ship Sip ships Sips sea sI use jUs used jUsd sure Sur sugar SugR though TOu through TrU thought TOt bought bOt brought brOt caught kOt daughter dOtR night nAIt right rAIt light lAIt
 give giv live liv lived livd says ses goes gOus shoe SU move mUv prove prUv lose lUs if if is is it it in in and and at at from frVm for fOr with wiT us Vs yes jes well wel will wil just dSVst listen lisDn often OfDn answer ansR child tSAIld children tSildrDn mind mAInd find fAInd kind kAInd
 behind bihAInd wild wAIld sign sAIn high hAI laugh laf drachma drakmD drachmas drakmDs obol ObDl obols ObDls oar Or oars Ors oil OIl quiet kwAIDt being bIing city siti pretty priti very veri every evri always Olweis word wRd words wRds boat bOut boats bOuts stone stOun o Ou oh Ou ah A la lA lala lAlA`
  .split(/\s+/).filter(Boolean).reduce((l,w,i,a)=>(i%2||l.push([w.replace("'",''),a[i+1]]),l),[]));
// Letters to sounds, the longest first. $ is the end of the word, V any vowel letter, C any consonant.
const RULES=[['tion$','SDn'],['tions$','SDns'],['sion$','SDn'],['ture$','tSR'],['ious$','iDs'],['ous$','Ds'],['ough','Ou'],['augh','O'],['eigh','eI'],['igh','AI'],['tch','tS'],['sch','sk'],['dge','dS'],['ing$','ing'],['ings$','ings'],['ed$','d'],['es$','is'],['le$','Dl'],['ly$','li'],['ful$','fDl'],
  ['oor','Or'],['our','Or'],['ear','Ir'],['air','er'],['are$','er'],['ire$','AIR'],['ore','Or'],['ure','jur'],['oo','U'],['ee','I'],['ea','I'],['ie$','AI'],['ie','I'],['ei','eI'],['ey$','i'],['ey','eI'],['ai','eI'],['ay','eI'],['au','O'],['aw','O'],['ou','Au'],['ow$','Ou'],['ow','Au'],['oa','Ou'],['oe$','Ou'],['oi','OI'],['oy','OI'],['ew','jU'],['ue$','U'],['ui','U'],
  ['ar','Ar'],['er','R'],['ir','R'],['ur','R'],['or','Or'],['ch','tS'],['sh','S'],['th','T'],['ph','f'],['wh','w'],['ck','k'],['ng','ng'],['nk','ngk'],['gh',''],['kn','n'],['wr','r'],['mb$','m'],['qu','kw'],['x','ks'],['all','Ol'],['old','Ould'],['wa','wO'],
  ['ce','se'],['ci','si'],['cy','si'],['ge$','dS'],['gi','dSi'],['c','k'],['j','dS'],['y$','i'],['y','j']];
const LONGV={a:'eI',e:'I',i:'AI',o:'Ou',u:'jU',y:'AI'},SHORT={a:'a',e:'e',i:'i',o:'O',u:'V',y:'i'},CONS={b:'m',p:'m',m:'m',f:'f',v:'f',d:'t',n:'t',t:'t',l:'l',k:'k',g:'k',s:'s',z:'s',r:'r',w:'w',h:'h',j:'I',q:'k',T:'T',S:'S'};

/** The sounds of a word, as letters of WORDS: capitals are long vowels, T is th, S is sh. */
export function sounds(word){
  const w=word.toLowerCase().replace(/[^a-z]/g,'');if(!w)return '';if(WORDS[w])return WORDS[w];
  if(w.length>3&&w.endsWith('s')&&WORDS[w.slice(0,-1)])return WORDS[w.slice(0,-1)]+'s';
  let out='',i=0;const v=c=>'aeiouy'.includes(c);
  outer:while(i<w.length){
    const rest=w.slice(i);
    // A silent e makes the vowel before it long: made, line, stone.
    if(v(rest[0])&&/^[aeiouy][bcdfgklmnpstvz]es?$/.test(rest)){out+=LONGV[rest[0]]+(rest[1]==='c'?'s':rest[1]==='g'?'dS':rest[1])+(rest.endsWith('s')?'s':'');break}
    if(rest==='e'&&i>1&&/[aeiouy]/.test(w.slice(0,i)))break;
    for(const [k,to] of RULES){const end=k.endsWith('$'),q=end?k.slice(0,-1):k;if(end?rest===q&&i>0:rest.startsWith(q)){if((k==='ed$'||k==='es$'||k==='ing$')&&!/[aeiouy]/.test(w.slice(0,i)))continue;out+=to;i+=q.length;continue outer}}
    const c=rest[0];if(v(c)){out+=!rest[1]&&w.length<=3?LONGV[c]:SHORT[c];i++}else{out+=c;i+=rest[1]===c?2:1}
  }
  return out;
}
/** The same as the shapes of S, each a letter; two vowels in a row are one sound on its way from the first to the second. */
export function shapes(word){return [...sounds(word)].map(c=>S[c]&&VOWEL.has(c)?c:CONS[c]??'').join('')}

const WAYS=[['no',/^(no|not|never|nothing|nobody|none|neither|cannot|dont|didnt|wont|isnt|wasnt|cant)$/],['yes',/^(yes|yeah|aye|certainly|indeed|exactly|always)$/]];
const LITTLE=/^(the|an?|of|to|and|but|or|in|on|at|is|are|was|were|be|been|it|its|he|she|they|we|you|i|me|him|her|them|my|your|his|their|our|that|this|for|with|from|as|if|so|do|does|did|have|has|had|will|would|can|could|there|than|then|not)$/;
const MODES={speak:{pace:1,open:.88,lips:1,calm:0},mutter:{pace:1.12,open:.32,lips:.55,calm:.12},sing:{pace:2.05,open:1.20,lips:1.05,calm:0},call:{pace:1.45,open:1.75,lips:1.2,calm:0}};

export function lineOf(text,{seconds=null,how='speak'}={}){
  const mode=MODES[how]??MODES.speak,segs=[],beats=[],rests=[],signs=[];let t=.10; // the mouth opens before the first sound
  const words=String(text??'').replace(/[’‘]/g,"'").replace(/[“”"()]/g,' ').match(/[A-Za-z][A-Za-z']*|[0-9]+|[.,;:?!–—-]+/g)??[],said=words.filter(w=>/[a-z0-9]/i.test(w)).length;let spoken=0,since=0;
  const put=(k,long,w=1)=>{segs.push({k,t:t+long/2,long,w});t+=long};
  words.forEach((w,n)=>{
    if(!/[a-z0-9]/i.test(w)){
      const long=/[.?!]/.test(w)?.40:/[–—;:]/.test(w)?.28:w==='-'?0:.17;if(!long||n===words.length-1||!segs.length)return;
      rests.push({t,long,end:/[.?!]/.test(w)});put('_',long*mode.pace**.5,1);since=0;return;
    }
    spoken++;const list=/[0-9]/.test(w)?'eIt':shapes(w.replace(/'/g,'')),bare=w.toLowerCase().replace(/'/g,''),heavy=!LITTLE.test(bare)||since>4&&w.length>2,last=spoken===said||/^[.?!;]/.test(words[n+1]??'');let first=true;for(const [what,r] of WAYS)if(r.test(bare)&&!signs.some(g=>t-g.t<2.2))signs.push({t,what});since=heavy?0:since+1;
    for(let i=0;i<list.length;i++){
      const k=list[i],vowel=VOWEL.has(k);let long=LONG[k];const stress=vowel&&first&&k!=='D'&&heavy;
      if(vowel){if(stress){long*=1.32;beats.push({t:t+long*.35,w:last?1:.72,word:spoken-1});first=false}else if(!heavy)long*=.80;if(last&&!VOWEL.has(list[i+1]))long*=1.28;if(VOWEL.has(list[i-1]))long*=.72;if(how==='sing')long*=1.35}
      else if(list[i-1]===k)continue; // two alike are one
      put(k,long*(how==='sing'&&vowel?mode.pace:mode.pace>1.5?1.15:mode.pace),stress?1.15:heavy?1:.82);
    }
  });
  if(!segs.length)t=0;
  // Told how long, he takes that long; but nobody speaks at twice the pace, nor at a third of it.
  const natural=t+.12,k=seconds&&natural?Math.min(2.2,Math.max(.55,seconds/natural)):1;for(const l of [segs,beats,rests,signs])for(const s of l){s.t*=k;if(s.long)s.long*=k}
  const whole=natural*k,sum=new Float64Array(18);let from=0,asks=/\?\s*["”’]?\s*$/.test(String(text));
  return {text,how,seconds:segs.length?whole:0,beats,rests,signs,segs,asks,loud:/!/.test(String(text)),
    /** The shape of the mouth at the time t. out keeps what is not of the mouth. */
    at(t,out={}){
      sum.fill(0);if(t<from)from=0;while(from<segs.length&&segs[from].t<t-.42*k)from++;
      const add=(k,d,reach,w)=>{const p=PULL[k],e=Math.exp(-Math.abs(d)/reach);for(let c=0;c<9;c++){const a=p[2*c+1]*e*w;sum[2*c]+=a*p[2*c];sum[2*c+1]+=a}};
      for(let i=Math.max(0,from-1);i<segs.length;i++){const s=segs[i],d=s.t-t;if(d>.42*k)break;
        // It sets in a little sooner than it lets go, and holds on for as long as it sounds.
        const over=Math.max(0,Math.abs(d)-s.long*.30);add(s.k,over,d>0?.042+.10*s.long:.034+.10*s.long,s.w)}
      const end=Math.min(1,Math.max(0,(t-whole+.26)/.24));add('_',0,1,t<0?2.5:.02+2.5*end*end*(3-2*end));
      const v=c=>sum[2*c+1]?sum[2*c]/sum[2*c+1]:0,shut=v(6),{open,lips}=mode,free=1-shut,jaw=Math.min(1,v(0)*open);
      out.jawOpen=jaw;out.mouthClose=jaw*Math.max(shut,.85*Math.max(0,1-jaw/.34));out.mouthFunnel=v(1)*lips*free;out.mouthPucker=v(2)*lips*(1-.6*shut);out.mouthStretch=.54*v(3)*lips*free;out.mouthSmile=.10*v(3)*lips;
      // Who speaks quietly does not bare his teeth: with the jaw nearly shut the lips hardly part.
      const part=lips*free*(.36+.64*Math.min(1,jaw/.24));out.mouthLowerDown=v(4)*part*.75;out.mouthUpperUp=v(5)*part*.60;out.mouthPress=.34*Math.max(0,shut-.35)/.65;out.mouthRollLower=v(7);out.tongueOut=.55*v(8);return out;
    }};
}
/** What he says to himself on a long way, under his breath: accounts, mostly. Nobody hears it. */
export const MUTTERS=['Two obols for the flour. Two and a half.','Left at the fountain, then up.','And who is to pay for the rope?','Four loaves, and one for the boy.','I should have asked him his name.'];
/** Something for his lips when nobody has told what he says. */
export const BABBLE='Well, there is something in that, and I would not have said so this morning. But listen, that was before.';
