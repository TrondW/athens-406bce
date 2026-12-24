// The air over Attica. Single scattering through molecules, summer dust and
// ozone, with an isotropic estimate of the light scattered again. The same
// numbers drive the picture of the sky (GLSL) and the colours of the haze,
// the shade and the low sun (JavaScript), so no hour needs its own palette.
// Coefficients after Bruneton & Neyret 2008 and Hillaire 2020, per metre.
const ground=6360e3,top=6440e3;
export const rayleigh=[5.802e-6,13.558e-6,33.1e-6];
// Ozone is doubled. It keeps the zenith blue after sunset, which one bounce alone loses.
export const ozone=[1.3e-6,3.76e-6,.17e-6];
// Late-summer dust and sea salt, a little over the clear continental amount.
export const dust=4.4e-6;
export const sunlight=8.6;
const vivid=1.38;

function depths(h,mu,steps=12){
  // Optical depth of molecules, dust and ozone from height h to space.
  const r=ground+h,b=r*mu,out=b*b-r*r+top*top,through=-b+Math.sqrt(Math.max(0,out));
  if(mu<0&&b*b-r*r+(ground-900)**2>0)return null;
  let a=0,m=0,o=0;
  for(let i=0;i<steps;i++){
    const t=through*((i+.5)/steps)**2,dt=through*(2*i+1)/steps**2;
    const z=Math.max(0,Math.sqrt(r*r+t*t+2*r*t*mu)-ground);
    a+=Math.exp(-z/8000)*dt;m+=Math.exp(-z/1250)*dt;o+=Math.max(0,1-Math.abs(z-25000)/15000)*dt;
  }
  return [a,m,o];
}
export function sunThrough(h,mu){
  const d=depths(h,mu);
  return d?[0,1,2].map(i=>Math.exp(-rayleigh[i]*d[0]-dust*1.11*d[1]-ozone[i]*d[2])):[0,0,0];
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Below the horizon the sun sinks more slowly in the model than in the
// ephemeris. One bounce of light runs out long before real twilight does.
export const modelSun=altitude=>altitude>-1.5?altitude:-1.5+(altitude+1.5)*.26;
// Dust near a low sun, for the broad gold round the setting disc.
const glow=y=>1+1.1*Math.max(0,1-Math.max(0,y)/.34);
export function skyColour(ray,sun,steps=24){
  const r=ground+30,b=r*ray[1],far=-b+Math.sqrt(b*b-r*r+top*top);
  const nu=dot(ray,sun),phaseR=.0596831*(1+nu*nu),g=.76;
  const phaseM=glow(sun[1])*.1193662*(1-g*g)*(1+nu*nu)/((2+g*g)*Math.pow(1+g*g-2*g*nu,1.5));
  const sum=[0,0,0],tau=[0,0,0];
  for(let i=0;i<steps;i++){
    const t=far*((i+.5)/steps)**2,dt=far*(2*i+1)/steps**2;
    const p=[ray[0]*t,r+ray[1]*t,ray[2]*t],R=Math.hypot(...p),z=Math.max(0,R-ground);
    const a=Math.exp(-z/8000),m=Math.exp(-z/1250),o=Math.max(0,1-Math.abs(z-25000)/15000);
    const mu=dot(p,sun)/R,direct=sunThrough(z,mu),again=sunThrough(z+24000,mu+.05);
    for(let c=0;c<3;c++){
      const step=(rayleigh[c]*a+dust*1.11*m+ozone[c]*o)*dt,seen=Math.exp(-tau[c]-.5*step);
      sum[c]+=seen*dt*((rayleigh[c]*a*phaseR+dust*m*phaseM)*direct[c]+(rayleigh[c]*a+dust*m)*.0796*.8*again[c]);
      tau[c]+=step;
    }
  }
  // Film stock was richer than the eye's daylight. The gain is artistic.
  const l=luma(sum);
  return sum.map(v=>Math.max(0,l+(v-l)*vivid)*sunlight);
}
export const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];

// The eye opens as the light goes. Relative brightness kept for the picture
// at each solar height, from noon to the last of astronomical twilight.
const view=[[-18,0],[-12,.008],[-8,.032],[-5,.085],[-2,.20],[1,.33],[5,.46],[10,.60],[20,.80],[35,1]];
export function brightness(altitude){
  if(altitude<=view[0][0])return 0;
  for(let i=1;i<view.length;i++)if(altitude<=view[i][0]){
    const [a,x]=view[i-1],[b,y]=view[i],t=(altitude-a)/(b-a);
    return x+(y-x)*t;
  }
  return 1;
}

