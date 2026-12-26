// A good name. What people think of him is kept by circle, because the
// harbour does not care what the potters say. Nobody is shown a number: the
// page draws it, and people greet him accordingly.
export const circles={
  potters:{name:'The Kerameikos',text:'Potters, smiths and neighbours'},
  harbour:{name:'The harbour',text:'Rowers, porters and ferrymen'},
  market:{name:'The Agora',text:'Sellers, bankers and buyers'},
  stone:{name:'The builders',text:'Masons, carvers and painters'},
  land:{name:'The land',text:'Farmers, shepherds and gardeners'},
  hill:{name:'The hill',text:'Those who speak and vote'},
  gods:{name:'The gods',text:'Priests, festivals and the dead'},
};
// Every circle runs to 100. The whole name is the sum.
export const ranks=[
  {at:0,name:'A stranger',text:'Nobody’s heard of him.'},
  {at:30,name:'A face in the street',text:'People nod to him. Some of them know his name.'},
  {at:80,name:'A neighbour',text:'People ask after him, and ask him things.'},
  {at:150,name:'A known man',text:'People take his word for it, even without a witness.'},
  {at:250,name:'A man people send for',text:'When there’s trouble, somebody comes and knocks on his door.'},
  {at:380,name:'A name in the city',text:'People who weren’t there say they were.'},
];
/** What ordinary living is worth, all in one place. A year of it, however busy, comes to about a hundred: he is a neighbour then.
 *  The rest has to come from what he decided (missions, debts, what he did for somebody), and that counts in full.
 *  worth: how much of the number written beside the thing is meant. full: what one year of ordinary days can come to at the very most. */
export const everyday={full:112,worth:{feast:1,happening:.8,trade:1,job:1,market:1,gift:1,talk:1,house:1}};
export class Name{
  constructor(state,told=()=>{}){this.state=state;this.told=told}
  of(circle){return this.state.name[circle]??0}
  get sum(){return Object.values(this.state.name).reduce((a,b)=>a+b,0)}
  get rank(){return ranks.findLastIndex(r=>this.sum>=r.at)}
  get now(){return ranks[this.rank]}
  /** A deed is worth less the better he is known there; harm always counts in full. */
  add(circle,n,why='',kind=null){
    if(!circles[circle]||!n)return 0;
    // The more of this year's hundred is used up, the less another good day adds to it.
    let y=null;if(n>0&&everyday.worth[kind]){const year=Math.floor(this.state.slot/72);y=this.state.ordinary;if(y?.year!==year)y=this.state.ordinary={year,sum:0};n*=everyday.worth[kind]*Math.max(0,1-y.sum/everyday.full)}
    const was=this.of(circle),rank=this.rank;
    const by=n>0?Math.min(100-was,n*(1-.55*was/100)):-Math.min(was,-n);
    this.state.name[circle]=Math.round((was+by)*10)/10;if(y)y.sum+=by;
    if(why){const l=this.state.deeds;l.push([this.state.slot,circle,Math.round(by*10)/10,String(why).slice(0,90)]);if(l.length>80)l.splice(0,l.length-80)}
    this.told('name',{circle,by,why,rank:this.rank!==rank?this.rank:null,up:this.rank>rank});return by;
  }
}
// What the hands have learned, by doing. 0 to 100.
export const skills={
  clay:{name:'Clay',text:'Throwing, painting, firing'},stone:{name:'Stone',text:'Cutting, fluting, lettering'},sea:{name:'The sea',text:'Rowing, nets, weather'},
  land:{name:'The land',text:'Olives, vines, barley, beasts'},trade:{name:'Buying and selling',text:'Prices, weights, coins'},word:{name:'Words',text:'Reading, speaking, remembering'},
  body:{name:'Strength',text:'Carrying, running, keeping going'},
};
export const hands=['Clumsy','Learning','Steady','Good','A master’s hand'];
export class Skill{
  constructor(state,told=()=>{}){this.state=state;this.told=told}
  of(id){return this.state.skill[id]??0}
  level(id){return Math.min(4,Math.floor(this.of(id)/20))}
  word(id){return hands[this.level(id)]}
  /** quality 0..1 of a piece of work. Bad work teaches too, and more so at the start. */
  did(id,quality=.5,weight=1){
    if(!skills[id])return 0;const was=this.of(id),level=this.level(id),by=(1.4+3.2*quality)*weight*(1-.75*was/100);
    this.state.skill[id]=Math.min(100,Math.round((was+by)*10)/10);
    if(this.level(id)>level)this.told('skill',{id,level:this.level(id)});return by;
  }
}
