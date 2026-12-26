// Lykos has two bodies: the one the player walks with (hero-body.js) and, where he sits, lies or works in a scene,
// one of the cast (cast.js). What one sees of him is written here, once, and both are made from it.
import {Color} from 'three';
import {makeLook} from './folk-wardrobe.js';
import {START,byId} from '../life/wear/catalogue.js';

const first=byId.get(START.tunic).make;
/** head: whose photograph the mean of his skin comes from (his shape is his own: game/hero-head.js). beard: how far it has come. skin: sun on that skin. height: against the people kit's man.
 * wool and border are those of the tunic he starts with; what he has bought since is in `wearing`. */
export const LYKOS={head:'man_c',beard:.55,hair:0x4a2f1c,wool:first.colour,border:first.border?.colour??null,skin:[.82,.80,.76],height:.955};
/** The same man for the wardrobe of the crowd. His face is NAMED in pipeline/build_kin.py; the youths' down on the chin
 * all but vanished beside the stubble of him who walks; but the close-trimmed beard he had for it made a stranger of him.
 * He has none: he plays only where he who walks cannot be had (game/story-himself.js), and is to be taken for him. */
export const WHO={seed:41,sex:'men',age:'youth',dress:'tunic',cloth:LYKOS.wool,border:LYKOS.border??LYKOS.wool,pattern:0,worn:.7,shod:true,hair:LYKOS.hair,tall:LYKOS.height,comb:'locks',chin:null,broad:1};
/** The tunic he has on now, in colours: set by hero-body.js when he changes, so that he sits in a scene in the same clothes. */
export const wearing={cloth:LYKOS.wool,border:LYKOS.border};
/** What his skin gives back, red, green and blue. report: people.json. */
export const skinOf=report=>(report[LYKOS.head]??report.man_a).skin.map((v,k)=>v*LYKOS.skin[k]);
/** His look as one of the cast: no chance in it, neither in the dye nor in the skin. */
export function lykosLook(folk){
  const own=folk.kin.index.lykos,skin=skinOf(folk.report),look=makeLook(folk,{...WHO,skin,kin:own===undefined?undefined:[own,own,0]}),c=new Color(),rgb=hex=>c.setHex(hex).toArray();
  look.row.splice(0,3,...rgb(wearing.cloth));look.row.splice(4,3,...rgb(wearing.border??wearing.cloth));look.row.splice(8,4,...rgb(WHO.hair),0);look.row.splice(12,3,...skin.map((v,k)=>v/folk.report.man_a.skin[k]));
  look.stoop=0;look.skull=1;return look;
}
