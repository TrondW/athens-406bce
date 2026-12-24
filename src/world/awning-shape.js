// The measures of the striped awning of the sanctuaries and courts, in its own
// frame: four poles, one sagging cloth, a hem in front. sanctuary-kit.js makes
// it from these; whoever sets a lens or a person beneath it asks here.
export const poles=[-1.6,1.6].flatMap(x=>[-1.15,1.15].map(z=>[x,z,z<0?2.55:2.2]));
export const cloth={w:3.3,d:2.4,hem:.19};
/** Height of the cloth at u, v from 0 to 1 across and from back to front. */
export const sag=(u,v)=>2.55-.35*v-.20*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)-.04*Math.sin(u*Math.PI*3)*v;
