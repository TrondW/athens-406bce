// A fictional rehearsal in summer 406. No claim that these people, melodies
// or the dispute over the dedication are attested.
export const people = {
  damon: ['Damon', 'Copyist', 'I have room for two names on this scrap. Who gave the song its voice?'],
  myrto: ['Myrto', 'Water seller', 'Listen to the water when the jar is almost full. That’s how I know when to lift it.'],
  thaleia: ['Thaleia', 'Garland maker', 'Take a sprig of thyme. Crush it between your fingers on the way home.'],
  philon: ['Philon', 'Chorus master', 'Stand here in the circle. Say something quietly. Now imagine every bench filled.'],
  melitta: ['Melitta', 'Weaver', 'Two threads broke on that last pass. If you want to hear the pattern, close your eyes.'],
  kleo: ['Kleo', 'Apprentice', 'My aunt is at the loom inside. She can feel a knot in the warp from across a room.'],
  simos: ['Simos', 'Teacher', 'Damon writes down what people tell him. Ask him once who pays for the ink.'],
  lykon: ['Lykon', 'Retired chorister', 'I sang until my voice broke. Our sponsor still points out his tripod to every stranger who passes.'],
  menon: ['Menon', 'Bee keeper', 'The bees come down to Thaleia’s stall before she even sets out the flowers.'],
  phila: ['Phila', 'Pilgrim', 'Mother says Athena struck the rock and an olive grew. Look west of the new temple.'],
  xenon: ['Xenon', 'Stoneworker', 'See the folds below the knees of those maidens? I spent a winter learning to cut just one of them.'],
};

export const scenes = [
  { id: 'damon', place: 'Street of the Tripods', goal: 'Speak to Damon', drop: [218.5, 62.5],
    line: 'The sponsor wants me to put his name to a song. Trouble is, I heard Myrto singing it before he hired the chorus. Will you ask her?',
    action: 'I’ll find Myrto.' },
  { id: 'myrto', place: 'Street of the Tripods', goal: 'Learn Myrto’s call', drop: [219.55, 57.6],
    line: 'My sister and I used to carry one jar between us. I’d sing the first steps, she’d answer. Here, try my half.',
    action: 'Show me the call.', notes: [1, 3, 4, 3],
    after: 'Yes. Now go to the flower stalls in the Agora. My sister Thaleia still sings the answer.' },
  { id: 'thaleia', place: 'Agora', goal: 'Find Thaleia at the flower stalls', drop: [-357.45, -470.2],
    line: 'You’ve come from Myrto. I’d know that tune in my sleep. Leave space at the end of her call for a breath. Then answer like this.',
    action: 'Teach me the answer.', notes: [5, 4, 2, 1],
    after: 'Philon is rehearsing at the theatre. Play both halves for him. Tell him whose feet wore that path to the fountain.' },
  { id: 'philon', place: 'Theatre of Dionysus', goal: 'Play for Philon', drop: [94.55, 104.45],
    line: 'Damon says you have the missing half. Come into the circle. Let me hear the whole thing.',
    action: 'Play the two parts.', notes: [1, 3, 4, 3, 5, 4, 2, 1],
    after: 'There it is. The sponsor pays for our supper. He wants his name sung first. Who shall I announce?' },
];

export const endings = {
  sisters: { title: 'Two voices', answer: 'Name Myrto and Thaleia.', notes: [1,3,4,3,5,4,2,1],
    line: 'Myrto and Thaleia! The chorus takes up their song. From the upper benches someone calls back the answer.',
    myrto: 'Someone sang my name all the way up from the theatre. I nearly dropped the jar.',
    thaleia: 'Our names in the same breath again. Take this wreath for my sister, will you?',
    damon: 'I kept the scrap. Two names, side by side. My best hand.' },
  patron: { title: 'A paid supper', answer: 'Give the sponsor his dedication.', notes: [1,1,4,5,4,3,2,1],
    line: 'The chorus sings the sponsor’s name over a slower tune. Bread and olives arrive for the singers. No one answers from the benches.',
    myrto: 'They changed our song. I suppose they’ll want me to change the way I walk, too.',
    thaleia: 'He came to buy a victory wreath. I charged him twice.',
    damon: 'One name, then. It barely took a drop of ink.' },
};

export function nextStage(stage, id, played = '', choice) {
  const scene = scenes[stage];
  if (!scene || id !== scene.id || (scene.notes && scene.notes.join('') !== played)) return stage;
  if (id === 'philon') return Object.hasOwn(endings, choice) ? choice : stage;
  return stage + 1;
}

export function restoreStage(value) {
  if (Object.hasOwn(endings, value)) return value;
  return /^[0-3]$/.test(value) ? Number(value) : 0;
}

export function speaker(residents, pos, dir, collision) {
  let best = null, score = -Infinity;
  for (const r of residents.values()) {
    const dx = r.x - pos.x, dz = r.z - pos.z, dy = r.y + r.head - pos.y;
    const d = Math.hypot(dx, dz);
    if (d > 3.85 || d < 0.1 || Math.abs(dy) > 1.5) continue;
    const facing = (dx * dir.x + dz * dir.z + dy * dir.y) / Math.hypot(dx, dz, dy);
    if (facing < 0.72 || facing - 0.07 * d <= score) continue;
    if (collision.raycastCameraArm(pos.x, pos.y, pos.z, r.x, r.y + r.head, r.z, 0.035) < 1) continue;
    best = r;
    score = facing - 0.07 * d;
  }
  return best;
}
