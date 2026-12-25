// Whom tools/hands-study.mjs photographs, and how.
const man={sex:'men',age:'adult'},woman={sex:'women',age:'adult'},old={sex:'men',age:'elder',dress:'himation'},child={sex:'men',age:'child',dress:'tunic'},youth={sex:'men',age:'youth',dress:'tunic'};
const man_={...man,dress:'tunic',bare:true};
export const people={
  'Lykos stands':{hero:{}},'Lykos walks':{hero:{speed:1.4,phase:.2}},'Lykos walks 2':{hero:{speed:1.4,phase:.7}},'Lykos runs':{hero:{speed:4.2,phase:.2}},
  'Lykos waves':{hero:{gesture:'wave'}},'Lykos points':{hero:{gesture:'point'}},'Lykos reaches':{hero:{gesture:'reach'}},'Lykos thanks':{hero:{gesture:'thanks'}},'Lykos picks up':{hero:{gesture:'pickup',u:.6}},'Lykos bag':{hero:{gesture:'bag'}},
  'man stands':{who:{...man,dress:'tunic'},act:'stand',seed:11},'man walks':{who:{...man,dress:'tunic'},act:'walk',seed:11,o:{speed:1.1,time:.25}},'man runs':{who:youth,act:'run',seed:21,o:{time:.3}},
  'citizen talks':{who:{...man,dress:'himation'},act:'talk',seed:31,o:{time:.35}},'citizen says':{who:{...man,dress:'himation'},act:'idle',seed:31,o:{say:1}},'woman stands':{who:woman,act:'standR',seed:41},'woman folded':{who:woman,act:'folded',seed:42},'woman walks':{who:woman,act:'walk',seed:41,o:{speed:1,time:.7}},'woman talks':{who:woman,act:'talk',seed:43,o:{time:.4}},
  'child walks':{who:child,act:'walk',seed:51,o:{speed:.9,time:.3}},'child stands':{who:child,act:'idle',seed:52},'old man, staff':{who:old,act:'walkStaff',seed:61,o:{speed:.8,time:.3,things:['staff']}},'old man sits':{who:old,act:'sit',seed:62},'man sits':{who:{...man,dress:'tunic'},act:'sit',seed:63},'shoulder jar':{who:{...man,dress:'tunic',bare:true},act:'shoulder',seed:102,o:{speed:1,time:.4,things:['amphora']}},
  'porter, basket':{who:{...man,dress:'tunic',bare:true},act:'carry',seed:71,o:{speed:1,time:.4,things:['head-figs']}},'woman, jar':{who:woman,act:'carry',seed:72,o:{speed:.95,time:.4,things:['head-hydria']}},
  'mason':{who:{...man,dress:'tunic',bare:true},act:'chisel',seed:81,o:{things:['mallet','chisel']}},'kneading':{who:woman,act:'knead',seed:82},'bucket':{who:{...man,dress:'tunic'},act:'walk',seed:84,o:{speed:1,time:.4,things:['hand-bucket']}},'sweeper':{who:man_,act:'sweep',seed:85,o:{things:['broom']}},'hoeing':{who:man_,act:'hoe',seed:86,o:{things:['mattock']}},'carter, reins':{who:man_,act:'draw',seed:87,o:{things:['wellRope']}},'spinner':{who:woman,act:'spin',seed:83,o:{things:['spindle','distaff']}},
  'guard':{who:{...man,dress:'tunic'},act:'guard',seed:91,o:{things:['spear','shieldA']}},'rider':{who:youth,act:'ride',seed:92},'sits and talks':{who:{...man,dress:'himation'},act:'sitTalk',seed:93},'claps':{who:{...man,dress:'himation'},act:'sitCheer',seed:94,o:{time:.1}},
  'hands clasped':{who:{...man,dress:'himation'},act:'clasp',seed:95},'chin in hand':{who:{...man,dress:'himation'},act:'chin',seed:96},'fist on hip':{who:woman,act:'hip',seed:97},'points':{who:{...man,dress:'himation'},act:'point',seed:98},'prays':{who:old,act:'pray',seed:99},'drinks':{who:{...man,dress:'tunic'},act:'drink',seed:100,o:{time:.45,things:['cup']}},'sack':{who:{...man,dress:'tunic',bare:true},act:'shoulder',seed:101,o:{speed:1,time:.4,things:['sack']}},
};
const V=(who,side,...views)=>views.map(v=>[who,v,side]);
export const sheets={
  hero:{columns:5,cells:[...['Lykos stands','Lykos walks','Lykos walks 2','Lykos runs'].flatMap(n=>V(n,'R','palm','back','thumb','front','behind'))]},
  'hero-acts':{columns:4,cells:['Lykos waves','Lykos points','Lykos reaches','Lykos thanks','Lykos picks up','Lykos bag'].flatMap(n=>V(n,'R','palm','back','thumb','talk'))},
  rest:{columns:5,cells:['man stands','man walks','man runs','woman stands','woman walks','child walks','child stands'].flatMap(n=>V(n,n==='woman walks'?'L':'R','palm','back','thumb','front','body'))},
  talk:{columns:5,cells:['citizen talks','citizen says','woman talks','sits and talks','claps','points','prays'].flatMap(n=>V(n,'R','palm','back','thumb','front','talk'))},
  hold:{columns:5,cells:['old man, staff','porter, basket','woman, jar','mason','spinner','guard','drinks','sack'].flatMap(n=>V(n,'R','palm','back','thumb','front','body'))},
  work:{columns:5,cells:['bucket','sweeper','hoeing','carter, reins','mason'].flatMap(n=>V(n,'L','palm','back','thumb','front','body')).concat(V('bucket','R','palm','back','thumb','front','body'))},
  sit:{columns:5,cells:['old man sits','rider','hands clasped','chin in hand','fist on hip','woman folded','kneading','man sits','shoulder jar'].flatMap(n=>V(n,n==='fist on hip'?'L':'R','palm','back','thumb','front','body'))},
};
