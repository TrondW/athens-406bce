// The city's stamp on its measures: an owl in a round seal, pressed into the
// wet clay (Agora X). Built with the tools of sanctuary-surface.js.
// `r`: radius of the seal; `out`: the way it faces, about the upright axis.
import {TorusGeometry} from 'three';

export function owlSeal(k,[x,y,z],r,out,clay,dark){
  const c=Math.cos(out),s=Math.sin(out),at=(u,v,w)=>[x+(u*c+w*s)*r,y+v*r,z+(-u*s+w*c)*r];
  const egg=(u,v,w,sx,sy,sz,col,turn=0)=>k.ball(r,col,at(u,v,w),[sx,sy,sz],[0,out,turn],2);
  k.add(new TorusGeometry(r*.94,r*.10,6,22),clay,[x,y,z],[0,out,0]);
  egg(.02,-.10,.02,.30,.52,.13,clay,.30);egg(.10,.44,.05,.29,.26,.15,clay);egg(-.24,-.42,.02,.10,.34,.08,clay,-.55);
  for(const e of [-1,1]){egg(.10+e*.125,.47,.17,.085,.085,.05,dark);egg(.10+e*.09,-.70,.03,.05,.16,.06,clay)}
  egg(.10,.36,.20,.03,.07,.05,dark);
  for(const [u,v,a] of [[-.55,.52,.7],[-.42,.36,.2],[-.64,.34,1.2]])egg(u,v,.03,.05,.16,.04,clay,a);
}
