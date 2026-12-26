// Who sells him clothes, who mends, washes and dyes them, and what these people
// say while he stands there with his arms up. The stalls are those of the market
// (life/market/sellers.js); Theano and Hagne are neighbours who sell and work
// where they stand (life/people/neighbours-west.js). What lies there on a day
// follows from the catalogue: from, when.
import {wear,byId} from './catalogue.js';
import {byId as stalls} from '../market/sellers.js';
import {byId as folk,anchorAt} from '../people/neighbours.js';
import {priceAt,round} from '../market/prices.js';
import {goods} from '../goods.js';
import {inSeason,bookOf,dayOf} from './state.js';
import {canDraw} from '../../game/hero-wear.js';

const woman=(id,name,what,o)=>({id,name,what,trade:'cloth',place:'city',sells:{},buys:{},hours:[6.8,20],who:{sex:'women'},...o});
/** Neighbours who deal in clothes without a counter. */
export const walkers={
  theano:woman('theano','Theano','Old clothes',{patience:5,likes:['flaw','friend'],sore:['rival'],
    greet:['Everything here’s been washed. Well, nearly everything. Have a look.','Try something on, go on. I can’t tell what they’re like when they’re lying down.'],regular:'Oh good, it’s you. I’ve put something by, I thought of you as soon as I saw the shoulders.',talk:['We had a big house once, in Kollytos. I started off by selling my own.'],
    yes:'There. It looks nicer on you than it did on him.',no:'I can’t, dear. I gave more than that for it myself.',hurt:'Well, go and see Sostratos, then. He’ll tell you that his have only been worn once.'}),
  hagne:woman('hagne','Hagne','Dyed cloth',{hours:[6,20.4],patience:4,likes:['season','friend'],sore:['plain'],
    greet:['Mind the wall! It’s still wet.','That’s good wool, that is. You can’t dye bad wool, it goes on in patches.'],regular:'There you are! Give me a hand with this end, would you?',talk:['My mother dyed, and hers.'],
    yes:'Wash it by itself the first time. I mean it. My sister didn’t listen, and now they’ve all got blue towels.',no:'I can’t do it for that. The woad costs me nearly as much.',hurt:'You go and stand in it up to your elbows, then, and see what you’d want for it.'}),
};
export const sellerOf=id=>stalls.get(id)??walkers[id]??null;
/** Where Theano or Hagne stands at this hour, or null. */
export function spotOf(id,hour){const n=folk.get(id),a=n&&anchorAt(n,hour);return a?[a[2],a[3],a[4]??0]:null}
/** What this seller has for him today: nothing that he owns, nothing that is not in its time. */
export const stockOf=(id,slot,W)=>wear.filter(w=>w.from.includes(id)&&inSeason(w,slot)&&!W.owns(w.id));
/** Hangs there too, for somebody else, or not ready yet, until its day or the next book of the story: he may hold it up and try it on, and go on thinking about it. What cannot be shown on him yet stays promised: nobody takes money for a thing that is not to be seen. */
export const promised=(w,slot)=>bookOf(slot)<w.when.book||dayOf(slot)<(w.when.day??1)||!canDraw(w.id);
export const railOf=(id,slot,W)=>[...stockOf(id,slot,W),...wear.filter(w=>w.from.includes(id)&&(w.when.book===bookOf(slot)+1||w.when.book<=bookOf(slot)&&dayOf(slot)<(w.when.day??1))&&!W.owns(w.id)&&(!w.when.months||inSeason({when:{...w.when,book:1}},slot)))];
/** Everybody who ever sells him something. */
export const dealers=[...new Set(wear.flatMap(w=>w.from))];

