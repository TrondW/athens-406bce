// The rope between the open leaves of the old temple's east door. It hangs for everybody but him who has work inside:
// the collision world asks `open`, the errand of the lamp sets it (src/game/story-mode.js), and the two ropes of
// src/arch/erechtheion-image.js, one hanging and one taken down, show it.
import {lampGlow} from './cella-light.js';
export const templeRope={open:false,meshes:null,set(v){if(this.open===!!v)return;this.open=!!v;this.show()},show(){if(this.meshes){this.meshes[0].visible=!this.open;this.meshes[1].visible=this.open}}};
/** The golden lamp in the same room. On the day it has been filled its flame stands higher, and more of its light lies
 * on the gold: `mesh` is the flame, seated in its own origin, lampGlow the light of it on everything in the room. */
export const templeLamp={full:false,mesh:null,set(v){if(this.full===!!v)return;this.full=!!v;this.show()},show(){lampGlow.value=this.full?2.6:1;this.mesh?.scale.setScalar(this.full?2.1:1)}};
