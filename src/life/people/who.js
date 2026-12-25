// Who somebody in the crowd is. Their body, dress, tools and place say what
// they are; a seed that stays the same says what they are called and which
// three things they tell about themselves. Pure.
//
// Names are common Attic ones; those of slaves follow the lists of 414 BCE (IG
// I3 421-430), where people are entered by origin: Thracians, Karians,
// Syrians, Skythians. Nobody here is anybody known.
import {dice} from './gossip.js';
import {of} from './rules.js';
const men='Aischron Antidoros Archippos Aristion Chairias Charinos Deinias Diodoros Dorotheos Epikrates Euboulos Eudikos Euphiletos Eurymachos Hagnias Hieron Kratinos Ktesias Leon Lysis Menippos Mnason Nikon Onesimos Pheidon Philistos Polydoros Pythion Smikythos Stephanos Telesias Theodotos Theophilos Timon Xenon Zoilos'.split(' ');
const ladies='Archestrate Aristylla Chairestrate Choirine Demo Eirene Erato Euphrosyne Hedyle Hipparete Kleo Kleobule Lysilla Mika Mnesarete Myrtis Nikobule Nikostrate Phile Philtera Plangon Pythias Sostratis Theophile Timarete Xenokrateia'.split(' ');
const slaves=[['Tibeios','from Paphlagonia'],['Karion','from Karia'],['Daos','from Phrygia'],['Sitalkes','from Thrace'],['Kolchos','from Kolchis'],['Midas','from Phrygia'],['Lydos','from Lydia'],['Illyrios','from Illyria'],['Kotys','from Thrace'],['Paphlagon','from the Black Sea'],['Sadokos','from Thrace']];
const maids=[['Syra','from Syria'],['Lyde','from Lydia'],['Kardamis','from Thrace'],['Phryge','from Phrygia'],['Mysis','from Mysia'],['Ionis','from Ionia'],['Doris','from nobody knows where'],['Bithynis','from Bithynia']];
const demes='Acharnai Aixone Alopeke Anagyrous Athmonon Eleusis Euonymon Halai Ikarion Kephisia Kollytos Kydathenaion Lamptrai Marathon Myrrhinous Paiania Phaleron Phlya Phrearrhioi Prasiai Rhamnous Skambonidai Sounion Sphettos Thorikos Xypete'.split(' ');
const abroad=['Samos','Chios','Miletos','Aigina','Kos','Byzantion','Syracuse','Kythera','Lesbos','Naxos','Rhodes','Megara'],outside=new Set(['Acharnai','Ikarion','Eleusis','Marathon','Kephisia','Sphettos','Paiania','Thorikos','Rhamnous']);
export const calls={potter:'a potter',mason:'a stone-worker',porter:'a man with a load',water:'a woman with a water jar',maid:'a maid',servant:'a servant',wife:'a woman in a mantle',widow:'an old woman',spinner:'a woman spinning',baker:'a woman at the dough',
  elder:'an old man',juror:'an old man with a stick',gentleman:'a man in a good cloak',youth:'a young man',child:'a child',tutor:'a boy’s minder',archer:'an archer',guard:'a man with a spear',farmer:'a man from the country',drover:'a man with animals',
  rower:'a rower',metic:'a man at his work',foreigner:'a foreigner',priestess:'a woman of the shrine',seller:'a seller'};
