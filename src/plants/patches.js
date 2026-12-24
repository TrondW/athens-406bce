// Smooth value noise in 0–1 for drifts and thickets. No seed state.
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
const value=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
  return (hash(i,j)*(1-f)+hash(i+1,j)*f)*(1-g)+(hash(i,j+1)*(1-f)+hash(i+1,j+1)*f)*g};
export const fbmPatch=(x,z)=>.6*value(x,z)+.28*value(x*2.1+9.7,z*2.1-3.1)+.12*value(x*4.3-5.2,z*4.3+17.3);
