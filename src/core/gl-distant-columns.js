import {box,lathe,MeshBuilder} from '../arch/geom.js';
import {columnInfo,ORDER_DEFAULTS,shaftRadius} from '../arch/orders.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

// Below eighteen pixels from the stylobate to the beam, the shaft spans
// at most 3.3 pixels. Follow the twenty arrises and the original entasis.
// The flutes, annulets and egg-and-dart relief are smaller than a sample.
export function distantHephaisteion(mesh){
  const {height,D,abacus}=columnInfo({height:MONUMENTS_406BCE.hephaisteion.colH});
  const g=mesh.geometry;
  if(g.attributes.aux?.itemSize!==4)return;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  if(Math.abs(min.y)>.001||Math.abs(max.y-height)>.001||Math.abs(max.x-abacus/2)>.001)return;
  const {flutes,taper}=ORDER_DEFAULTS.doric;
  const mb=new MeshBuilder(),shaft=height-.458*D,seat=height-.17*D;
  const radius=t=>shaftRadius(D/2,taper,.012,t);
  lathe(mb,[0,.42,.72,1].map(t=>[radius(t),shaft*t,.12,.12]),flutes,{streak:.65});
  const shaftVertices=mb.count;
  const neck=radius(1),rim=.49*abacus;
  lathe(mb,[
    [neck,shaft,.22],[neck*1.06,seat-.22*D,.14],
    [neck*1.06*.21+rim*.79,seat-.077*D,.05],[rim,seat,0,.5],
  ],flutes,{streak:.3});
  const r=abacus*.5;
  box(mb,[-r,seat,-r],[r,height,r],0,[.05,0,.4,0]);
  const geometry=mb.geometry(),{aux,position}=geometry.attributes;
  for(let i=0;i<shaftVertices;i++)aux.setW(i,1+position.getY(i)/100);
  return {geometry,height};
}
