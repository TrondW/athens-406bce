// What he owns, drawn by the painter of the works (works-art/wares.js): brown
// contour, a few flat washes. No words are needed to know a thing on the cloth.
// mark(id) gives the svg as text; mark(id,{flaw:true}) shows what is wrong with
// it, for those who turn it over.
import {slip} from '../works-art/slip.js';
import {wares,pen,T} from '../works-art/wares.js';
const wrap=(body,box='0 0 200 160',cls='')=>`<svg viewBox="${box}" aria-hidden="true"${cls?` class="${cls}"`:''} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
export const flaws='M70 60L82 78L76 92L90 108L86 124';
const crack=[[70,60,1],[82,78,1],[76,92,1],[90,108,1],[86,124,1]];
export function mark(id,{flaw=false}={}){
  const d=wares[id];return d?slip(200,160,g=>{d(g);if(flaw){pen(g,crack,8,T.slip,.5,.4);pen(g,crack,4.4,T.glaze,.5,.4)}}):'';
}
/** Coins are not drawn, they are struck: coin-view.js. */
export const marked=id=>id==='badowl'||id==='baddrachma'||id in wares;
export {wrap as svg};
