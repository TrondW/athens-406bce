// What Lykos can wear. Plain data: a new garment is a new line here, no new code.
// Read by game/hero-wear.js, which hands the numbers to the cloth and the gear, and by
// whoever sells, keeps or describes clothes. This file imports nothing.
//
//   id      never changed once a save may hold it
//   place   tunic · belt · mantle · feet · head · hand; one thing at each place, or nothing
//   price   obols in a quiet month; 0: he has it from the start, or nobody sells it (docs/life/PRICES.md, HISTORY.md: tunic
//           42 to 60 and cloak 96 to 120 attested, shoes 24 to 48 later; second hand and the rest are ours). Played through
//           against what he earns in test/wear-pace.test.mjs
//   from    ids of the sellers (life/market/sellers.js and wear/sellers.js; thing: a piece of life/home/things.js that is the same garment)
//   when    {book} the book of the story from which it lies on a stall; day: not before that day ashore (until then it is promised
//           to somebody, or not ready); months: only then
//   words   what the page says. known: what is behind it, and how sure: 'attested' in a text or on a vase, 'inferred', 'ours'
//   gift    who gives it, if it cannot be bought: there is one of it, and he does not sell it · lent: it is not his
//   good    the thing of the market that it is, as long as nobody wears it (life/goods.js, wear/state.js)
//   faults  what he finds when he turns it over: an argument about the price, true of the thing itself
//   make    the thing itself, for the parts. Lengths in metres, on the body of 1.0 (he is .955)
//     cloth: cut     how it is put together, a name the cloth part knows:
//                    'sack' and 'chiton' two widths sewn at shoulder and side ·
//                    'rectangle' one piece off the loom, draped · 'chlamys' pinned on the right shoulder
//            size    [width, height] of the piece as woven · hem height over the ground where he stands, girt
//            gsm     weight in grams a square metre: how heavy it hangs · stiff 0 flowing … 1 felt
//            weave   'coarse' 6 threads/cm · 'plain' 12 · 'fine' 22 · 'twill' · thread threads a centimetre
//            colour  hex, sunlit middle of the cloth · border null or {colour, second, width, from the edge, pattern}
//            wear    0 new … 1 threadbare · mends patches · salt, dust 0..1 at the hem
//     belt:  kind 'cord' | 'strap' | 'woven' · width · colour · second · pattern
//     feet:  kind 'bare' | 'sandal' | 'laced' | 'boot' · sole thickness · up how far the lacing climbs · colour
//     head:  kind 'pilos' | 'petasos' | 'wreath' · colour · on 'belt' or 'head': where it is when nobody asks for it
//     hand:  kind 'staff' · length · thick · colour
export const places=['tunic','belt','mantle','feet','head','hand'];

