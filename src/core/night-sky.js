// The stars as they stood over Athens in 406 BC. Positions are J2000 right
// ascension and declination (Yale Bright Star Catalogue, rounded) and the
// rotation includes 24 centuries of precession, so the pole lies between
// Kochab and Thuban, not at Polaris. Proper motion is ignored.
import * as T from 'three';
import * as Astronomy from 'astronomy-engine';
import {makeAthensTime} from '../geo/ephemeris.js';
import {ATHENS_ORIGIN} from '../geo/enu.js';

// hours, degrees, visual magnitude, B-V colour
const catalogue=[
6.752,-16.72,-1.46,0, 6.399,-52.70,-.74,.15, 14.261,19.18,-.05,1.23, 18.616,38.78,.03,0, 5.278,46.0,.08,.8,
5.242,-8.20,.13,-.03, 7.655,5.22,.34,.42, 5.919,7.41,.5,1.85, 19.846,8.87,.77,.22, 4.599,16.51,.86,1.54,
16.490,-26.43,.96,1.83, 13.420,-11.16,.97,-.23, 7.755,28.03,1.14,1.0, 22.961,-29.62,1.16,.09, 20.690,45.28,1.25,.09,
10.139,11.97,1.4,-.11, 6.977,-28.97,1.5,-.21, 7.577,31.89,1.58,.03, 17.560,-37.10,1.62,-.22, 5.419,6.35,1.64,-.22,
5.438,28.61,1.65,-.13, 5.604,-1.20,1.69,-.18, 5.679,-1.94,1.77,-.21, 12.900,55.96,1.77,-.02, 11.062,61.75,1.79,1.07,
3.405,49.86,1.8,.48, 13.792,49.31,1.86,-.19, 7.140,-26.39,1.84,.68, 18.403,-34.38,1.85,-.03, 5.992,44.95,1.9,.03,
17.622,-43.0,1.87,.4, 6.629,16.4,1.92,0, 6.378,-17.96,1.98,-.23, 9.460,-8.66,1.98,1.44, 2.120,23.46,2.0,1.15,
.726,-17.99,2.02,1.02, 18.921,-26.30,2.02,-.22, .140,29.09,2.06,-.11, 1.162,35.62,2.06,1.58, 5.796,-9.67,2.06,-.17,
14.845,74.16,2.08,1.47, 17.582,12.56,2.08,.15, 3.136,40.96,2.12,-.05, 11.818,14.57,2.14,.09, .945,60.72,2.47,-.15,
20.370,40.26,2.2,.68, 15.578,26.71,2.23,-.02, 5.533,-.30,2.23,-.22, .675,56.54,2.23,1.17, 17.943,51.49,2.23,1.52,
.153,59.15,2.27,.34, 2.065,42.33,2.26,1.37, 13.399,54.93,2.27,.02, 16.836,-34.29,2.29,1.15, 16.005,-22.62,2.32,-.12,
11.031,56.38,2.37,-.02, 14.750,27.07,2.37,.97, 21.736,9.88,2.39,1.53, 17.708,-39.03,2.41,-.22, 23.063,28.08,2.42,1.67,
11.897,53.69,2.44,0, 17.173,-15.72,2.43,.06, 7.402,-29.30,2.45,-.08, 23.079,15.21,2.49,-.04, 20.770,33.97,2.46,1.03,
3.038,4.09,2.53,1.64, 16.620,-10.57,2.56,.02, 11.235,20.52,2.56,.12, 16.091,-19.81,2.62,-.07, 15.283,-9.38,2.61,-.11,
14.848,-16.04,2.75,.15, 1.911,20.81,2.64,.13, 5.995,37.21,2.62,-.08, 15.738,6.43,2.65,1.17, 1.430,60.24,2.68,.13,
12.573,-23.40,2.65,.89, 18.350,-29.83,2.70,1.38, 13.911,18.40,2.68,.58, 19.771,10.61,2.72,1.52, 17.507,52.30,2.79,.98,
16.239,-3.69,2.74,1.58, 12.694,-1.45,2.74,.36, 5.590,-5.91,2.77,-.24, 16.503,21.49,2.77,.94, 12.263,-17.54,2.59,-.11,
16.688,31.60,2.81,.65, 18.466,-25.42,2.81,1.04, .221,15.18,2.83,-.23, 3.902,31.88,2.85,.12, 3.964,40.01,2.89,-.18,
19.750,45.13,2.87,-.03, 3.791,24.11,2.87,-.09, 13.036,10.96,2.83,.94, 12.934,38.32,2.90,-.12, 22.097,-.32,2.96,.98,
3.080,53.51,2.93,.7, 6.383,22.51,2.88,1.64, 16.353,-25.59,2.89,.13, 21.526,-5.57,2.91,.83, 19.049,-29.88,2.60,.08,
18.097,-30.42,2.99,1.0, 5.627,21.14,3.0,-.19, 15.345,71.83,3.05,.05, 9.764,23.77,2.98,.8, 1.906,63.67,3.38,-.15,
12.257,57.03,3.31,.08, 19.512,27.96,3.08,1.13, 18.835,33.36,3.45,0, 18.982,32.69,3.24,-.05, 5.586,9.93,3.54,-.18,
4.476,15.96,3.4,.18, 4.330,15.63,3.65,.99, 4.382,17.54,3.76,.98, 4.477,19.18,3.53,1.01, 3.748,24.12,3.7,-.11,
3.763,24.37,3.87,-.07, 3.819,24.05,3.63,-.09, 3.773,23.95,4.18,-.06, 3.755,24.47,4.3,-.11, 10.333,19.84,2.28,1.15,
10.278,23.42,3.44,.31, 9.879,26.01,3.88,1.22, 10.122,16.76,3.49,-.03, 14.073,64.38,3.65,-.05, 12.558,69.79,3.89,-.13,
15.549,29.11,3.68,-.13, 15.712,26.30,3.84,0, 15.960,26.88,4.15,1.23, 15.827,26.07,4.63,.8, 17.250,24.84,3.14,.08,
17.251,36.81,3.16,1.44, 16.715,38.92,3.53,.92, 15.032,40.39,3.5,.97, 14.535,38.31,3.03,.19, 15.258,33.31,3.47,.95,
19.103,13.86,2.99,.01, 19.922,1.01,3.87,.6, 19.425,3.11,3.36,.32, 20.189,-.82,3.24,-.07, 20.350,-14.78,3.08,.79,
21.784,-16.13,2.87,.29, 18.229,-21.06,3.86,.2, 17.793,-40.13,3.03,.51, 17.202,-43.24,3.33,.41, 16.864,-38.05,3.08,-.2,
16.598,-28.22,2.82,-.25, 17.512,-37.30,2.69,-.22, 2.834,55.90,3.76,1.68, 3.715,47.79,3.01,-.13, 3.754,42.58,3.77,.42,
.655,33.72,4.36,-.14, .656,30.86,3.27,1.28, 5.856,20.28,4.4,.59, 22.691,10.83,3.4,-.09, 22.717,30.22,2.94,.86,
];

