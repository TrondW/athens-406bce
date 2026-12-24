// A sheet of papyrus, and the signs that he draws on it. Two layers of
// strips laid across each other, as the plant was: the fibres are drawn once
// and then used as a pattern.
let sheet=null;
const rnd=s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296);
export function papyrus(){
  if(sheet)return sheet;const n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),r=rnd(406);
  g.fillStyle='#ecdfb9';g.fillRect(0,0,n,n);
  // Strips two fingers wide, each a little darker or lighter.
  for(let i=0;i<9;i++){g.fillStyle=r()>.5?'rgba(255,246,214,.14)':'rgba(130,92,44,.028)';g.fillRect(0,i*n/9+r()*6,n,n/9*.9)}
  for(let i=0;i<8;i++){g.fillStyle=r()>.5?'rgba(255,246,214,.08)':'rgba(130,92,44,.022)';g.fillRect(i*n/8+r()*6,0,n/8*.86,n)}
  for(let k=0;k<620;k++){
    const flat=k%5<3,a=r()*n,b=r()*n,l=40+r()*240,w=(r()-.5)*2.4;g.strokeStyle=r()>.42?`rgba(112,78,36,${(.03+r()*.07).toFixed(3)})`:`rgba(255,248,222,${(.06+r()*.16).toFixed(3)})`;g.lineWidth=.5+r()*.8;
    for(const o of [0,-n]){g.beginPath();if(flat){g.moveTo(a+o,b);g.lineTo(a+o+l,b+w)}else{g.moveTo(b,a+o);g.lineTo(b+w,a+o+l)}g.stroke()}
  }
  return sheet=c;
}
/** One of the five signs, in ink, about 20 pixels wide. */
export function signMark(g,kind,u,v,k=1,ink='#3b2a1c'){
  g.save();g.translate(u,v);g.scale(k,k);g.lineWidth=1.8;g.lineCap=g.lineJoin='round';g.strokeStyle=ink;g.fillStyle=ink;g.beginPath();
  if(kind===0){g.arc(0,0,8,0,7);g.moveTo(-5.6,-5.6);g.lineTo(5.6,5.6);g.moveTo(5.6,-5.6);g.lineTo(-5.6,5.6)}
  else if(kind===1){for(const y of [-5,0,5]){g.moveTo(-9,y);g.quadraticCurveTo(-4.5,y-5,0,y);g.quadraticCurveTo(4.5,y+5,9,y)}}
  else if(kind===2){g.moveTo(0,9);g.lineTo(0,0);g.moveTo(8,-3);g.arc(0,-3,8,0,Math.PI*2)}
  else if(kind===3){g.arc(0,-5,3.6,0,7);g.moveTo(-6.5,9);g.quadraticCurveTo(0,-5,6.5,9)}
  else{g.moveTo(0,-9);g.lineTo(9,7);g.lineTo(-9,7);g.closePath();g.moveTo(0,-3);g.lineTo(0,2);g.moveTo(0,4.4);g.lineTo(0,4.6)}
  g.stroke();g.restore();
}