export const wear=[
  // ---- tunics ----
  {id:'t-sack',name:'Brown sack',greek:'χιτὼν φαυλότατος',place:'tunic',price:0,from:[],when:{book:1},
    words:'Undyed wool from a brown sheep, and wide enough for two of him. It’s been mended twice, once by somebody who could sew.',
    known:['ours','His own is ours. That poor men and slaves went in one coarse tunic, and that nobody in Athens could tell the two apart by it, is written by a man who minded (the Old Oligarch, 1.10).'],
    make:{cut:'sack',size:[1.70,1.12],hem:.62,gsm:420,stiff:.45,weave:'coarse',thread:6,colour:0x86684a,border:null,wear:.75,mends:2,salt:.8,dust:.4}},
  {id:'t-plain',name:'Plain tunic',greek:'χιτών',place:'tunic',price:48,good:'tunic',from:[],when:{book:1},
    words:'Plain wool, and new. Nobody else has ever worn it.',
    known:['attested','Ten drachmas for a tunic are named by Plutarch, who tells it of Sokrates, five centuries on (Moralia 470F). Eight is ours.'],
    make:{cut:'chiton',size:[1.60,1.08],hem:.58,gsm:280,stiff:.25,weave:'plain',thread:12,colour:0xb09a78,border:null,wear:.05,mends:0,salt:0,dust:.05}},
  {id:'t-work',name:'Working tunic',greek:'χιτὼν ἐργατικός',place:'tunic',price:21,from:['theano'],when:{book:1},
    words:'The right shoulder is only held by two stitches. When there’s work to do, he undoes them and has his arm free.',faults:['There’s a burn at the hem. Somebody’s been standing too near a kiln.'],
    known:['attested','Men who worked had the right shoulder free, and vases show them so, at the forge and the wheel. The two stitches are a guess. A new one cost seven drachmas or more. This one has had an owner, and costs half.'],
    make:{cut:'chiton',size:[1.45,1.02],hem:.66,gsm:340,stiff:.35,weave:'plain',thread:10,colour:0x9a7b56,border:null,wear:.25,mends:0,salt:0,dust:.2}},
  {id:'t-brother',name:'Myrto’s brother’s tunic',greek:'χιτὼν ἀδελφοῦ',place:'tunic',price:0,gift:'Myrto',from:[],when:{book:2},
    words:'Undyed, and taken in at both sides. He did the sewing himself, and it shows.',
    known:['ours','Myrto and her brother are ours, and so is this. It’s plain wool, the colour that it had on the sheep.'],
    make:{cut:'chiton',size:[1.60,1.08],hem:.58,gsm:280,stiff:.25,weave:'plain',thread:12,colour:0xb09a78,border:null,wear:.30,mends:0,salt:0,dust:.10}},
  {id:'t-cream',name:'Cream tunic',greek:'χιτὼν λευκός',place:'tunic',price:96,from:['melitta'],when:{book:1},
    words:'Undyed wool, washed twice, with a narrow band above the hem. It’s so wide that it falls over his arms like sleeves.',faults:['The band stops a finger short of the seam.','It hangs a bit longer on the one side.'],
    known:['attested','Short belted tunics with a patterned hem are on Attic vases of the time. The lozenges in the band are ours, and so is the price. A plain one is said to have cost ten drachmas.'],
    make:{cut:'chiton',size:[1.80,1.16],hem:.52,gsm:230,stiff:.18,weave:'plain',thread:14,colour:0xe3d8bf,border:{colour:0xb8935a,second:0xe9dfc8,width:.030,from:.050,pattern:'lozenge'},wear:.05,mends:0,salt:0,dust:.05}},
  {id:'t-sea',name:'Sea-green tunic',greek:'χιτὼν θαλάσσιος',place:'tunic',price:102,from:['hagne'],when:{book:1,day:15},
    words:'Dyed blue, and then yellow on top, and washed until it came out like the sea in the shallows.',faults:['It’s greener on the left. That side must have dried in the sun.'],
    known:['inferred','Dyers used woad for blue and weld for yellow, and the one over the other gives green. This shade is ours.'],
    make:{cut:'chiton',size:[1.76,1.14],hem:.54,gsm:240,stiff:.18,weave:'plain',thread:14,colour:0x7f9c93,border:{colour:0xd9cfae,second:0x4f6f6b,width:.022,from:.030,pattern:'line'},wear:.15,mends:0,salt:0,dust:.05}},
  {id:'t-fine',name:'Fine tunic',greek:'χιτὼν λεπτός',place:'tunic',price:132,from:['battos'],when:{book:3},
    words:'Linen, thin as anything, and pressed into tiny folds. You couldn’t carry a sack in it.',faults:['There’s salt in the folds, from the crossing.'],
    known:['attested','Fine linen tunics had been the dress of rich old men. By this time, says Thucydides, rich and poor dressed much alike, and plainly (1.6).'],
    make:{cut:'chiton',size:[2.60,1.30],hem:.44,gsm:120,stiff:.05,weave:'fine',thread:24,colour:0xf0e8d6,border:{colour:0x7a3b52,second:0xf0e8d6,width:.026,from:.012,pattern:'wave'},wear:0,mends:0,salt:0,dust:0}},
  // ---- belts ----
  {id:'b-cord',name:'Cord',greek:'σχοῖνος',place:'belt',price:0,from:[],when:{book:1},words:'A piece of cord off the ship. It does the job.',known:['ours','Any cord would do, and on the vases one mostly sees only the cloth that hangs over it.'],
    make:{kind:'cord',width:.012,colour:0x4a2a18}},
  {id:'b-leather',name:'Leather belt',greek:'ζώνη σκυτίνη',place:'belt',price:8,from:['dexias'],when:{book:1},words:'Ox hide, tied in front, with a good long end hanging down.',faults:['It’s got wet at some point, and been dried too near a fire.'],known:['inferred','Leather belts are known from arms and from travellers. For a town tunic it is a guess.'],
    make:{kind:'strap',width:.030,colour:0x5b3219}},
  {id:'b-woven',name:'Woven belt',greek:'ζώνη ὑφαντή',place:'belt',price:12,from:['kleiso'],when:{book:1},words:'Ochre and cream, in a pattern that comes round again every four fingers.',faults:['She’s gone wrong here. The pattern’s come round again after three fingers.'],known:['ours','Bands woven on tablets are old in Greece. A patterned belt on a man, with a tongue as wide as this, is ours.'],
    make:{kind:'woven',width:.034,colour:0xb88a45,second:0xe9dcc0,pattern:'lozenge'}},
  {id:'b-blue',name:'Blue belt',greek:'ζώνη κυανῆ',place:'belt',price:14,from:['hagne'],when:{book:1,day:9},words:'The wool was dyed before she wove it, so the blue goes right through, and the cream has stayed clean.',faults:['There’s one place where the blue’s got into the cream.'],known:['ours','Bands woven on tablets are old in Greece, and woad was the blue of the poor man’s dyer. That the two met on a man’s belt is ours.'],
    make:{kind:'woven',width:.032,colour:0x45607c,second:0xe3d8bf,pattern:'lozenge'}},
  {id:'b-myrto',name:'Myrto’s belt',greek:'ζώνη Μυρτοῦς',place:'belt',price:0,gift:'Myrto',from:[],when:{book:1},words:'Cream and dark red, with the same lozenges that she paints under every cup. One of them’s got a tail.',known:['ours','The belt and the lozenges are hers, and she is ours. Bands woven on tablets are old in Greece.'],
    make:{kind:'woven',width:.030,colour:0x74301f,second:0xe6d6b4,pattern:'lozenge'}},
  // ---- mantles ----
  {id:'m-old',name:'Second-hand cloak',greek:'τρίβων',place:'mantle',price:48,from:['sostratos','theano'],thing:'cloak',when:{book:1},
    words:'Another man wore this for years. It’s thin in places, but it’s warm.',faults:['You can see daylight through the left shoulder.','It’s been darned here, and then somebody’s darned the darn.'],
    known:['attested','The tribon, a worn, thin cloak, was the coat of poor men, of Spartans and of philosophers. Who owned one cloak stayed at home while it was at the fuller’s (Theophrastos, Characters).'],
    make:{cut:'rectangle',size:[2.40,1.60],gsm:380,stiff:.35,weave:'twill',thread:10,colour:0x7b6a55,border:null,wear:.7,mends:1,salt:0,dust:.3}},
  {id:'m-plain',name:'Plain cloak',greek:'ἱμάτιον',place:'mantle',price:120,good:'cloak',from:[],when:{book:1},
    words:'Good thick wool, grey-brown, the colour the sheep was. Half of Athens has one like it.',
    known:['attested','Most cloaks were the colour of the sheep. Twenty drachmas is the price in Aristophanes (Wealth 982).'],
    make:{cut:'rectangle',size:[2.60,1.70],gsm:350,stiff:.28,weave:'twill',thread:12,colour:0x8d7d67,border:null,wear:.05,mends:0,salt:0,dust:.05}},
  {id:'m-madder',name:'Madder mantle',greek:'ἱμάτιον ἐρυθρόν',place:'mantle',price:150,from:['melitta'],when:{book:1,day:12},
    words:'Brick red, with a light border all the way round. People notice it.',faults:['The red isn’t quite the same at both ends. It’s been dyed in two goes.'],
    known:['attested','Twenty drachmas for a cloak are named in Aristophanes (Wealth 982). What the dye puts on top is ours. Madder root gives this red. A light border on a red ground has not been found in Attica: that is ours.'],
    make:{cut:'rectangle',size:[2.70,1.75],gsm:330,stiff:.25,weave:'twill',thread:14,colour:0x8f3a2c,border:{colour:0xc9a68a,second:0xb58a70,width:.052,from:.014,pattern:'plain'},wear:.05,mends:0,salt:0,dust:.05}},
  {id:'m-white',name:'White mantle',greek:'ἱμάτιον λευκόν',place:'mantle',price:144,from:['melitta'],when:{book:3},
    words:'White, for feast days. Every mark shows.',faults:['There’s a mark on it already, at the elbow.'],
    known:['attested','White was worn at feasts, and it had to go to the fuller often. A stingy man in Theophrastos asks him for plenty of earth, so that it stays clean for longer (Characters 10).'],
    make:{cut:'rectangle',size:[2.70,1.75],gsm:280,stiff:.20,weave:'plain',thread:18,colour:0xeae2d0,border:{colour:0x7d2f3a,second:0xeae2d0,width:.030,from:.020,pattern:'wave'},wear:0,mends:0,salt:0,dust:0}},
  {id:'m-winter',name:'Winter cloak',greek:'χλαῖνα',place:'mantle',price:108,from:['sostratos'],when:{book:2,months:[4,5,6,7,8]},
    words:'Thick, and still a bit greasy from the sheep. The rain runs off it.',faults:['It smells of sheep. It smells a great deal of sheep.'],
    known:['attested','A poor man in Aristophanes wants the fullers to hand out thick cloaks to everybody who needs one, at the turn of winter (Assemblywomen 415).'],
    make:{cut:'rectangle',size:[2.50,1.60],gsm:620,stiff:.60,weave:'twill',thread:8,colour:0x4e4438,border:null,wear:.2,mends:0,salt:0,dust:.1}},
  {id:'m-hagne',name:'Hagne’s blue',greek:'ἱμάτιον κυανοῦν',place:'mantle',price:0,gift:'Hagne',from:[],when:{book:1},
    words:'A deep blue, inside and out. She says it’s the first cloak she’s ever dyed in clean water.',
    known:['ours','The cloak is a thank-you, and ours. Woad gave the blue. Dyers worked low down by running water, where the smell had somewhere to go.'],
    make:{cut:'rectangle',size:[2.60,1.70],gsm:340,stiff:.28,weave:'twill',thread:12,colour:0x3f5a78,border:null,wear:.1,mends:0,salt:0,dust:.05}},
  {id:'m-lent',name:'Theodoros’s cloak',greek:'ἱμάτιον ἀλλότριον',place:'mantle',price:0,gift:'Pamphilos',lent:true,from:[],when:{book:2},
    words:'White wool with a border, very fine. It smells of somebody else’s house. He’ll have to give it back.',
    known:['attested','To go to court or to a feast in a borrowed cloak was common. Not to give it back was, too (Theophrastos, Characters).'],
    make:{cut:'rectangle',size:[2.65,1.72],gsm:290,stiff:.20,weave:'plain',thread:18,colour:0xe6dfcf,border:{colour:0x3f5a78,second:0xe6dfcf,width:.030,from:.020,pattern:'line'},wear:.1,mends:0,salt:0,dust:0}},
  {id:'m-chlamys',name:'Riding cloak',greek:'χλαμύς',place:'mantle',price:96,from:['sostratos'],when:{book:2},
    words:'A short riding cloak, with a bronze pin at the right shoulder.',faults:['There’s still a good deal of horse on it.'],
    known:['attested','The riding cloak of young men, on the Parthenon frieze and on many vases. The green is ours.'],
    make:{cut:'chlamys',size:[1.95,1.15],gsm:300,stiff:.22,weave:'twill',thread:14,colour:0x5a6b52,border:{colour:0xd8c79a,second:0x5a6b52,width:.028,from:.010,pattern:'line'},pin:'bronze',wear:.05,mends:0,salt:0,dust:.05}},
  // ---- feet ----
  {id:'f-bare',name:'Bare feet',greek:'ἀνυπόδητος',place:'feet',price:0,from:[],when:{book:1},words:'His own two feet. The soles are like leather by now.',known:['attested','Many went barefoot, slaves and philosophers and most children. Sokrates did so in the snow (Plato, Symposion 220b).'],
    make:{kind:'bare'}},
  {id:'f-plain',name:'Plain sandals',greek:'σανδάλια',place:'feet',price:0,from:['dexias'],when:{book:1},words:'A sole and two straps, and he’s had them for years.',known:['attested','Sandals of this kind are on vases and in graves.'],
    make:{kind:'sandal',sole:.010,up:.06,colour:0x7a5230,strap:0x4d2d18}},
  {id:'f-laced',name:'Laced sandals',greek:'κρηπῖδες',place:'feet',price:30,from:['dexias'],when:{book:1},words:'Red-brown leather with a thick sole, and laces halfway up to the knee. They take a while to do up.',faults:['The left one’s been cut a bit crooked.'],
    known:['attested','Laced boots and sandals are on the Parthenon frieze. Shoes for eight drachmas are named in Aristophanes (Wealth 983); the shoemaker cut them round the foot itself.'],
    make:{kind:'laced',sole:.018,up:.30,colour:0x7c3f22,strap:0x6d351c}},
  {id:'f-boots',name:'Boots',greek:'ἐμβάδες',place:'feet',price:48,from:['dexias'],when:{book:2},words:'Leather outside and felt inside. His feet will be warm.',faults:['There are two nails missing under the heel.'],
    known:['attested','Embades were the plain shoes of old men and jurors. Big ones with nails were laughed at (Theophrastos, Characters 4).'],
    make:{kind:'boot',sole:.016,up:.34,colour:0x54381f,strap:0x3a2414}},
  // ---- head ----
  {id:'h-pilos',name:'Felt cap',greek:'πῖλος',place:'head',price:0,from:[],when:{book:1},words:'Grey-brown felt. It hangs on his belt, and comes out when it rains.',known:['attested','The felt cap of sailors and craftsmen. Odysseus wears one on the vases, and so does Charon.'],
    make:{kind:'pilos',colour:0x94806a,on:'belt'}},
  {id:'h-red',name:'Red cap',greek:'πῖλος ἐρυθρός',place:'head',price:8,from:['hagne'],when:{book:1,day:3},words:'A felt cap like his old one, dyed red. He wears it on his belt until it rains.',faults:['It’s shrunk on the one side.'],known:['inferred','The felt cap of sailors and craftsmen is on the vases. Madder took on felt as it did on wool. A red one on a poor man is ours.'],
    make:{kind:'pilos',colour:0x93402f,on:'belt'}},
  {id:'h-petasos',name:'Travelling hat',greek:'πέτασος',place:'head',price:9,from:['kydon'],when:{book:2},words:'A wide brim to keep the sun off, and a cord, so that it can hang down his back.',faults:['The brim’s gone wavy on one side.'],known:['attested','The hat of travellers and riders, on the frieze and on many vases.'],
    make:{kind:'petasos',colour:0xa58c66,on:'head'}},
  {id:'h-wreath',name:'Olive wreath',greek:'στέφανος',place:'head',price:2,from:['kleiso'],when:{book:1},keeps:2,words:'Olive, for the feast. It’ll be dry by tomorrow.',known:['attested','Wreaths were worn at sacrifices, at feasts and by whoever spoke before the Assembly. The olive one was the victor’s.'],
    make:{kind:'wreath',colour:0x6f7d4a,on:'head'}},
  // ---- hand ----
  {id:'s-staff',name:'Staff',greek:'βακτηρία',place:'hand',price:3,from:['kydon'],when:{book:1,day:8},words:'Olive wood, and nearly straight. It’s good for leaning on, and for looking as if he’s got the time to.',known:['attested','Citizens lean on such sticks on vase after vase. A man who used two was taken for lame (Lysias 24.12).'],
    make:{kind:'staff',length:1.42,thick:.026,colour:0x7a5530}},
  {id:'s-karion',name:'Karion’s staff',greek:'βακτηρία Καρίωνος',place:'hand',price:0,gift:'Karion',from:[],when:{book:1},words:'Wild olive, with the bark still on at the top. Lower down, a goat’s had a go at it.',known:['ours','The staff is a thank-you, and ours, and so are the teeth. Shepherds and citizens leaned on the same kind of stick.'],
    make:{kind:'staff',length:1.42,thick:.028,colour:0x5d4a35,bark:true}},
];
export const byId=new Map(wear.map(w=>[w.id,w]));

