// The road, yards and buildings are reconstructed. Keep the seeded
// reservation for each original lot, then fit the hillside entrances to
// the street. Moving a reservation earlier changes every subsequent lot.
// Each key identifies the archetype and rounded original lot centre.
// Values give the new centre, plan scales and quarter turns from the
// street tangent. An omitted value preserves the seeded dimension.
const plots=new Map([
  ['15:-286:-613',[-284.1,-614.6,.90,.97,2]],
  ['12:-279:-595',[-278.6,-591.7,1.04,.84,0]],
  ['7:-268:-607',[-267.1,-611.1,1.12,.94,0]],
  ['4:-242:-607',[-234.5,-605.5,.81,.8,-1]],
  ['17:-233:-588',[-233.5,-587.95,.98,.97,-1]],
  ['11:-220:-589',[-218.64,-587.02]],
  ['4:-184:-586',[-186.22,-584.71,null,.64,0]],
  ['15:-173:-586',[-171.70,-581.56,null,.86,0]],
  ['12:-111:-591',[-127,-578.44,.75,.75,-1]],
  ['6:-111:-577',[-111.5,-577.48,.75,.71,0]],
  // The courtyard previously occupied the street and two smaller
  // houses behind it. The nearest open plot lies across from the shops.
  ['9:-77:-589',[-122.5,-596.69,.75,.75,-1]],
  ['7:-60:-587',[-57,-587.14,.8,.8,-1]],
]);

export function skambonidaiPlot(type,x,z,roadAngle){
  if(x<-287||x>-58||z<-615||z>-574)return;
  const plot=plots.get(type+':'+Math.round(x)+':'+Math.round(z));
  if(!plot)return;
  const [east,south,scaleX,scaleZ,turn]=plot;
  return {x:east,z:south,scaleX,scaleZ,rotY:turn===undefined?null:roadAngle+turn*Math.PI/2};
}