const cache=new Map();
// Everything the light rig needs for one height of the sun.
export function airState(altitudeDeg){
  const key=Math.round(altitudeDeg*20)/20;
  if(cache.has(key))return cache.get(key);
  const e=modelSun(key)*Math.PI/180,sun=[Math.cos(e),Math.sin(e),0];
  const at=(az,el)=>{const a=az*Math.PI/180,q=el*Math.PI/180;return skyColour([Math.cos(q)*Math.cos(a),Math.sin(q),Math.cos(q)*Math.sin(a)],sun)};
  const toward=at(12,2.2),side=at(90,2.2),away=at(180,2.2),zenith=at(90,80),mid=[at(60,35),at(120,35),at(180,35)];
  const mean=luma(zenith)*.25+mid.reduce((s,c)=>s+luma(c)*.25,0);
  // Noon's mean, so a gain of one leaves the physical day unchanged.
  const gain=mean>1e-9?brightness(key)*.235/mean:0;
  const times=c=>c.map(v=>v*gain);
  const state={gain,toward:times(toward),side:times(side),away:times(away),zenith:times(zenith),
    fill:times([0,1,2].map(i=>.25*zenith[i]+.25*(mid[0][i]+mid[1][i]+mid[2][i]))),
    sun:sunThrough(120,Math.sin(e)),cloud:sunThrough(2000,Math.sin(e)+.02)};
  if(cache.size>400)cache.clear();
  cache.set(key,state);
  return state;
}

export const airGLSL=/* glsl */`
  const float aaGround=6360e3,aaTop=6440e3;
  const vec3 aaRayleigh=vec3(${rayleigh.join(',')}),aaOzone=vec3(${ozone.join(',')});
  const float aaDust=${dust};
  vec3 aaSun(float h,float mu){
    float r=aaGround+h,b=r*mu;
    if(mu<0.&&r*sqrt(max(0.,1.-mu*mu))<aaGround-900.)return vec3(0.);
    // (top-r)(top+r) keeps the precision that r*r would lose.
    float through=-b+sqrt(max(0.,b*b+(aaTop-r)*(aaTop+r)));
    vec3 d=vec3(0.);
    for(int i=0;i<12;i++){
      float k=(float(i)+.5)/12.,t=through*k*k,dt=through*(2.*float(i)+1.)/144.;
      float q=2.*r*t*mu+t*t,z=max(0.,h+q/(r+sqrt(r*r+q)));
      d+=dt*vec3(exp(-z/8000.),exp(-z/1250.),max(0.,1.-abs(z-25000.)/15000.));
    }
    return exp(-aaRayleigh*d.x-aaDust*1.11*d.y-aaOzone*d.z);
  }
  vec3 aaSky(vec3 ray,vec3 sun){
    float h0=30.,r=aaGround+h0,b=r*ray.y;
    float far=-b+sqrt(b*b+(aaTop-r)*(aaTop+r));
    float nu=dot(ray,sun),phaseR=.0596831*(1.+nu*nu);
    float phaseM=(1.+1.1*max(0.,1.-max(0.,sun.y)/.34))*.1193662*.4224*(1.+nu*nu)/(2.5776*pow(1.5776-1.52*nu,1.5));
    vec3 sum=vec3(0.),tau=vec3(0.);
    for(int i=0;i<24;i++){
      float k=(float(i)+.5)/24.,t=far*k*k,dt=far*(2.*float(i)+1.)/576.;
      float q=2.*r*t*ray.y+t*t,z=max(0.,h0+q/(r+sqrt(r*r+q)));
      float mu=(r*sun.y+t*nu)/(aaGround+z);
      float a=exp(-z/8000.),m=exp(-z/1250.),o=max(0.,1.-abs(z-25000.)/15000.);
      vec3 step=(aaRayleigh*a+aaDust*1.11*m+aaOzone*o)*dt;
      sum+=exp(-tau-.5*step)*dt*((aaRayleigh*a*phaseR+aaDust*m*phaseM)*aaSun(z,mu)+
        (aaRayleigh*a+aaDust*m)*.0637*aaSun(z+24000.,mu+.05));
      tau+=step;
    }
    return max(vec3(0.),mix(vec3(dot(sum,vec3(.2126,.7152,.0722))),sum,${vivid}))*${sunlight.toFixed(2)};
  }
`;
