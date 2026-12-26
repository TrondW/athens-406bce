// What he wears, on his body. Takes an outfit of life/wear/catalogue.js, gives the numbers
// of each garment to the part that makes it, and changes pieces while he walks: the new
// piece is made in small steps beside the old one, its programs and pictures go to the
// card, and between two pictures the one is taken for the other.
//
//   body.dress({tunic:'t-cream'})        one place, several, a list of ids or a whole outfit → Promise<true>, false if
//                                        another call came after it and won, or the piece could not be made
//   body.dress({…, state:{id:{dust,wear,mends,salt,colour}}})   the same, and how far each piece is worn; kept until it is told anew
//   body.dress({…},{when,ready})         made and linked now, but not put on before the promise `when` says so: true, or false, and
//                                        then it is thrown away. ready() is called as soon as it lies there
//   body.wardrobe.on                     {tunic,belt,mantle,feet,head,hand}: what is drawn now
//   body.wardrobe.wanted                 what it will be when the last call is done
//   body.wardrobe.missing                ids that no part can draw yet (others stand in, or nothing is there)
//   body.wardrobe.times                  {build, link, swap, longest}: the last change in milliseconds; longest: its longest
//                                        single piece of work, which must stay far under a picture
// What he owns, buys and keeps is not known here: that is src/life/wear/.
import {START,byId,outfit,numbers,looks} from '../life/wear/catalogue.js';

/** Which part makes what lies at each place. */
export const MAKER={tunic:'cloth',belt:'cloth',mantle:'cloth',feet:'gear',head:'gear',hand:'gear'};
/**
 * What no part can make yet: the cut of a cloth, or the kind of a thing. Whoever makes one takes its word out here; until then
 * nobody sells it to him (life/wear/shops.js) and nobody speaks of it (words.js), because it is not to be seen on him.
 */
export const UNDRAWN=['chlamys','petasos','wreath'];
export const canDraw=id=>{const m=byId.get(id)?.make;return !!m&&!UNDRAWN.includes(m.cut??m.kind)};
const places=Object.keys(MAKER),of=(part,all)=>Object.fromEntries(places.filter(p=>MAKER[p]===part).map(p=>[p,all[p]]));

export class HeroWear{
  /** make: {cloth(numbers) → part, gear(numbers, surface) → part}. link(meshes): their programs. change(list of [slot, part]): shows them in one go (hero-body.js). */
  constructor(first,{make,change,missing,link=async()=>{}}){this.link=link;this.on={...first};this.wanted={...first};this.make=make;this.change=change;this._missing=missing;this.state=null;this.shown=null;this.turn=0;this.line=Promise.resolve();this.times=null}
  static start(what){return outfit(what,START)}
  static numbers(part,on,state=null){return of(part,numbers(on,state))}
  get missing(){return this._missing()}
  /** One change after the other; of those that wait only the last is made, and it holds what the others asked for too. */
  put(what,o={}){
    this.wanted=outfit(what,this.wanted);if(what?.state)this.state=what.state;const mine=++this.turn,next=this.line.then(()=>mine===this.turn?this._put(o):(o.ready?.(),false));
    this.line=next;return next;
  }
  async _put({when=null,ready=null}={}){
    const to={...this.wanted},state=this.state,all=numbers(to,state),list=[],t=performance.now();
    // Another piece, or the same one with dust on it, washed or mended.
    const other=part=>places.some(p=>MAKER[p]===part&&(to[p]!==this.on[p]||looks(to[p],state)!==looks(to[p],this.shown)));
    if(!other('cloth')&&!other('gear')){ready?.();return when?!!await when:true}
    try{
      if(other('cloth'))list.push(['cloth',await this.make.cloth(of('cloth',all))]);
      if(other('gear'))list.push(['gear',await this.make.gear(of('gear',all),list[0]?.[1].surface)]);
      if(when){
        // The link gives up after eight seconds. There is time: he is still looking at it.
        for(let i=0;i<3;i++){const t=performance.now();await this.link(list.flatMap(l=>l[1].meshes));if(performance.now()-t<7900)break}ready?.();
        if(!await when){for(const [,p] of list)p.drop?.();if(places.every(p=>this.wanted[p]===to[p]))this.wanted={...this.on};return false}
      }
      const build=performance.now()-t,{link,swap}=await this.change(list);
      this.times={build,link,swap,longest:Math.max(swap,...list.map(l=>l[1].took??0))};
    }catch(e){
      // He keeps on what he has on.
      console.warn('[wear]',e);ready?.();for(const [,p] of list)p.drop?.();if(this.wanted&&places.every(p=>this.wanted[p]===to[p]))this.wanted={...this.on};return false;
    }
    this.on=to;this.shown=state;return true;
  }
}
