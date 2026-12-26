// What a feeling is in the muscles of his face. The names are the 52 of ARKit (hero-head.js); a name that ends in _
// stands for both sides. Which muscles belong together: Ekman and Friesen, Facial Action Coding System (1978); Duchenne
// for the smile that reaches the eyes. He is a quiet man: the numbers are what an actor does for a lens one metre away.
//
// Beside the muscles: lids (how far the upper lid hangs), eyes (how far the gaze falls when he looks at nobody, radians),
// tilt, drop and lean of the head (radians: to his left shoulder, down, forward out of the neck), lift of the shoulders (radians),
// chest (radians the breast sinks forward; less than 0: it opens), hands (radians the forearms come up), away (how much oftener he looks away
// from whom he talks with), quick (how lively he is; 1 as always).
// Lids stay small numbers: under a lid that hangs over the pupil he looks blind, not sad. And a man is sad about the eyes: with the corners of his mouth dragged down he is in pain, or it disgusts him.
// Every mood has an outline of its own: one is to know it from three metres off by brows, mouth and the way he carries his head, with no label.
export const CALM={mouthFrown_:.05,browDown_:.05};
export const MOODS={
  // The inner ends of the brows stand up, the lids are heavy, the eyes fall away and come slowly back. The mouth only gives way a little.
  sad:{browInnerUp:1,browDown_:.20,mouthFrown_:.27,mouthShrugLower:.16,mouthPress_:.10,lids:.11,eyes:.17,drop:.14,tilt:.04,lift:-.07,chest:.28,away:1.8,quick:.55},
  // Duchenne's smile: cheeks and the outer ring of the eye with it. The breast is open.
  warm:{mouthSmile_:.92,cheekSquint_:.80,eyeSquint_:.20,browInnerUp:.12,browOuterUp_:.24,mouthDimple_:.10,tilt:.09,drop:-.03,lift:-.02,chest:-.10,away:.7,quick:1.15},
  // Brows down over the eyes, lips thin, chin down: he looks at you from under them, square and still.
  stern:{browDown_:1,eyeSquint_:.30,eyeWide_:.12,mouthPress_:.78,mouthFrown_:.34,mouthShrugLower:.22,noseSneer_:.20,drop:.10,lean:.03,lift:.03,chest:-.07,away:.2,quick:.6},
  // White over the iris and the lower lid hard under it, the brows up and drawn together, mouth drawn wide and open, head back between the shoulders, hands half up.
  afraid:{browInnerUp:1,browOuterUp_:.34,browDown_:.44,eyeWide_:1,eyeSquint_:.24,mouthStretch_:.60,mouthLowerDown_:.16,jawOpen:.17,drop:.02,lean:-.09,lift:.15,chest:-.10,hands:.42,away:1.4,quick:1.7},
  // Nothing holds lids, mouth and shoulders.
  tired:{lids:.17,browInnerUp:.20,browDown_:.10,mouthFrown_:.32,jawOpen:.05,eyes:.07,drop:.12,tilt:-.05,lift:-.07,chest:.33,away:1.5,quick:.45},
  // One side only.
  wry:{mouthSmileLeft:.80,mouthSmileRight:.06,mouthDimpleLeft:.62,mouthPressRight:.26,browOuterUpRight:.90,browInnerUp:.10,browDownLeft:.46,eyeSquintLeft:.36,cheekSquintLeft:.36,tilt:-.10,drop:-.02,away:.9,quick:1},
  // His own, for what the story does not name. One brow up and the other down, the eyes a little narrow on what they want to know, head to one side and forward, lips just apart.
  curious:{browInnerUp:.12,browOuterUpLeft:1,browOuterUpRight:.08,browDownRight:.36,eyeSquintLeft:.10,eyeSquintRight:.30,jawOpen:.07,mouthPucker:.08,tilt:.13,lean:.08,drop:-.02,away:.4,quick:1.2},
  // It comes over him slowly: the eyes stand open and stay, the air goes in, the lips part by themselves and show no teeth. Both brows are high and smooth, nothing in the face is hard. When it has lasted, he breathes out, and it is joy.
  awe:{browInnerUp:.56,browOuterUp_:.50,eyeWide_:.82,jawOpen:.36,mouthRollUpper:.10,drop:-.13,lift:.02,chest:-.07,away:.1,quick:.25},
  awed:{browInnerUp:.26,browOuterUp_:.24,eyeWide_:.22,jawOpen:.08,mouthSmile_:.40,cheekSquint_:.36,drop:-.09,chest:-.05,away:.3,quick:.4},
  // The chin on the breast and the lips shut on it; short looks up at the other.
  sorry:{browInnerUp:.95,browOuterUp_:.08,mouthPress_:.80,mouthDimple_:.42,mouthFrown_:.16,lids:.04,eyes:.10,drop:.17,tilt:.02,lift:.05,chest:.17,away:2.4,quick:.85},
  // Chin up, eyes narrow, lips shut, a trace of a smile.
  sure:{browDown_:.44,mouthPress_:.24,mouthSmile_:.26,mouthDimple_:.20,eyeSquint_:.24,drop:-.08,lift:-.03,chest:-.11,away:.25,quick:1},
};
// Things that happen to him: up, held, and gone again (seconds). They lie on top of whatever he feels. open: seconds he does not blink.
export const REACTIONS={
  // Somebody's shoulder, a wall, a stone.
  wince:{up:.055,hold:.10,down:.55,face:{eyeBlink_:.62,eyeSquint_:.62,cheekSquint_:.58,browDown_:.68,noseSneer_:.40,mouthStretch_:.46,mouthUpperUp_:.22,mouthLowerDown_:.16,jawOpen:.05}},
  brush:{up:.07,hold:.04,down:.40,face:{eyeBlink_:.30,browDown_:.30,mouthPress_:.24,mouthDimple_:.10}},
  startle:{up:.06,hold:.42,down:.80,open:.75,face:{browInnerUp:.85,browOuterUp_:1,eyeWide_:1,jawOpen:.26,mouthStretch_:.24,mouthLowerDown_:.20,lift:.10,lean:-.05}},
  land:{up:.05,hold:.06,down:.40,face:{eyeBlink_:.70,browDown_:.36,mouthPress_:.60,mouthShrugLower:.24,cheekSquint_:.14}},
  // The wall is not for him: lower lip and brows up, the head to one side, the shoulders say it too.
  well:{up:.20,hold:.62,down:.55,open:.5,face:{browInnerUp:.60,browOuterUp_:.95,mouthShrugLower:1,mouthShrugUpper:.42,mouthFrown_:.55,mouthDimple_:.24,tilt:.14,lift:.13,lids:.10}},
  up:{up:.10,hold:.25,down:.35,face:{browDown_:.50,eyeSquint_:.34,mouthPress_:.70,mouthDimple_:.16,noseSneer_:.26}},
  // Over the edge: the air he held goes out through round lips.
  puff:{up:.12,hold:.30,down:.70,open:.3,face:{cheekPuff:.42,mouthFunnel:.55,mouthPucker:.40,jawOpen:.14,browInnerUp:.40,browOuterUp_:.45}},
  glad:{up:.22,hold:.80,down:.90,face:{mouthSmile_:.62,cheekSquint_:.55,eyeSquint_:.14,browOuterUp_:.24}},
};
// What a quiet face does by itself, one of them every six to twelve seconds.
export const HABITS={
  press:{up:.30,hold:.35,down:.45,face:{mouthPress_:.62,mouthRollLower:.22,mouthRollUpper:.18,mouthDimple_:.14}},
  swallow:{up:.16,hold:.14,down:.36,face:{mouthPress_:.40,mouthShrugLower:.34,jawForward:.10,drop:.030}},
  sniff:{up:.42,hold:.10,down:.70,face:{noseSneer_:.46,mouthUpperUp_:.10,lift:.028,browInnerUp:.12,drop:-.02}},
  brow:{up:.14,hold:.55,down:.50,look:true,face:{browOuterUpLeft:.62,browOuterUpRight:.34,browInnerUp:.20,eyeWide_:.12}},
  knit:{up:.35,hold:.80,down:.70,face:{browDown_:.46,eyeSquint_:.18}},
  side:{up:.26,hold:.30,down:.45,face:{mouthLeft:.34,mouthDimpleLeft:.30,mouthPress_:.20}},
  sigh:{up:.50,hold:.20,down:1.0,face:{jawOpen:.10,mouthFunnel:.18,mouthLowerDown_:.08,browInnerUp:.26,lids:.10,drop:.04,lift:-.03}},
};
// At every pull: teeth set, lips pressed on each other, brows down. And what comes between two pulls.
export const STRAIN={browDown_:1,eyeSquint_:.56,cheekSquint_:.62,noseSneer_:.52,mouthPress_:.90,mouthStretch_:.38,mouthDimple_:.46,mouthShrugLower:.36,jawForward:.12};
export const LETGO={jawOpen:.30,mouthFunnel:.22,browInnerUp:.34,browOuterUp_:.10};
export const SUN={eyeSquint_:.60,browDown_:.24,cheekSquint_:.62,noseSneer_:.06,mouthUpperUp_:.05,mouthStretch_:.05,drop:.05};
export const PANT={browInnerUp:.55,browOuterUp_:.14,eyeSquint_:.10,mouthLowerDown_:.10,noseSneer_:.10,lids:.03};

