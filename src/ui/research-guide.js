// The historical reference and the walkable model can be hundreds of
// metres apart. Select the target before describing its source or phase.
export function guideTarget(message,survey){
  const {type,name,id,reference,point,basis,fit,uncertainty,viewpoint}=message??{};
  const valid=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<20000);
  if(type!=='athens-pin'||typeof id!=='string'||typeof name!=='string'||typeof basis!=='string'||
     !valid(reference)||!valid(point))return null;
  const [x,z]=survey&&id.startsWith('circuit-')?reference:point;
  const offset=Math.hypot(x-reference[0],z-reference[1]);
  if(!['uncertain','compatible','excluded','reference'].includes(fit))return null;
  const status=fit==='excluded'?'Outside 406 BCE · ':fit==='uncertain'?'Date uncertain · ':'';
  const target=viewpoint?'Shore viewpoint':'Model location';
  const radius=uncertainty>0?' ('+uncertainty+' m search radius)':'';
  const source=offset>.01?target+' · '+offset.toFixed(1)+' m from '+basis.toLowerCase():basis;
  return {name,id,x,z,basis:status+source+radius};
}