// ---- what it costs ----
// Cloth goes up and down with the cloth of the market, and shoes with the shoes: dear in the first cold, half in the siege.
const REF={mantle:'cloak',tunic:'tunic'},refOf=w=>w.id==='m-old'?'oldcloak':w.id==='f-laced'||w.id==='f-boots'?'shoes':REF[w.place]??null;
export function askOf(w,s,slot,{late=false}={}){
  const r=refOf(w),f=r?priceAt(r,slot,{place:s.place??'city'})/goods[r].price:1;return Math.max(1,Math.round(round(w.price*f*(s.dear??1))*(late?.6:1)));
}
/** What the work of others costs: ours, but for a mender's one or two obols. */
export const WORK={mend:2,wash:3,resole:8,dye:9};
/** What Hagne can do with a cloth. Madder and woad go over what is pale, not the other way round. */
export const VATS=[{id:'madder',name:'Madder',colour:0x93402f,text:'red, like roof tiles'},{id:'woad',name:'Woad',colour:0x45607c,text:'blue, like her arms'},{id:'both',name:'Weld and woad',colour:0x66734a,text:'green, if it comes out right'}];
const light=c=>(((c>>16)&255)*.3+((c>>8)&255)*.59+(c&255)*.11)/255;
export const takesDye=(w,q)=>(w.place==='tunic'||w.place==='mantle')&&!w.lent&&light(q?.colour??w.make.colour)>.44;

