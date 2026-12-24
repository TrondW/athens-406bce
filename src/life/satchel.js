// What he carries, and what is kept at home. Goods have number and weight.
import {goods} from './goods.js';
export const weigh=load=>Object.entries(load).reduce((w,[id,n])=>w+(goods[id]?.weight??0)*n,0);
export class Load{
  /** get: () => {id:number}; limit: () => kilograms */
  constructor(get,limit=()=>Infinity,told=()=>{},where='satchel'){this.get=get;this.limitOf=limit;this.told=told;this.where=where}
  get all(){return this.get()}
  get limit(){return this.limitOf()}
  get weight(){return Math.round(weigh(this.all)*100)/100}
  has(id,n=1){return (this.all[id]??0)>=n}
  count(id){return this.all[id]??0}
  room(id,n=1){return this.weight+(goods[id]?.weight??0)*n<=this.limit+1e-6}
  /** How many of these still go in. */
  fits(id,n=1){const w=goods[id]?.weight??0;return w<=0?n:Math.max(0,Math.min(n,Math.floor((this.limit-this.weight+1e-6)/w)))}
  add(id,n=1,{force=false,quiet=false}={}){
    if(!goods[id]||!(n>0))return 0;const k=force?n:this.fits(id,n);if(!k)return 0;
    this.all[id]=(this.all[id]??0)+k;if(!quiet)this.told('goods',{id,by:k,where:this.where});return k;
  }
  take(id,n=1,{quiet=false}={}){
    if(!this.has(id,n))return false;this.all[id]-=n;if(this.all[id]<=0)delete this.all[id];
    if(!quiet)this.told('goods',{id,by:-n,where:this.where});return true;
  }
  move(to,id,n=1){const k=Math.min(n,this.count(id),to.fits(id,n));if(!k)return 0;this.take(id,k,{quiet:true});to.add(id,k,{quiet:true});this.told('moved',{id,by:k,from:this.where,to:to.where});return k}
}
