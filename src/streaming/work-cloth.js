import {PlaneGeometry} from 'three';

// Local edge is z = 0. Lay the linen flat on the deck, turn it around
// the corner, then let the folds deepen towards the double-turned hem.
export function workCloth(width,depth,drop,seed){
  const cols=36,flat=9,bend=4,fall=15,rows=flat+bend+fall+2;
  const r=.012,arc=Math.PI*r/2,len=depth+arc+drop+.013;
  const g=new PlaneGeometry(1,1,cols,rows);
  const {position:p,uv}=g.attributes;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols-.5,k=j*(cols+1)+i;
    const phase=18*u+seed,edge=.003+.002*Math.cos(phase);
    let x=u*width,y,z,distance;
    if(j<=flat){
      const t=j/flat;
      const ripple=.006*Math.sin(phase)*Math.sin(t*Math.PI)+.003*Math.cos(27*u-6*t);
      y=edge+Math.abs(ripple)*(1-t);
      z=-depth*(1-t);
      x+=.006*Math.sin(Math.PI*t)*Math.cos(4*u+seed);
      distance=depth*t;
    }else if(j<=flat+bend){
      const a=Math.PI/2*(j-flat)/bend;
      y=edge-r*(1-Math.cos(a));
      z=r*Math.sin(a);
      distance=depth+a*r;
    }else{
      const hem=Math.max(0,j-flat-bend-fall);
      const t=Math.min(1,(j-flat-bend)/fall);
      const wave=.021*Math.sin(phase+.35*t)+.009*Math.cos(31*u-seed*.7);
      const length=drop+.018*Math.sin(u*11+seed*1.3)+.01*Math.cos(19*u);
      x*=1+(.022*Math.sin(9*u+seed)-.064)*t;
      y=edge-r-t*length+(hem===2?.009:0);
      z=r+.026*t+wave*t-(hem?.004:0);
      distance=depth+arc+drop*t+(hem===2?.013:hem*.004);
    }
    p.setXYZ(k,x,y,z);
    uv.setXY(k,u+.5,1-distance/len);
  }
  g.computeVertexNormals();
  g.setAttribute('uv1',uv.clone());
  return g;
}
