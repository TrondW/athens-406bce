// The hungry winter before his door: the one jar with all of them round it,
// and the two benches on which they eat what he has given them. Outside,
// because inside there is no light to count by.
import {round} from './round.js';
/** The jar, against the wall between his door and the vine. */
export const jar={at:[2.05,.46],r:.35,h:.94};
const look=[2.05,.46];
export const looking=round({
  seats:{lykos:[1.20,.55,...look,'idle'],mikon:[1.42,1.10,...look,'idle'],myrto:[2.05,1.36,...look,'idle'],'g-ampelis':[2.66,1.14,...look,'idle'],'g-phanes':[2.95,.50,...look,'idle'],friend:[3.38,1.18,...look,'idle']},
  // From above, over all their heads; and from the lane, with the door.
  wide:{wide:[1.55,2.35,2.75,2.10,.55,.85,48],two:[.15,2.05,1.75,1.95,.70,1.02,44]},
  faces:{lykos:[2.25,.62,.02,38],mikon:[2.20,.35,.16,38],myrto:[1.72,.22,.02,36],'g-ampelis':[1.95,.22,.02,36],'g-phanes':[1.85,.75,.02,36],friend:[2.10,.55,-.02,34]},
  alias:{over:'two'},
});
/** Two benches with a way between them for the knees. */
export const benches=[[[-.95,.46],[-2.3,.46]],[[-.72,1.72],[-2.62,1.72]]];
const lap=(u,v)=>[u,v,.60];
export const eating=round({
  seats:{lykos:[-1.30,.50,-1.32,3,'sit'],mikon:[-1.92,.50,-1.9,3,'sit'],myrto:[-1.05,1.68,-1.1,0,'sit'],friend:[-2.30,1.68,-2.25,0,'sit'],'g-ampelis':[-2.88,1.20,-1.6,1.1,'idle'],'g-phanes':[-2.95,.52,-1.6,.9,'squat']},
  later:{'g-ampelis':[-1.65,1.68,-1.65,0,'sit']},
  // From the door along both benches; and over Lykos' shoulder at those who sit opposite.
  wide:{wide:[.50,1.14,1.72,-1.95,1.08,.72,54],two:[.50,1.14,1.72,-1.95,1.08,.72,54],row:[-1.60,.20,1.62,-1.66,1.68,.88,56]},
  faces:{lykos:[-.72,1.18,.04,38],mikon:[-1.42,1.18,.10,40],myrto:[-.62,.82,.04,38],'g-ampelis':[-1.75,1.08,0,34],'g-phanes':[-1.75,1.08,0,34],friend:[-1.62,.98,.04,38]},
  alias:{over:'wide'},
});
/** A bowl on every pair of knees. */
export const bowls=[lap(-1.30,.84),lap(-1.92,.80),lap(-1.05,1.34),lap(-2.30,1.34)];
/** Hers, once she sits down with the others. */
export const hers=lap(-1.65,1.34);