const colour=b=>b<0?[.72,.82,1]:b<.4?[.90,.94,1]:b<.9?[1,.96,.86]:b<1.4?[1,.84,.62]:[1,.70,.46];

// World axes: x east, y up, z south. The library's horizon frame: north, west, up.
export function starFrame(dateSpec){
  const observer=new Astronomy.Observer(ATHENS_ORIGIN.lat,ATHENS_ORIGIN.lon,156);
  const time=makeAthensTime(dateSpec);
  const turn=(rotation,x,y,z)=>{const v=Astronomy.RotateVector(rotation,new Astronomy.Vector(x,y,z,time));return [v.x,v.y,v.z]};
  const down=Astronomy.Rotation_HOR_EQJ(time,observer),milky=Astronomy.CombineRotation(down,Astronomy.Rotation_EQJ_GAL());
  const basis=r=>[turn(r,0,-1,0),turn(r,0,0,1),turn(r,-1,0,0)];
  const matrix=r=>{const [x,y,z]=basis(r);return new T.Matrix3().set(x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2])};
  return {equator:matrix(down),galaxy:matrix(milky)};
}

export function createStars(uniforms){
  const n=catalogue.length/4,position=new Float32Array(3*n),tint=new Float32Array(3*n),size=new Float32Array(n);
  for(let i=0;i<n;i++){
    const [h,d,m,b]=catalogue.slice(4*i,4*i+4),a=h*Math.PI/12,e=d*Math.PI/180;
    position.set([Math.cos(e)*Math.cos(a),Math.cos(e)*Math.sin(a),Math.sin(e)],3*i);
    tint.set(colour(b),3*i);size[i]=m;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(position,3));
  g.setAttribute('tint',new T.BufferAttribute(tint,3));
  g.setAttribute('mag',new T.BufferAttribute(size,1));
  const material=new T.ShaderMaterial({name:'Attica · stars',transparent:true,depthWrite:false,depthTest:true,
    toneMapped:false,blending:T.AdditiveBlending,
    uniforms:{starTurn:uniforms.starTurn,starlight:uniforms.starlight,twinkle:uniforms.twinkle,
      plate:uniforms.plate,plateBlend:uniforms.plateBlend,hasPlate:uniforms.hasPlate,scale:{value:1}},
    vertexShader:/* glsl */`
      attribute vec3 tint;attribute float mag;
      uniform mat3 starTurn;uniform float starlight,twinkle,scale;
      uniform highp sampler2DArray plate;uniform vec4 plateBlend;uniform bool hasPlate;
      varying vec3 light;
      vec2 at(vec3 d){float t=asin(clamp(d.y,0.,1.))*.63661977,r=1.-t*(1.35-.35*t);return .5+.497*r*normalize(d.xz);}
      void main(){
        // The frame is orthonormal, so the transpose brings stars to earth.
        vec3 d=position*starTurn;
        float open=hasPlate?textureLod(plate,vec3(at(d),plateBlend.x),0.).a:1.;
        float power=pow(2.512,1.6-mag);
        float flutter=1.+.30*sin(twinkle*(7.+3.*fract(mag*17.3))+position.x*431.)*exp(-3.2*max(0.,d.y));
        float air=exp(-.16/max(.045,d.y));
        light=tint*starlight*open*open*flutter*air*min(7.,1.1*power+.30);
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*d*1000.,1.);
        gl_Position=vec4(clip.xy,clip.w*.9999995,clip.w);
        gl_PointSize=scale*clamp(2.3+1.25*(2.-mag)*.55,2.0,5.2);
        if(d.y<.004||starlight<=0.)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:/* glsl */`
      varying vec3 light;
      void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(light*exp(-4.2*r*r)*(1.-smoothstep(.8,1.,r)),1.);}`});
  const points=new T.Points(g,material);
  points.name='Attica · stars';points.frustumCulled=false;points.renderOrder=10001;points.raycast=()=>{};points.visible=false;
  return {points,count:n,dispose(){g.dispose();material.dispose()}};
}
