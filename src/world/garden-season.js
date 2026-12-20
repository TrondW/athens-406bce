// Late-summer colour states for the city's inferred plots. A sheltered
// tuft may still have dry heads. Rich greens on exposed ground require
// both a nearby modelled water source and a favourable tending draw.
const straw=[0xbda860,0xb2a65a,0xaaa358,0x9fa257];
const shelter=[0x65883e,0x729348,0x879d4e,0x999f56];
const tended=[0x6d9a41,0x729347,0x91ae52,0x7a9835];
export const gardenReach=36;

// The distance is a straight-line opportunity for hand carrying, not
// an irrigation radius. These cutoffs are choices for this hypothesis.
export function tendingChance(distance,grade,rise,reach=gardenReach){
  const unit=u=>Math.min(1,Math.max(0,u));
  return .5*unit((reach-distance)/(.75*reach))*
    unit((.16-grade)/.08)*unit((3-Math.abs(rise))/2);
}

export function gardenTone(shade,draw,chance){
  // Reuse the existing single pigment draw for both selection and
  // variation within the selected palette. Preserve all later draws.
  if(shade)return {kind:'shelter',tint:shelter[Math.floor(draw*4)]};
  if(draw<chance)return {kind:'tended',tint:tended[Math.floor(draw/chance*4)]};
  const index=Math.min(3,Math.floor((draw-chance)/(1-chance)*4));
  return {kind:'straw',tint:straw[index]};
}
