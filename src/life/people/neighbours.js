// The forty, joined, with what follows from their entries.
import {west} from './neighbours-west.js';
import {east} from './neighbours-east.js';
export const neighbours=[...west,...east];
export const byId=new Map(neighbours.map(n=>[n.id,n]));
/** Their body's name in the cast: 'p-' keeps it apart from the people of the story. */
export const body=id=>'p-'+id;
export const quarters={ker:'The Kerameikos',ago:'The Agora',mel:'Melite and Koile',pir:'The Piraeus',ili:'The Ilissos'};
/** Which of the three places of the day he is at, or null at night. */
export const anchorAt=(n,h)=>n.at.find(a=>h>=a[0]&&h<a[1])??null;
/** People for a pack: name, what he is called before he is known, what he wears. */
export const people=Object.fromEntries(neighbours.map(n=>[body(n.id),{name:n.name+', '+n.trade,called:n.called,who:n.look}]));
