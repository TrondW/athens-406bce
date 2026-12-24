// Who a passer-by is: build, face, hair, cloth and what they carry. The same
// seed always gives the same person.
//
// Dyes are those of fifth-century wool and linen: undyed fleece, madder, weld, woad and what they give one
// over the other, kermes, saffron and, rarely, murex. The clothes women gave to Artemis at Brauron are
// listed as saffron, frog-green, sea-purple, purple in the middle or at the edge, speckled and towered
// (IG II2 1514-1531; Cleland, The Brauron Clothing Catalogues, 2005); mourners of both sexes on white-ground lekythoi
// wear red, yellow, blue, green and brown (Oakley, Picturing Death in Classical Athens, 2004). Slaves and poorer citizens dressed alike, as the Old Oligarch complains
// ([Xenophon], Ath. Pol. 1.10), so work and not rank
// decides the exomis. How often each appears is our guess.
import {Color} from 'three';
import {kinOf} from './kin.js';

export const random=seed=>k=>{const v=Math.sin(seed*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
// Cloth, border. White: good fleece washed with fuller's earth, bleached over sulphur and brushed, with an edge
// in full colour. Fulling is a trade of its own in Athens by now (Aristophanes, Wasps 1128, Ecclesiazusae 415).
const white=[[0xf6f1e4,0x9c2a2c],[0xf5efdf,0x2a5f8c],[0xf7f2e6,0x6b2458],[0xf4eddc,0x3f7a4c],[0xf6f0e2,0xb04a28],[0xf5efdf,0xd08f22],[0xf3ebd8,0x7c2436],[0xf6f0e0,0x27466e]];
// As the sheep wore it: cream, oat, honey, grey, two browns and a brown that is nearly black.
const natural=[[0xeadfc6,0x8a3426],[0xdac8a2,0x5e3a24],[0xcdb384,0x355f80],[0xb3a68f,0x4a3a30],[0x94714c,0xe2d2a8],[0x74553a,0xd8c294],[0x54402f,0xcdb98c],[0xe4d3ae,0x6d2a1c]];
// Once in the vat: weld, thin madder, woad, weld over woad, madder over woad, onion, rose, pale saffron.
const washed=[[0xe6c75c,0x7a2430],[0xcf6f4c,0xf6ead0],[0x5f9ac2,0xf6edd6],[0xe2a35f,0x6b2458],[0x8fb25a,0xf5ebcc],[0xb07aa6,0x54203f],[0xdc8674,0x7a2430],[0xefd38a,0x2a5f8c]];
// Full colour: saffron, sea blue, kermes, murex, green, madder.
const deep=[[0xe39c26,0x5b2050],[0x256a9c,0xf5e6bc],[0xac2c2c,0xf5e1b2],[0x642456,0xefdaa6],[0x3f8258,0xf6eac6],[0xbf4e2c,0xf5e4bc]];
// Dyed at home for work and worn until it fell apart.
const plain=[[0xc26a44,0xecdfbe],[0x5f8ba6,0xeadfc0],[0xd6a848,0x6d2a1c],[0xa8482e,0xecdcb4],[0x8f9f58,0xe8dcb8],[0xc99146,0x5b2333],[0x456f8c,0xe8dcb8],[0xb06a44,0xf0e2c0]];
// Linen takes dye badly (Barber, Prehistoric Textiles, 1991, 15), so a chiton is white or a clear tint, and
// its colour is in the woven edge. Saffron and a thin woad hold.
const linen=[[0xf8f4e8,0xac2c2c],[0xf7f2e4,0x256a9c],[0xf9f5ea,0x642456],[0xf6efdc,0xd08f22],[0xf8f3e6,0x3f8258],[0xf4d98c,0x7a2430],[0xc4dcea,0x27466e],[0xf2cfc0,0x7a2430]];
/** What hangs in the chest of such a person: [cloths, how worn from 0 to 1]. One in five is dressed for a feast; the rest go about their day. */
function chest(r,{woman,work,slave,linen:flax,rich,festive=r(50)<(rich?.45:.20)}){
  const k=r(21),w=r(51);
  if(slave&&!rich)return [natural,.5+.45*w]; // no dye spent on them; the cut is a poor citizen's ([Xenophon], Ath. Pol. 1.10)
  if(festive&&!work)return [flax?linen:k<.72?deep:white,.02+.12*w];
  if(flax)return [linen,.12+.55*w];
  if(work)return k<.55?[natural,.55+.45*w]:[plain,.55+.45*w];
  if(woman)return k<.24?[white,.10+.35*w]:k<.44?[natural,.25+.5*w]:k<.72?[washed,.20+.5*w]:[deep,.35+.45*w];
  return k<.50?[white,.06+.34*w]:k<.70?[natural,.25+.5*w]:k<.88?[washed,.25+.5*w]:[deep,.40+.4*w];
}
// From black-brown to chestnut, and now and then fair: Greeks called fair hair xanthos and noticed it. Shares are our guess.
const hairs=[0x33231a,0x3b2a1e,0x4a3220,0x3b2a1e,0x5c3d22,0x33231a,0x4a3220,0x6b4526,0x3b2a1e,0x8a6238];
const caps=[0xb5562f,0x4c6480,0xe8e0cc,0x7b3f52,0xc48a3c,0x5f7352];
// How much red, green and blue light a cheek gives back. Between the two skin patches of the ColorChecker chart
// (.171 .084 .058 and .539 .305 .223), as measured on Mediterranean people. Men live out of doors; women of the
// house are kept a little paler, on every vase and in Xenophon, Oec. 7 and 10; the third works in the street.
const men=[[.470,.258,.168],[.415,.220,.138],[.520,.298,.205],[.365,.188,.116],[.440,.236,.150]],
  dames=[[.590,.355,.250],[.548,.320,.220],[.485,.275,.182],[.625,.385,.282]],
  // People from beyond Egypt, whom the Greeks called Aithiopes.
  southern=[[.215,.120,.080],[.180,.096,.064],[.270,.153,.101]];
const c=new Color(),rgb=hex=>c.setHex(hex).toArray();

/** Ways to wear the hair, grown by pipeline/build_hair.py, which names the evidence for each. */
export const COMBED={crop:1,locks:2,bowl:3,curls:4,woolly:5,bald:6,receding:7,waves:8,knight:9,krobylos:10,shorn:11,under:12,rolled:13,
  knot:16,high:17,front:18,cropped:19,loose:20,tail:21,braids:22,sparse:23,ringlets:24,wreathed:25,plait:26,bound:27},
  BEARDS={full:1,short:2,long:3,pointed:4,laconian:5,tight:6,down:7};
const HATS=/^(strawHat|helmet|petasos|pilos|cap$|scythian|head-)/;
// How often each is seen is our guess. Citizens wore it short after the wars with Persia; long hair on a grown
// man was the mark of the cavalry and of friends of Sparta (Aristophanes, Knights 580, Birds 1281), the knot at
// the nape that of the oldest (Thucydides 1.6.3). Slaves were cropped (Birds 911).
// Free women let their hair grow and bound it up; it is cut only in mourning and on slaves (Euripides, Electra 107-108,
// 148; Alkestis 215-217). Knots, plaits, rolls, ribbons and the sakkos are those of Attic vases and stelai of 440-400.
// Maidens at a feast wear the long plait of the Erechtheion's korai or their hair down the back, as on the east frieze of the
// Parthenon; both are cut to lie on the peplos, the tail on the linen chiton. The tuft high on the head is later and rare.
// 'wreathed' waits: its temples are still bare.
function combing({sex,age,dark,capped,covered,bare,rich,east,slave,fine,festive,linen},r){
  const of=(...l)=>l[Math.floor(r(44)*l.length)];
  if(sex==='women'){
    if(capped)return'front';if(dark)return of('ringlets','ringlets','braids');
    if(slave&&r(49)<.45||bare&&!fine&&r(49)<.12)return'cropped';
    if(age==='elder')return of('knot','sparse','knot','sparse','bound');
    if(age!=='adult')return linen?of('tail','knot','tail','bound'):festive?of('plait','loose','plait','loose','plait'):of('loose','plait','knot','loose','bound');
    if(fine&&r(49)>.95)return'high';
    return slave||bare?of('knot','bound','knot','bound','braids'):rich||fine?of('bound','braids','knot','braids','bound','knot'):of('knot','bound','knot','braids','bound','knot');
  }
  if(covered)return'under';if(dark)return'woolly';
  if(age==='child')return of('bowl','crop','locks');
  if(age==='youth')return rich?of('knight','waves','locks'):of('locks','crop','locks','curls','bowl');
  // Old men of the rich had only lately given up the knot of long hair called krobylos (Thucydides 1.6.3).
  if(age==='elder')return rich||fine&&!bare&&r(48)<.3?of('krobylos','waves','krobylos','receding'):of('bald','waves','receding','bald','receding','waves');
  return east?of('curls','waves','curls'):bare?of('crop','shorn','curls','crop'):rich?of('waves','knight','curls','crop'):of('crop','waves','locks','crop','curls','receding');
}
function bearding({age,dark,east,hair},r){
  const of=(...l)=>l[Math.floor(r(45)*l.length)];
  if(age==='youth')return r(45)<.4?'down':null;
  if(dark)return of('tight','short');if(east)return of('pointed','full');if(hair==='curls')return of('tight','tight','short');
  return age==='elder'?of('long','full','long','laconian','full'):of('full','short','full','short','full','pointed','laconian');
}

// The garments that exist as cloth (GARMENTS in folk.js). Whoever is given another one wears the nearest of these.
const CUT={tunic:'men',exomis:'men',himation:'men',peplos:'women',chiton:'women'},missed=new Set();
/**
 * folk: the loaded people. who: {seed, sex, age, dress, bare, hat, tall, cloth, border, hair, skin, head, festive, worn, slave}
 * worn: 0 is new, 1 has been washed, patched and sat in for years.
 * age is child, youth, adult or elder.
 */
export function makeLook(folk,who){
  const r=random(who.seed),sex=who.sex??(r(1)<.36?'women':'men'),woman=sex==='women';
  const age=who.age??(woman?(r(2)<.16?'elder':'adult'):r(2)<.2?'elder':r(2)<.42?'youth':'adult');
  const child=age==='child',elder=age==='elder',beard=!woman&&(age==='adult'||elder);
  // A cloak is a himation. A garment nobody has cut would stop the drawing of everybody.
  const dress=woman?'peplos':who.dress==='cloak'?'himation':who.dress??(child||age==='youth'&&r(3)<.7||r(3)<.42?'tunic':'himation');
  // How it is worn. The exomis is a tunic pinned on one shoulder; the linen chiton came from Ionia
  // (Herodotos 5.87-88) and hung beside the woollen peplos in many chests.
  let garment=who.garment??(woman?(r(41)<.76?'peplos':'chiton'):dress==='tunic'&&who.bare?'exomis':dress);
  if(garment==='chiton'&&who.wears?.includes('veil'))garment='peplos';
  if(CUT[garment]!==(woman?'women':'men')){if(!missed.has(garment)){missed.add(garment);console.warn('nobody has cut a '+garment+' for '+sex)}garment=woman?'peplos':child||dress==='tunic'?'tunic':'himation'}
  const work=!who.rich&&!!(who.bare||who.slave||dress==='tunic'&&!child&&r(5)<.55),[set,worn]=chest(r,{woman,work,slave:who.slave,linen:garment==='chiton',rich:who.rich,festive:who.festive}),[a,b]=set[Math.floor(r(6)*set.length)];
  const shade=.86+.22*r(7),A=rgb(who.cloth??a).map(v=>v*shade),B=who.slave?A.map(v=>v*.94):rgb(who.border??b);
  const hair=rgb(who.hair??(elder?0x5d5650:hairs[Math.floor(r(8)*hairs.length)])),own=folk.report[woman?'woman_a':'man_a'].skin;
  let tan=who.skin??(woman?dames:men)[Math.floor(r(9)*(woman?dames:men).length)];
  const dark=!who.skin&&!!(who.dark||r(10)<.04);if(dark)tan=southern[Math.floor(r(9)*southern.length)];
  const skin=tan.map((v,k)=>v*(.94+.12*r(11))/own[k]);
  const f=k=>(r(k)+r(k+20)-1)*1.15;
  const face=child?[.9,-1.2,-1.1]:[f(12),f(13)+(woman?-.25:0),f(14)];
  const tall=who.tall??(child?.60+.12*r(15):(woman?.965:.975)+.075*(r(15)-.5)*2*.8-(elder?.02:0));
  const age_=who.worn??(who.cloth!==undefined?.12+.25*r(51):worn),simple=set===plain||set===natural,border=who.slave?(age_>.8?16:0):who.pattern??(work&&r(16)<(who.bare?.9:.45)?0:Math.floor(r(16)*(simple?5:7.999)))+(work&&age_>.88?16:0);
  // What goes over it. Out of doors a woman draws a shawl or the mantle itself over her head (Llewellyn-Jones,
  // Aphrodite's Tortoise, 2003); riders and men on the road pin a chlamys on the right shoulder.
  const wears=[...who.wears??[]];
  if(!woman&&garment==='tunic'&&!/chlamys|wallet/.test(wears)&&(wears.includes('petasos')&&r(61)<.75||who.rich&&age==='youth'&&r(61)<.4))wears.push('chlamys');
  // Gold and beads at a feast or in a good house, a string of glass or nothing on other days.
  if(woman&&!work&&!child){
    const fine=who.rich||worn<.15,g=k=>r(k)<(fine?.85:.30);
    if(g(64))wears.push(r(65)<.5?'earrings':'drops');if(g(66))wears.push(fine&&r(67)<.6?'necklace':'beads');
    if(g(68))wears.push('bracelets');if(fine&&garment!=='chiton'&&r(69)<.5)wears.push('armlets');
  }
  // Men on the road have a wallet on a strap; one pilos in three is the bench worker's close cap.
  if(!woman&&garment==='tunic'&&!wears.includes('chlamys')&&/petasos|pilos/.test(wears)&&r(65)<.4)wears.push('wallet');
  const hatted=wears.indexOf('pilos');if(hatted>=0&&!who.wears.includes('wallet')&&work&&r(66)<.4)wears[hatted]='cap';
  const veil=wears.includes('veil'),above=wears.includes('chlamys');
  const cap=woman&&!veil&&(who.cap??r(17)<.55),grey=elder?.45+.4*r(18):age==='adult'&&r(18)>.8?.12:0;
  const [others,used]=chest(k=>r(k+70),{woman,rich:who.rich,linen:false}),pick=others[Math.floor(r(62)*others.length)][0];
  const over=above?[...rgb(who.mantle??pick).map(v=>v*(.86+.22*r(63))),used]:null;
  const back=veil?/* never a tint that could pass for hair */rgb([0x9a5546,0xd8cbae,0xb98d4e,0x7a4452,0xe4dcc8][Math.floor(r(19)*5)]):woman?rgb(cap?caps[Math.floor(r(19)*caps.length)]:who.border??b):B;
  const shod=woman?r(31)<.8:who.shod??!(child||who.bare&&r(31)<.6||r(31)<.18);
  const row=[...A,0,...(cap||veil?back:B),age_,...hair,grey,...skin,r(30),...face,woman?+cap:+beard,
    border+(woman&&r(32)<(worn<.15?.5:.12)&&!cap?8:0)+(woman&&border<8&&r(36)<(worn<.15||who.rich?.6:.10)?32:0)+(who.wears?.includes('helmet')?64:0),who.wears?.includes('corslet')?2:who.trousers?4:who.bare&&dress==='tunic'?1:dress==='tunic'?0:3,elder?2:0,0];
  const own_=who.kin??kinOf(folk.kin,{sex,age,dark,north:!!who.trousers},r),east=own_[0]===folk.kin.index.levantine||own_[0]===folk.kin.index.syra,
    style=who.comb??combing({sex,age,dark,capped:cap||veil,covered:wears.some(n=>HATS.test(n)),bare:who.bare,rich:who.rich,east,slave:who.slave,fine:who.festive||worn<.15,festive:who.festive,linen:garment==='chiton'},r),
    // On some who are well-to-do the gilt stephane; a ribbon round the hair is part of the hair itself (bound, tail).
    tied=who.tied!==undefined?who.tied:woman&&!cap&&!veil&&style==='knot'&&who.comb===undefined&&(who.rich||who.festive||worn<.15)&&r(47)<.42?'stephane':null,
    chin=who.chin!==undefined?who.chin:woman||child?null:bearding({age,dark,east,hair:style},r),kin=[...own_,COMBED[style]+64*(BEARDS[chin]??0)];
  const names=['body-'+sex,'bust-'+sex,'kin-'+sex,garment,who.trousers&&'scythian',cap&&'cloth-'+(who.veiled??(age==='elder'&&r(37)<.4||r(37)<.10?'mantle':r(38)<.52?'bag':'kerchief')),tied&&'cloth-'+tied,'hair-'+sex,chin&&'beard-men',shod&&'sandals-'+sex];
  return {sex,age,dress,garment,tall,shod,row,kin,over,broad:who.broad??(child?.98:.95+.12*r(33)),skull:child?1.30-.15*(tall-.6)/.12:.985+.03*r(34),
    stoop:elder?.10+.12*r(35):child?0:.02*r(35),
    parts:names.map(n=>n&&folk.part(n)).filter(Boolean),whole:folk.part('whole-'+garment),
    things:wears.map(n=>folk.thing(n,sex)).filter(Boolean)};
}

export {dames,men as gents};
