// Ilissos Temple. Site axis and origin remain from the Athens registry.
// Dinsmoor's table gives 19 ft 6 in by 41 ft 7 in on the top step.
// Shear, Kallikrates pp. 389–392, reports a smaller width from Ross.
// Keep the surviving measured bays, 24-flute order, chamber and pronaos.
// Wall thickness and equal clearance beyond the antae are interpretations.
export const ilissosDimensions={
  W:5.9436,L:12.6746,colH:4.478,D:.543,
  innerWidth:4.678,innerLength:4.681,pronaos:2.977,t:.461,
  middle:1.679,outer:1.730,entablature:1.105,
};

export function ilissosPlan(s){
  const {W,L,D,colH,innerWidth,innerLength,pronaos,t,middle,outer,entablature}=s;
  const ax=outer+middle/2, end=L/2-(W/2-ax);
  const z0=-(innerLength+2*t+pronaos)/2,z1=z0+innerLength+2*t;
  const cw=innerWidth+2*t;
  return {xs:[-ax,-middle/2,middle/2,ax],zP:end,z0,z1,cw,t,frontAntae:pronaos,
    backAntae:0,solidBack:true,returnWidth:.5*D,doorW:Math.min(cw*.36,colH*.42),
    // Miles, Hesperia 49 (1980), fig. 2 K and p. 322. The bed moulding
    // under the geison has depth : height 1 : 1.28. Its absolute size
    // here retains the allotted space above the 47 cm sculptural field.
    cornice:{mitred:true,cymaBed:{height:.19*D,depth:.19*D/1.28},
      hF:.47,hA:.333,hC:entablature-.47-.333-.19*D}};
}

export function ilissosOptions(spec){
  const {W,L,colH,D}=spec;
  return {name:'IlissosTemple',order:'ionic',porch:4,amphi:true,W,L,colH,D,
    plan:ilissosPlan(spec),variant:'pentelic',roofTint:0xd28b62,frieze:'plain',
    tread:.34,stepH:.28,detail:.85};
}
