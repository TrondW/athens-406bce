// What he carries, and what is kept at home. Goods have number and weight.
import {goods} from './goods.js';
export const weigh=load=>Object.entries(load).reduce((w,[id,n])=>w+(goods[id]?.weight??0)*n,0);
export class Load{
  /** get: () => {id:number}; limit: () => kilograms */
  constructor(get,limit=()=>Infinity,told=()=>{},where='satchel'){this.get=get;this.also=null;this.limitOf=limit;this.told=told;this.where=where}
  get all(){return this.get()}
  get limit(){return this.limitOf()}
  /** also: things in here that are more than goods (his clothes, life/wear/state.js): {count(id), take(id,n) → how many, weight}. They count when somebody wants one, and go last. */
  get weight(){return Math.round((weigh(this.all)+(this.also?.weight??0))*100)/100}
  has(id,n=1){return this.count(id)>=n}
  count(id){return this.plain(id)+(this.also?.count(id)??0)}
  /** Of the same sort and without a name. */
  plain(id){return this.all[id]??0}
  room(id,n=1){return this.weight+(goods[id]?.weight??0)*n<=this.limit+1e-6}
  /** How many of these still go in. */
  fits(id,n=1){const w=goods[id]?.weight??0;return w<=0?n:Math.max(0,Math.min(n,Math.floor((this.limit-this.weight+1e-6)/w)))}
  add(id,n=1,{force=false,quiet=false}={}){
    if(!goods[id]||!(n>0))return 0;const k=force?n:this.fits(id,n);if(!k)return 0;
    this.all[id]=(this.all[id]??0)+k;if(!quiet)this.told('goods',{id,by:k,where:this.where});return k;
  }
  take(id,n=1,{quiet=false}={}){
    if(!this.has(id,n))return false;const own=n<=1&&this.also?.asked?.(id)?0:Math.min(n,this.plain(id));if(own){this.all[id]-=own;if(this.all[id]<=0)delete this.all[id]}if(n>own)this.also?.take(id,n-own);
    if(!quiet)this.told('goods',{id,by:-n,where:this.where});return true;
  }
  move(to,id,n=1){const k=Math.min(n,this.plain(id),to.fits(id,n));if(!k)return 0;this.all[id]-=k;if(this.all[id]<=0)delete this.all[id];to.add(id,k,{quiet:true});this.told('moved',{id,by:k,from:this.where,to:to.where});return k}
}
