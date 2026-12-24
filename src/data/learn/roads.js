// The five walks of the guide, as he makes them his own. Each ends in
// something one can only do after having understood something at every stop.
// The ends themselves are spots in the district files, with `want` as here.
import {walks} from '../places.js';
const stops=Object.fromEntries(walks.map(w=>[w.id,w.stops.map(s=>s[0])]));
const all=(...ids)=>({known:Object.fromEntries(ids.map(id=>[id,1]))});
export const roads=[
  {id:'great-way',name:'The way the procession goes',line:'From the gate to the rock, as the city walks it every summer.',end:{key:'parthenon/walk-it',where:'He could walk it once more, with his eyes, below the west side of the Parthenon.'},after:'He has walked it twice: once with his feet, and once along the marble.'},
  {id:'agora-morning',name:'A morning round the square',line:'Laws, pictures, water, shoes and dinner.',end:{key:'hephaisteion/name-it',where:'From the stone benches under Hephaistos one sees all of it at once.'},after:'He sat on the hill and could say what every roof was for.'},
  {id:'gates-graves',name:'Past the gates, to the dead',line:'Houses against the wall, two gates, and the road beyond.',end:{key:'demosion-sema/one-name',where:'There is one name that is on no stone. He knows the place for it now.'},after:'One name more, on a sherd, among the names.'},
  {id:'drama',name:'Up to the theatre',line:'Tripods, a roof like a tent, and a hillside with a view.',end:{key:'theatre/speak',where:'He could stand where the actors stand, when nobody is looking.'},after:'He said one line, and the top row heard it.'},
  {id:'piraeus',name:'Down to the ships',line:'Masts, straight streets, sheds, and the hill above them.',end:{key:'mounichia/light',where:'After dark, on Mounichia, a light can be seen a long way out.'},after:'He held up a lamp, in case somebody was still on the way.'},
].map(r=>({...r,stops:stops[r.id],want:all(...stops[r.id])}));
