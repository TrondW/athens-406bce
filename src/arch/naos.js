// Temple-local metres. The floor at the statue is the upper face of the
// nave slabs. Dimensions follow Stevens, Hesperia 24 (1955), pp. 255–257.
// The course layout and the two intermediate beam levels are conjectural.
export const sanctuary=Object.freeze({
  pavement:.47, ceiling:.47+13.09, lowerTop:6.76, upperFoot:7.41, upperTop:12.61,
  centre:.60, halfWidth:8.065/2, halfDepth:4.10/2, baseHeight:1.437,
  fieldWidth:7.505, fieldHeight:.75, crest:11.544
});
const s=sanctuary;
export const plinthTop=s.pavement+s.baseHeight;
export const plinthFront=s.centre+s.halfDepth;
export const pandoraPosition=[0,s.pavement+.3+.133+s.fieldHeight/2,plinthFront-.28];
