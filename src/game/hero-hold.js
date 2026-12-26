// The things he holds, as the hand feels them: how far any point is from the surface, m. Seen from the palm:
// x to the thumb, y out of the palm, z along the fingers, 0 where pose.hold(side, , .002) is; his skin there is at y = -.002.
// hero-props.js draws them to the same measures; tools/hero-pinch.mjs bends the fingers round them.
//   from: the hand it begins with; touch: which fingers are to lie on it, thumb first
//   pinch: held between the pads of the thumb and these fingers, half: half as thick as it is
const {hypot,max}=Math;
export const LOAF={r:.070,half:.024,at:[-.004,.0225,.050]},BUNDLE={r:[.064,.040,.058],at:[0,.036,.030]};
export const CUP={foot:-.030,rim:.054,at:[0,.0435,.004],outline:[[-.030,.027],[-.024,.031],[.000,.042],[.030,.0475],[.054,.049]]};
export const FLASK={at:[0,.034,.004],outline:[[-.072,.026],[-.050,.034],[-.005,.036],[.018,.028],[.030,.011],[.066,.010]]};
const wide=(o,x)=>{if(x<=o[0][0])return o[0][1];for(let i=1;i<o.length;i++)if(x<o[i][0]){const [a,A]=o[i-1],[b,B]=o[i];return A+(B-A)*(x-a)/(b-a)}return o.at(-1)[1]};
/** A cup stands across the fingers aslant, or the elbow would have to be as high as the mouth: so far its axis leans from the thumb to the finger tips. */
export const LEANS=.78;const cl=Math.cos(LEANS),sl=Math.sin(LEANS);
// Turned on a wheel.
const turned=({at,outline:o})=>([x,y,z])=>{const X=x-at[0],Z=z-at[2],h=X*cl+Z*sl,r=hypot(y-at[1],Z*cl-X*sl),over=max(o[0][0]-h,h-o.at(-1)[0]),side=(r-wide(o,h))*.95;return over>0?(side>0?hypot(side,over):over):max(side,over)};
export const THINGS={
  // From below: the crust lies on the palm and the fingers, the thumb over its edge.
  loaf:{from:['open','slack',.6],set:{16:34,17:52,18:30,19:10,20:16},touch:[2,1,1,1,1],far:([x,y,z])=>{const q=max(hypot(x-LOAF.at[0],z-LOAF.at[2])-(LOAF.r-LOAF.half),0);return hypot(q,y-LOAF.at[1])-LOAF.half}},
  bundle:{from:['slack','hollow',.4],set:{16:46,17:30},touch:[1,1,1,1,1],spread:true,far:([x,y,z])=>{const [a,b,c]=BUNDLE.r,p=[x-BUNDLE.at[0],y-BUNDLE.at[1],z-BUNDLE.at[2]],k=hypot(p[0]/a,p[1]/b,p[2]/c),g=hypot(p[0]/a/a,p[1]/b/b,p[2]/c/c)||1e-6;return k*(k-1)/g}},
  cup:{from:['hollow'],touch:[1,1,1,1,.6],far:turned(CUP)},
  flask:{from:['hollow'],touch:[1,1,1,1,1],far:turned(FLASK)},
  coin:{from:['pinch'],pinch:[1],half:.0014},
  bite:{from:['pinch'],pinch:[1,2],half:.0095},
  bit:{from:['pinch'],pinch:[1,2],half:.0065},
  sherd:{from:['pinch'],pinch:[1,2],half:.0033},
};
/** Where on its last bone a finger touches, and how thick the flesh is there, thumb first (as in living/hands.js). */
export const PADS=[.72,.66,.66,.66,.66],pads=[[.0105,.0095,.0085],[.0088,.0078,.0068],[.0090,.0080,.0070],[.0086,.0075,.0066],[.0076,.0066,.0058]];
/** From the wrist's axes into those of the palm. hand: pose.Lhand or Rhand. */
export function frame(hand){
  const z=hand.along,y=hand.palm.clone().addScaledVector(z,-hand.palm.dot(z)).normalize(),x=y.clone().cross(z).multiplyScalar(hand.across.dot(y.clone().cross(z))<0?-1:1),o=hand.knuckle.clone().multiplyScalar(.86).addScaledVector(hand.palm,.0165);
  return p=>{const a=p[0]-o.x,b=p[1]-o.y,c=p[2]-o.z;return [a*x.x+b*x.y+c*x.z,a*y.x+b*y.y+c*y.z,a*z.x+b*z.y+c*z.z]};
}

