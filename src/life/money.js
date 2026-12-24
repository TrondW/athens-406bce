// Money. Everything is counted in obols, the small silver coin: six to the
// drachma. The four-drachma piece carries Athena and her owl, and people
// called it an owl. A hundred drachmas are a mina, sixty minas a talent; those
// are sums, not coins.
export const DRACHMA=6,OWL=24,MINA=600,TALENT=36000;
const some=(n,one,many)=>n+' '+(n===1?one:many);
/** 27 → "4 drachmas 3 obols" */
export function say(obols){
  const n=Math.max(0,Math.round(obols)),d=Math.floor(n/DRACHMA),o=n%DRACHMA;
  if(!d)return some(o,'obol','obols');
  return some(d,'drachma','drachmas')+(o?' '+some(o,'obol','obols'):'');
}
/** For tight places: 27 → "4 dr 3 ob" */
export function short(obols){const n=Math.max(0,Math.round(obols)),d=Math.floor(n/DRACHMA),o=n%DRACHMA;return d?d+' dr'+(o?' '+o+' ob':''):o+' ob'}
/** The coins that a sum is paid in, large ones first. */
export function coins(obols){
  let n=Math.max(0,Math.round(obols));const owl=Math.floor(n/OWL);n-=owl*OWL;const drachma=Math.floor(n/DRACHMA);n-=drachma*DRACHMA;
  const half=Math.floor(n/3);return {owl,drachma,half,obol:n-half*3};
}

/** The purse. `state` is life state: {obols, book:[[day, amount, why]…]} */
export class Purse{
  constructor(state,told=()=>{},day=()=>0){this.state=state;this.told=told;this.day=day}
  get obols(){return this.state.obols}
  can(n){return this.state.obols>=n}
  _note(n,why){const b=this.state.accounts;b.push([this.day(),n,String(why??'').slice(0,60)]);if(b.length>60)b.splice(0,b.length-60)}
  earn(n,why=''){n=Math.round(n);if(!(n>0))return 0;this.state.obols+=n;this.state.earned+=n;this._note(n,why);this.told('coin',{by:n,why});return n}
  /** True if it was paid. Nobody pays with what he does not have. */
  pay(n,why=''){n=Math.round(n);if(!(n>0))return true;if(this.state.obols<n)return false;this.state.obols-=n;this._note(-n,why);this.told('coin',{by:-n,why});return true}
}