/** Four numbers, as living/cast.js and talk.js have them for the rest of the company. */
export const ofFour=m=>({browInnerUp:Math.max(0,.85*(m.worry??0)),mouthFrown_:.30*Math.max(0,(m.worry??0)-.3)*(m.smile?0:1),browDown_:Math.max(0,.85*(m.knit??0)),mouthSmile_:.8*(m.smile??0),cheekSquint_:.55*(m.smile??0),lids:m.lids??0});

// What he says already says how he looks when he says it, but only the plainest courtesies: more than that cannot be read off the
// words ("Whose friend are you?" is no friendly word, and "where they stop being funny" stops nobody). The story names the rest itself.
const SAYS=[
  ['sorry',/\b(i[’']?m sorry|i am sorry|forgive me|pardon me|my fault|i didn[’']?t mean)\b/i],
  ['warm',/\b(thank you|thanks|welcome|good day|good morning|good evening|be well|farewell|good luck)\b/i],
];
export function moodOf(text){const t=String(text??'');for(const [m,r] of SAYS)if(r.test(t))return m;return /\?\s*$/.test(t)?'curious':null}
/** Which sentence of a line has the friendly word in it, counted from 0. It is friendly as long as that sentence: after "Good day." come the boats, and nobody beams about those. */
export function politeAt(text){const t=String(text??''),i=t.search(SAYS[1][1]);return i<0?-1:(t.slice(0,i).match(/[.?!]+(?=\s)/g)??[]).length}

/** Both sides written out. */
export function sides(face){const o={};for(const k in face)if(k.endsWith('_')){for(const s of ['Left','Right'])o[k.slice(0,-1)+s]=Math.max(o[k.slice(0,-1)+s]??0,face[k])}else o[k]=Math.max(o[k]??0,face[k]);return o}
