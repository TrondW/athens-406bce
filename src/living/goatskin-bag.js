// The rower's bag: one shape for the man who wears it (game/hero-body.js), for
// the boy who runs off with it (folk-props.js) and for the ground between them.
// Hung from its mouth at 0; metres.
import * as T from 'three';

export function goatskinBag(){
  // A goatskin pouch: gathered mouth, soft bottom, a flap with a bone toggle.
  const rows=22,cols=36,P=[],I=[];
  for(let j=0;j<=rows;j++){
    const t=j/rows,y=-.012-.185*t,round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(t-.52)/.48),2.6))),neck=.62+.38*Math.min(1,t/.30)**.7;
    for(let i=0;i<cols;i++){
      const a=i/cols*Math.PI*2,pleat=1+.045*(1-Math.min(1,t/.45))*Math.sin(a*13),sag=1+.10*t,w=.084*neck*round*pleat*sag,d=.034*(.7+.6*t)*round*pleat;
      // What is in it shows: the foot of a cup, a scraper on edge, two small hard things.
      const X=Math.cos(a)*.079,lump=(x,h,r,k)=>k*Math.exp(-(((X-x)**2+(y-h)**2)/(r*r))),out=lump(.020,-.150,.034,.013)+lump(-.040,-.125,.013,.008)+lump(-.026,-.172,.012,.008);
      P.push(w*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.82,y,(d+(Math.sin(a)>0?out:out*.4)*round)*Math.sin(a));
      if(j<rows){const p=j*cols+i,q=j*cols+(i+1)%cols;I.push(p,q,p+cols,q,q+cols,p+cols)}
    }
  }
  const pouch=new T.BufferGeometry();pouch.setIndex(I);pouch.setAttribute('position',new T.Float32BufferAttribute(P,3));
  // The flap falls over the front third.
  const F=[],FI=[],fr=10,fc=16;
  for(let j=0;j<=fr;j++)for(let i=0;i<=fc;i++){
    const u=i/fc*2-1,t=j/fr,w=.074*(1-.42*t*t*Math.abs(u)),drop=t*.118*(1-.22*u*u);
    F.push(u*w,-.004-Math.max(0,drop-.018),-.022+Math.min(1,drop/.020)*(.052+.016*Math.sin(Math.min(1,drop/.11)*2.2))*(1-.30*u*u)+.004);
    if(j<fr&&i<fc){const p=j*(fc+1)+i;FI.push(p,p+fc+1,p+1,p+1,p+fc+1,p+fc+2)}
  }
  const flap=new T.BufferGeometry();flap.setIndex(FI);flap.setAttribute('position',new T.Float32BufferAttribute(F,3));
  for(const q of [pouch,flap])q.computeVertexNormals();
  return {pouch,flap};
}
