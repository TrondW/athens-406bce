// The rope between the open leaves of the old temple's east door. It hangs for everybody but him who has work inside:
// the collision world asks `open`, the errand of the lamp sets it (src/game/story-mode.js), and the two ropes of
// src/arch/erechtheion-image.js, one hanging and one taken down, show it.
export const templeRope={open:false,meshes:null,set(v){if(this.open===!!v)return;this.open=!!v;this.show()},show(){if(this.meshes){this.meshes[0].visible=!this.open;this.meshes[1].visible=this.open}}};
