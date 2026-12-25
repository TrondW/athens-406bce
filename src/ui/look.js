// The colours and letters of look.css, for what is drawn on a canvas. A test keeps the two alike.
export const night='#151b10',olive='#252e1b',oliveUp='#36432a',oliveMid='#5b6d2f',
  silver='#e9edec',silver2='#d3d9d7',silver3='#b9c3bf',steel='#8d9795',white='#f0f3f2',
  pale='#d5dccb',quiet='#b3bfa2',leaf='#a9bd62',copper='#e59b73',gold='#e6bd47',
  ink='#1b2214',soft='#4c574a',leafInk='#4a5b22',copperInk='#8f4322',goldInk='#7a5a0c';
/** Names are cut, the rest is read. */
export const NAME='"Attic 406","Gill Sans",Optima,Candara,sans-serif',GRID='"Stoichedon 406","Attic 406","Gill Sans",sans-serif',
  READ='"GFS Neohellenic",Optima,"Gill Sans","Gill Sans MT",Candara,"Segoe UI",system-ui,sans-serif';
/** A colour with some of it left out: veil(olive,.6). */
export const veil=(c,a)=>c+Math.round(Math.max(0,Math.min(1,a))*255).toString(16).padStart(2,'0');
/** Struck metal across a box, lit from the upper left. */
export function metal(g,x,y,w,h){const m=g.createLinearGradient(x,y,x+w*.6,y+h);m.addColorStop(0,'#fafcfb');m.addColorStop(.36,'#d6dcda');m.addColorStop(.6,'#a5aeac');m.addColorStop(1,'#e4e9e7');return m}
/** A canvas takes our letters only once they are there. The text face lies in parts: Latin, Greek, Greek with accents. */
export const letters=()=>typeof document==='undefined'||!document.fonts?.load?Promise.resolve():Promise.all([`400 20px "Attic 406"`,`600 20px "Attic 406"`,`20px "Stoichedon 406"`,`20px "GFS Neohellenic"`,`italic 20px "GFS Neohellenic"`].map(f=>document.fonts.load(f,'Aα\u1f08'))).catch(()=>{});
/** One leaf of the olive on a canvas, from (x,y) in direction a, length l. */
export function leafAt(g,x,y,a,l,c=leaf){const w=l*.19;g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.28,-w,l*.68,-w*.95,l,0);g.bezierCurveTo(l*.7,w*.8,l*.3,w*.85,0,0);g.fillStyle=c;g.fill();g.restore()}
