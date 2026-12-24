// The Pnyx in its own frame: u along the hill, v down the slope toward the
// platform and the wall. See src/arch/pnyx.js. Shared by the story's data and
// the Assembly.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
const {enu:[px,pz],bearingDeg}=MONUMENTS_406BCE.pnyx_phase_1,a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
export const hill=(u,v)=>[+(px+u*c+v*s).toFixed(3),+(pz-u*s+v*c).toFixed(3)];
/** Which way somebody at (u,v) faces who looks at (u2,v2). */
export const toward=(u,v,u2,v2)=>{const [x,z]=hill(u,v),[X,Z]=hill(u2,v2);return Math.atan2(X-x,Z-z)};
export const bema={u:0,v:17.98,high:.348};
export const centre=[px,pz];
