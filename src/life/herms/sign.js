// The sign of a herm on the map: the squared stone, the head with its beard,
// a foot. In ink; the chosen one is filled. A place he has only heard of is
// drawn in broken strokes.
export function hermSign(g,u,v,{on=false,told=false,k=1,ink='#3b2a1c',fill='#b4492f',paper='#fffaf0'}={}){
  g.save();g.translate(u,v);g.scale(k,k);g.lineJoin=g.lineCap='round';
  g.beginPath();g.moveTo(-4,-2);g.lineTo(-5,10);g.lineTo(5,10);g.lineTo(4,-2);g.closePath();
  g.moveTo(4.6,-7);g.arc(0,-7,4.6,0,Math.PI);g.quadraticCurveTo(-5,-12.6,0,-12.6);g.quadraticCurveTo(5,-12.6,4.6,-7);
  g.moveTo(-7.5,11.6);g.lineTo(7.5,11.6);
  if(told){g.setLineDash([2.2,2.6]);g.globalAlpha=.85}
  else{g.lineWidth=5;g.strokeStyle='#fff8e6';g.stroke();g.fillStyle=on?fill:paper;g.fill()}
  g.lineWidth=1.7;g.strokeStyle=ink;g.stroke();
  if(!told){g.beginPath();g.moveTo(-6.6,1.6);g.lineTo(6.6,1.6);g.stroke()}
  g.restore();
}
/** Somebody small who goes along the line. */
export function walkerSign(g,u,v,t,{left=false,red='#b4492f',rides=false}={}){
  const a=Math.sin(t*9)*3.4;g.save();g.translate(u,v);g.scale(left?-1.25:1.25,1.25);g.lineCap=g.lineJoin='round';
  for(const [w,c] of [[6,'#fff8e6'],[2.4,red]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();
    g.moveTo(0,-9);g.lineTo(0,-2);g.lineTo(a,6);g.moveTo(0,-2);g.lineTo(-a,6);g.moveTo(0,-7.5);g.lineTo(-a*.8,-3.4);g.moveTo(0,-7.5);g.lineTo(a*.8,-3.4);
    if(rides){g.moveTo(-9,0);g.quadraticCurveTo(0,3,8,-1);g.lineTo(11,-6);g.moveTo(-8,0);g.lineTo(-8-a*.6,8);g.moveTo(7,0);g.lineTo(7+a*.6,8)}
    g.stroke();g.beginPath();g.arc(0,-12.4,2.7,0,7);g.stroke();g.fillStyle=red;if(c===red)g.fill()}
  g.restore();
}