const work={wheel:'potter',chisel:'mason',setStone:'mason',pound:'mason',spin:'spinner',knead:'baker',guard:'guard',hoe:'farmer',pick:'farmer',tread:'potter',sweep:'servant',rope:'rower',lyre:'youth',libate:'priestess'};
/** The seed that makes somebody the same person tomorrow. */
export const seedOf=p=>p.post&&p.post.i!=null?p.post.i*31.7+(p.member??0)*7.9+3:p.n??(typeof p.id==='number'?p.id*7.13+1:1);
export const keyOf=p=>p.post&&p.post.i!=null?'a'+p.post.i+'.'+(p.member??0):'w'+Math.round(seedOf(p)*100);
/** What somebody holds, by name: the drawn parts are called prop:hand-jug|women. */
const named=t=>t?.name??t?.key?.replace(/^prop:|\|.*$/g,'')??'';
/** What are they? place {port, agora, gate, hill, shrine}. */
export function kindOf(p,place={}){
  const L=p.look??{},u=dice(Math.round(seedOf(p)*131)+7)(),act=p.base??p.act;
  if(L.age==='child')return 'child';
  if(p.kind==='archer'||p.role==='archer'||L.wears?.includes?.('scythian'))return 'archer';
  if(p.role==='tutor')return 'tutor';if(p.role==='maid')return 'maid';if(p.role==='slave')return 'servant';
  if(p.herd||p.mount&&L.dress!=='himation'&&!L.rich)return 'drover';if(p.mount)return 'gentleman';
  let w=work[act];const women=L.sex==='women',load=p.bears??named(p.things?.find?.(t=>/^(head|hand)-/.test(named(t))));
  // The same hands knead dough, clay and washing, and wrestlers' shoulders. What lies before somebody tells which.
  if(w==='baker'&&!p.things?.some?.(t=>/dough|trough/.test(named(t))))w=women?'maid':L.age==='youth'?'youth':'potter';
  else if(w==='baker'&&!women)w='metic';
  if(women){
    if(w==='maid')return w;if(w==='spinner'||w==='baker')return w;if(w==='priestess'||place.shrine&&u<.35)return 'priestess';
    if(/hydria|jar/.test(load)||p.gait==='carry'&&/head/.test(load))return 'water';
    if(p.post?.when==='work'&&place.agora)return 'seller';if(L.age==='elder')return 'widow';
    return /basket|linen|loaves/.test(load)&&u<.5?'maid':u<.8?'wife':'widow';
  }
  if(w&&w!=='priestess')return w;if(L.age==='elder')return u<.55?'juror':'elder';
  if(p.gait==='shoulder'||/sack|amphora/.test(load))return 'porter';
  if(p.post?.when==='work')return place.port?u<.5?'rower':'porter':place.agora?u<.6?'seller':'metic':u<.4?'metic':'servant';
  if(place.port)return u<.55?'rower':u<.75?'foreigner':u<.9?'metic':'porter';
  if(L.dress==='himation')return L.age==='youth'?'youth':u<.45?'gentleman':u<.65?'juror':u<.82?'foreigner':'metic';
  if(L.age==='youth')return u<.6?'youth':'servant';
  return place.gate&&u<.6?'farmer':u<.25?'farmer':u<.45?'rower':u<.65?'metic':u<.85?'servant':'porter';
}
/** {key,kind,name,from,call,facts:[line…]}: the same for the same seed. */
export function identity(p,place={},as=null){
  const seed=seedOf(p),kind=as??kindOf(p,place),roll=dice(Math.round(seed*977)+31),one=l=>l[Math.floor(roll()*l.length)],women=p.look?.sex==='women';
  let name,from;
  if(['servant','maid','tutor'].includes(kind)||kind==='water'&&roll()<.5||kind==='porter'&&roll()<.5)[name,from]=one(women?maids:slaves);
  else if(kind==='archer'){name=one(['Skythas','Ariapeithes','Oktamas','Tanaïs']);from='from Skythia'}
  else{
    name=one(women?ladies:men);
    // One heard a wife's husband's name long before one heard her own.
    from=kind==='metic'||kind==='foreigner'?'from '+one(abroad):kind==='wife'?'wife of '+one(men):kind==='farmer'?'of '+one([...outside]):'of '+one(demes);
  }
  const pool=of('self',kind),facts=[];while(facts.length<3&&facts.length<pool.length){const l=one(pool);if(!facts.includes(l))facts.push(l)}
  return {key:keyOf(p),kind,name,from,call:calls[kind]??'somebody',facts,him:roll()<.34};
}
/** What stands over his words: what he looks like, until one has asked. */
export const plate=(who,known)=>known?who.kind==='wife'?who.from:who.name+', '+who.from:who.call;
