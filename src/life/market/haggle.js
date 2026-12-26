// Bargaining: three to five exchanges against a seller's patience. No page and
// no chance in here. He names a price; every argument moves it, once; what does
// not work on him costs patience; when that is gone he says his last word.
// The fair price is always there for the asking, so nobody has to bargain.
//
// An argument is something Lykos knows: a price he has seen elsewhere, a crack
// he has found by turning the thing over, a ship that people talk about. The
// page never offers one that he does not have.
export const kinds={
  harbour:{pull:.46,say:x=>x.place==='port'?'“It’s only '+x.price+' up in the city.”':'“It’s only '+x.price+' down at the harbour.”'},
  rival:{pull:.4,say:x=>'“'+x.who+' only wants '+x.price+' for it.”'},
  flaw:{pull:.46,say:x=>'“'+x.text+'”'},
  ship:{pull:.44,say:()=>'“There’s a ship coming in tomorrow. You’ll have heard.”'},
  measure:{pull:.42,say:()=>'“Shall we go and pour it into the city’s measure?”'},
  proof:{pull:.6,say:()=>'“I poured the last lot into the city’s measure. It was short.”'},
  season:{pull:.34,say:x=>'“'+x.text+'”'},
  bulk:{pull:.36,say:x=>'“I’ll take '+x.n+', and I’ll carry them myself.”'},
  late:{pull:.4,say:()=>'“You’ll only have to carry it all home again.”'},
  regular:{pull:.3,say:()=>'“Come on, I’m here nearly every day.”'},
  friend:{pull:.24,say:x=>'“'+x.text+'”',warm:true},
  quiet:{pull:.2,say:()=>'He says nothing, and goes on looking at it.'},
  plain:{pull:.16,say:()=>'“That’s too much.”'},
};
/** buy: he may come down to this part of the fair price. sell: he may be brought up to this part. */
export const FLOOR=.82,CEIL=1.08;
/**
 * fair: the sum at the fair price; seller: {patience, likes, sore}; skill 0..4.
 * mode 'buy' (the player buys) or 'sell' (the player sells).
 * manner: how he stands here, as people/standing.js has it (.9 liked by all, 1.2 not wanted). It moves the
 * first word only; what he can reach by talking, and the usual price, stay as they are.
 */
export function begin({fair,seller,skill=0,mode='buy',name=0,manner=1}){
  const up=mode==='buy',edge=up?FLOOR+.045-.045*skill/4:CEIL-.03+.03*skill/4;
  const from=up?(1.32-.03*Math.min(1,name/60))*(1+(manner-1)*.75):.78*(1-(manner-1)*.4);
  return {mode,fair,ask:Math.max(up?fair+1:1,Math.round(fair*from)),end:up?Math.ceil(fair*edge-1e-6):Math.floor(fair*edge+1e-6),real:fair*from,skill,patience:seller.patience??4,most:seller.patience??4,used:[],walked:false,over:false,left:false,last:null,likes:seller.likes??[],sore:seller.sore??[]};
}
export const worth=g=>g.fair>=6;
/** One exchange. Returns {how:'yes'|'some'|'no'|'hurt'|'last', by} and changes g. */
export function argue(g,kind){
  if(g.over||g.left||!kinds[kind])return null;
  const again=g.used.includes(kind),k=kinds[kind],sore=g.sore.includes(kind),like=g.likes.includes(kind);g.used.push(kind);
  let pull=again?0:k.pull*(like?1.55:sore?.25:1)*(1+.05*g.skill);
  if(k.warm&&!sore&&!again){if(g.patience<g.most)g.patience++;else pull*=1.2}
  else g.patience-=sore||again?2:1;
  const was=g.ask;g.real+=(g.end-g.real)*Math.min(.92,pull);
  g.ask=g.mode==='buy'?Math.max(g.end,Math.round(g.real)):Math.min(g.end,Math.round(g.real));
  if(g.patience<=0){g.patience=0;g.over=true}
  const by=Math.abs(was-g.ask);
  return g.last={kind,by,how:g.over&&!by?'last':sore||again?'hurt':by&&like?'yes':by?'some':'no'};
}
/** Turn and go. Once, and only if there is still something in it for him, he calls. */
export function walk(g){
  if(g.over||g.walked||g.used.length<1||g.patience<2){g.left=true;return g.last={kind:'walk',by:0,how:'gone'}}
  g.walked=true;const was=g.ask;g.real+=(g.end-g.real)*.5;g.ask=g.mode==='buy'?Math.max(g.end,Math.round(g.real)):Math.min(g.end,Math.round(g.real));g.patience--;
  if(g.patience<=0)g.over=true;return g.last={kind:'walk',by:Math.abs(was-g.ask),how:'called'};
}
/** How well it went, 0..1, for the skill. */
export const score=g=>{const a=Math.abs(g.ask-g.end),b=Math.max(1,Math.abs(g.fair*(g.mode==='buy'?1.32:.78)-g.end));return Math.max(0,Math.min(1,1-a/b))};
/** Better than what he could have had without a word? */
export const better=g=>g.mode==='buy'?g.ask<g.fair:g.ask>g.fair;
