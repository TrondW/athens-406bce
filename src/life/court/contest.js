// A contest of words, without a page: who has said what, what is left in the
// jar, how the benches take it, and how they vote. Everything that Court in
// work.js shows comes from here, and the tests play it.
import {cards as all,brought} from './case.js';
export const HAND=5;
const kinds={read:3,witness:4,word:12,knot:9};   // water for a card: the clerk stops the jar for what is read and for a witness
// The sentences do not stand in the order of their use.
const orders=[[1,2,0],[2,0,1],[0,1,2],[2,1,0],[0,1,2]];
export class Contest{
  constructor(data,{flags={}}={}){
    Object.assign(this,{data,flags,i:0,q:0,belief:data.start,water:data.water??Infinity,mood:'murmur',phase:'hear',knots:data.knots,cord:[],set:{},played:[],laughs:0,said:''});
    this.have=(data.bring??brought(flags)).slice();this.hand=[];
    if(flags['b2:cloak']==='own')this.belief+=2;
  }
  get claim(){return this.phase==='hear'?this.data.claims[this.i]:null}
  get ask(){return this.phase==='speak'?this.data.asks[this.q]:null}
  /** Tie a knot in the cord at what is being said. */
  tie(){
    const c=this.claim;if(!c||!this.knots||c.tied)return null;this.knots--;this.tiedAt=this.i;this.tied??=new Set();if(this.tied.has(this.i))return null;this.tied.add(this.i);
    if(c.false){this.cord.push(c.false);return {good:true,text:c.caught}}
    return {good:false,text:'He tied a knot. But there’d been nothing wrong with that one, and now there’s a knot gone.'};
  }
  go(){
    if(this.phase!=='hear')return;this.i++;if(this.i<this.data.claims.length)return;
    this.pool=[...this.have,...this.cord];
    if(this.pool.length>HAND&&this.data.hearers==='jury')this.phase='pick';else this.take(this.pool);
  }
  take(ids){this.hand=ids.filter(id=>this.pool.includes(id)).slice(0,HAND);this.phase='speak';this.mood='still'}
  options(){const a=this.ask;return a?[...orders[this.q].map(i=>({id:'plain'+i,plain:a.plain[i],say:a.plain[i].say,cost:this.cost(a.plain[i])})),...this.hand.map(id=>({id,card:all[id],say:all[id].name,cost:this.cost(all[id])}))]:[]}
  cost(x){return x.kind?x.water??kinds[x.kind]:Math.round(12+x.say.length*.13)}
  /** The jar runs while he thinks, but never dry: a sentence begun is a sentence said. */
  drip(n){if(this.phase==='speak'&&this.water<Infinity)this.water=Math.max(4,this.water-n)}
  play(id){
    const a=this.ask;if(!a)return null;const o=this.options().find(o=>o.id===id);if(!o)return null;
    let points,mood,then,read='',good;
    if(o.plain){({points,mood,then}=o.plain);Object.assign(this.set,o.plain.set);good=points>5}
    else{const f=o.card.fits[a.id];read=o.card.read;good=!!f;[points,then,mood='still']=f??[-5,'“What’s that got to do with it?” Three of them call it out at once.','murmur'];this.hand=this.hand.filter(h=>h!==id);
      if(id==='list')this.set['b2:said']='was'}
    // A laugh opens them for one good answer. Two laughs running, and it is a comedy.
    if(good&&this.lastMood==='laugh'&&mood!=='laugh')points+=2;
    if(mood==='laugh'&&this.lastMood==='laugh'){points-=3;then+=' It doesn’t get as big a laugh as the last one.'}
    this.lastMood=this.mood=mood;this.belief+=points;this.water-=o.cost;this.played.push([a.id,id,points]);this.q++;
    const dry=this.water<=0;if(dry)this.water=0;
    const over=dry||this.q>=this.data.asks.length;if(over)this.phase='count';
    return {say:o.plain?o.plain.say:o.card.say,read,then,mood,points,stops:!!o.card&&['read','witness'].includes(o.card.kind),dry:dry&&this.q<this.data.asks.length,over};
  }
  result(){
    const d=this.data,won=this.belief>=d.win;
    if(d.hearers==='one')return {won,flags:{...this.set,'b2:table':won?'fair':'even'}};
    const votes=Math.max(31,Math.min(188,Math.round(this.belief)));
    return {won:votes>100,votes,against:201-votes,flags:{'b2:said':'free','b2:last':'none',...this.set,'b2:verdict':votes>100?'won':'lost','b2:votes':votes}};
  }
}