/** What he has on in the first minute, and in every save that says nothing about it. */
export const START={tunic:'t-sack',belt:'b-cord',mantle:null,feet:'f-plain',head:'h-pilos',hand:null};
/** The owner's picture: what he can come to. */
export const PICTURE={tunic:'t-cream',belt:'b-woven',mantle:'m-madder',feet:'f-laced',head:'h-pilos',hand:'s-staff'};
/** Does he look like that? What he was given instead of bought counts as well. */
const ALSO={'b-woven':['b-myrto'],'s-staff':['s-karion']};
export const isPicture=on=>places.every(p=>p==='head'||on[p]===PICTURE[p]||!!ALSO[PICTURE[p]]?.includes(on[p]));
/** What nobody can take from him: these he always owns. */
export const GIVEN=['t-sack','b-cord','f-bare','f-plain','h-pilos'];

/**
 * A whole outfit out of anything: a save, a list of ids, a few places. What is unknown, or lies at the wrong
 * place, is left out and the one before (or the start) stays. He is never without a tunic and a belt.
 */
export function outfit(what,before=START){
  const out={...START,...before},put=(place,id)=>{
    if(id===null){if(place!=='tunic'&&place!=='belt')out[place]=null;return}
    const w=byId.get(id);if(w&&(place===undefined||w.place===place))out[w.place]=id;
  };
  if(Array.isArray(what))for(const id of what)put(undefined,id);
  else if(what&&typeof what==='object')for(const p of places)if(what[p]!==undefined)put(p,what[p]);
  for(const p of places)if(out[p]===undefined||out[p]!==null&&byId.get(out[p])?.place!==p)out[p]=START[p];
  return out;
}
/**
 * The numbers of an outfit, by place: what the cloth and gear parts are given. state: {id:{dust,wear,mends,salt,colour}}, what
 * wearing, washing, mending and dyeing have made of the pieces that he owns (wear/state.js); without it they are as they were sold.
 * What has been in the vat goes under a name of its own: the parts keep the colour of some pieces by their id (hero-cloth.js, OWN).
 */
export const numbers=(on,state=null)=>Object.fromEntries(places.map(p=>[p,on[p]?{id:on[p],...byId.get(on[p]).make,...state?.[on[p]],...(state?.[on[p]]?.colour===undefined?{}:{id:on[p]+'+dyed'})}:null]));
/** Two states of a piece that nobody could tell apart are one: he is not dressed anew for them. */
export const looks=(id,state=null)=>{const w=id&&{...byId.get(id)?.make,...state?.[id]};return w?[id,Math.round((w.dust??0)*5),Math.round((w.wear??0)*4),w.mends??0,Math.round((w.salt??0)*4),w.colour].join('/'):''};