// ---- what they say ----
const pick=(a,n)=>a[((n%a.length)+a.length)%a.length];
// By seller and by what it is: nobody says of a belt what one says of a shoe. Whoever comes to sell something new gets words for it here (test/wear.test.mjs).
const at={
  melitta:{
    tunic:{hold:['Put your hand inside. No, flat. You see? There isn’t one thin place in it.','That was four fleeces and most of the winter. Look at the hem, the hem’s my mother-in-law’s.'],try:['Breathe in. Now lift your arms. Does it pull anywhere?','Turn round. And again. You want it a bit longer than you think, it’ll shrink.'],off:['That’s all right. Think about it. I can’t promise it’ll be here, mind.'],
      keep:['Good. Don’t fold it while it’s damp, will you?','There. If anybody asks you where you got it, say it nice and loud.']},
    mantle:{hold:['Take it in both hands, it’s heavy. That’s all good wool, that weight.','Look at the edge. I wove that in, it isn’t sewn on. It won’t come off.'],try:['Over the left shoulder. The left. There. Now round, and up over your arm.','Stop holding on to it! Let it hang. It won’t go anywhere.'],off:['Give it here, I’ll fold it. No, let me, you’re only rolling it up.'],
      keep:['It suits you, it really does. Walk down to the fountain and back, and let people see.','If it slips, just pull it up again. We all do.']}},
  sostratos:{mantle:{hold:['Worn once, and he was sitting down.','Feel that! You wouldn’t get that new, not for twice the money.'],try:['Oh, that’s you. That’s you all over. Isn’t that him?','Take a few steps. There, you see? You could be going to a dinner.'],off:['Sleep on it. I’ll be here in the morning. I hope the cloak will.'],
      keep:['Keep it on, keep it on! It’s been lying on this table quite long enough.','If anybody seems to know it, you got it from your uncle.']}},
  theano:{
    tunic:{hold:['That one’s been to a wedding. There was a bit of wine on it, but I got it out.','Look at the seams. She could sew, whoever she was.'],try:['Stand up straight. He was a bit taller than you, but I can take it up.','Lift your arms for me. Yes, that’ll do nicely.'],off:['Just drop it on the heap, dear. I’ll see to it.'],
      keep:['Be good to it. And if it tears, bring it back, and I’ll do it for you.','That’s him gone to a good home, then.']},
    mantle:{hold:['Smell it. That’s lavender. She kept it in a chest for years, poor thing, and never wore it.','Hold it up to the light. It’s only thin there, it isn’t a hole.'],try:['Over the other shoulder. That’s it. Oh, you do look smart.','Pull it in close. Is that warm? Good.'],off:['Put it back on the heap for me, would you? My knees.'],
      keep:['Hang it up at night, and don’t put it away damp.','You’ll be glad of that down by the river.']}},
  hagne:{tunic:{hold:['Hold it out in the light, not in here. Everything looks green in here.','That’s been in twice. Once for the blue and once more because I didn’t like it.'],try:['Oh, yes. Yes! That’s just the colour I meant.','Stand over there, by the door. That does suit you.'],off:['Just hang it on the line. It won’t mind.'],
      keep:['Don’t lean on anything white for the first few days.','Dry it inside out, or the sun gets at it.']},
    belt:{hold:['Pull it through your fingers. I did that in the evenings, one bit at a time.','I dyed the blue first, before I wove it. Otherwise it gets into the cream.'],try:['Pull the cloth up over it a bit, so that you can see it. That’s better.','That’s nice. I’ve half a mind to keep it.'],off:['Put it back on the nail. It’s dark there, it won’t fade.'],
      keep:['Cold water, and nothing in it. Promise me.','If your fingers go a bit blue, that’s only the first few days.']},
    head:{hold:['It’s red inside as well. Some of them only do the outside.','That was a brown one, like yours. I left it in overnight.'],try:['Give your head a shake. Does it stay on? Good.','It’s gone a bit small on the one side. Pull it down. There.'],off:['Back on the stick with it, please, or it loses its shape.'],
      keep:['Take it off if it rains. I had a man in here with a red neck.','At least people will find you in a crowd!']}},
  battos:{tunic:{hold:['Hold it up. You can see your hand through it. That’s all by eye, nobody measures that.','It’s from Egypt. It came over packed in with the pepper. You can still smell it.'],try:['Don’t sit down in it. You’ll have creases that you’ll never get out.','In Naukratis half the town goes about like that. It’s a good deal hotter there.'],off:['I’ll fold it, thank you. No, please don’t help.'],
      keep:['Keep it out of the damp, and away from mice.','Walk slowly at first, until you know what it catches on.']}},
  dexias:{
    feet:{hold:['Stand on the leather. Both feet. No, stand as you normally stand.','Look at the sole. That’s three layers. Everybody else does two.'],try:['Walk to the corner and back. Where does it rub?','Wriggle your toes. You want some room at the front, for going downhill.'],off:['Take them off, then. Carefully, please, they’re not yours.'],
      keep:['Get them wet once, and then walk them dry. They’ll fit you after that.','Come back in a month, and I’ll look at the stitching. No charge.']},
    belt:{hold:['Bend it. Go on, right over. It won’t crack.','That’s from along the back, where it’s thickest. I get two belts out of a hide, no more.'],try:['You want two fingers under it. If you can get three in, you need feeding.','Pull your tunic up over it a little. That’s it.'],off:['On the nail, please. Don’t roll it.'],
      keep:['It’ll creak for a few days. That’s all right, it’s meant to.','Grease it every new moon. Any old fat will do.']}},
  kleiso:{
    belt:{hold:['My friend weaves them. She does the pattern out of her head!','There’s a mistake in it somewhere. She told me where, but I’ve forgotten.'],try:['Turn the knot round to the side. There, that’s how they’re wearing it.','Pull your tunic up a bit, nobody can see it. Yes!'],off:['That’s all right. You can look as often as you like.'],
      keep:['Let the end hang down. It’s supposed to hang down!','I’ll tell her who bought it. She always asks.']},
    head:{hold:['Hold it by the stalks, not the leaves. They bruise.','Olive, from this morning. Smell it.'],try:['Bend down a bit, I can’t reach. There.','Further back. You look as if you were hiding.'],off:['Pop it back in the water for me.'],
      keep:['Don’t run! It isn’t tied on.','Happy feast!']}},
  kydon:{
    head:{hold:['Turn it over. That’s good thick felt, you could carry water in it.','I bought those in Thessaly. Everybody has one there. You see a whole field of them, walking about.'],try:['Further forward, or you’ll have the sun in your eyes all day.','Tie it on. I’ve lost three off that quay.'],off:['On the peg, please, not on the pile.'],
      keep:['If it gets wet, dry it on your knee. Otherwise it goes like a bowl.','Good. You’ll be glad of that round about noon.']},
    hand:{hold:['Look along it. There’s a bit of a bend at the bottom. I’m not going to tell you there isn’t.','That’s olive. It’ll last longer than you will.'],try:['Lean on it. Properly, put your weight on it. There, you see?','You want it to come up to about there. Higher. That’s right.'],off:['Just lean it against the wall.'],
      keep:['Good for dogs, as well.','Knock the end on a stone now and then, it stops it splitting.']}},
};
/** What the seller says of a piece of this place (catalogue.js) when he holds it up (hold), has it on (try), takes it off (off) or keeps it on (keep). */
export const says=(id,place,kind,n)=>pick(at[id][place][kind],n);
export const spoken=(id,place)=>at[id]?.[place]??null;
/** The first price. */
export const opens=(s,price,how,n)=>how==='cold'?'“'+price+'. That’s the price, for you.”':/liked|great/.test(how)?pick(['“For you, '+price+'. I’ve taken a bit off already.”','“'+price+', because it’s you. Don’t tell anybody.”'],n):pick(['“'+price+'.”','“'+price+'. And that’s a fair price, you can ask anybody.”','“'+price+'. You couldn’t make it for that.”'],n);
/** Why it is not for him yet. */
export const KEPT={'s-staff':'It’s still green, that one. It’ll warp if you lean on it. Give it a few days to dry.','h-red':'It’s still in the vat. Come back when it’s dry.','b-blue':'That’s still on the loom. You can have a look, if you like. There’s about half of it.',melitta:'I’m sorry, that one’s spoken for. He’s paid a third, and I haven’t seen him since the new moon. Ask me again when it gets cold.',sostratos:'I’ve promised that to somebody. He’s at sea. I’m sure he’s perfectly well. Ask me again later on.',battos:'I’m keeping that for a customer. He’s a bit slow in paying. If he can’t, I’ll think of you.',hagne:'That one’s been ordered. She may not like the green. If she doesn’t, you can have it.',kydon:'That’s for a man who’s off to Thebes. If he doesn’t come for it, it’s yours.',kleiso:'Sorry, that one’s for a bridegroom. He’s been back three times to look at it.',dexias:'Those are for a carter, he goes over to Eleusis in the snow. I’ll do yours after his.'};
/** What he himself thinks when he looks down. */
export const thinks={'t-cream':'It’s so light that he keeps checking whether he’s got anything on.','t-work':'It leaves his arm free. That’ll be a help with the carrying.','t-plain':'It’s a plain tunic, and it fits. He keeps pulling at it, but there’s nothing to pull.','m-plain':'It’s warm, and it’s his, and nobody gives it a second look.','t-sea':'It’s just the colour of the water by the harbour steps.','t-fine':'He can feel the air through it. He’ll have to be careful how he sits.',
  'm-old':'It’s heavy and it’s warm, and there’s somebody’s old bread in the hem.','m-madder':'People are looking already. He pulls it straight.','m-white':'He holds his hands a bit away from it.','m-winter':'He could sleep out of doors in this.','m-hagne':'It’s blue on the inside as well. She’s done both sides for him.','m-lent':'It’s made for somebody a hand taller.','m-chlamys':'His legs are cold. He doesn’t care.',
  'b-leather':'It creaks when he breathes in.','b-blue':'It’s the same blue as her arms.','h-red':'It hangs on his belt, where the old one was. You can see it a good deal further off.','b-myrto':'The lozenge with the tail comes just over the knot. She must have measured it.','b-woven':'The end hangs down. He tucks it in, and it comes out again.','f-laced':'He can’t stop looking at his feet.','f-boots':'His feet are warm. He’d forgotten what that was like.','h-petasos':'It’s nice and shady under there.','s-karion':'There are teeth marks just where his hand goes.','s-staff':'He tries leaning on it. It holds.','h-wreath':'It scratches a bit, behind the ear.'};
export {byId};
