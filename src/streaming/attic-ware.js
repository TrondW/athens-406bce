import {LatheGeometry, SplineCurve, TorusGeometry, Vector2} from 'three';

// Each profile follows the foot and shoulder, turns over the lip, then
// descends inside the pot. Retain the painted bands on the outside only.
const profiles={
  amphora:{
    outer:[[.088,0],[.095,.03],[.068,.07],[.142,.21],[.175,.34],[.155,.43],
      [.078,.49],[.074,.57],[.106,.61],[.098,.62],[.068,.59]],
    inner:[[.061,.567],[.065,.486],[.136,.422],[.157,.34],[.124,.21],[.053,.094],[0,.094]],
    rows:20,segments:20,
  },
  transport:{
    outer:[[.035,0],[.085,.14],[.165,.36],[.172,.54],[.125,.64],[.068,.70],
      [.066,.80],[.092,.83],[.06,.82]],
    inner:[[.053,.794],[.055,.692],[.112,.622],[.15,.54],[.141,.36],[.064,.14],[0,.095]],
    rows:18,segments:18,
  },
  krater:{
    outer:[[.115,0],[.12,.035],[.072,.08],[.082,.12],[.175,.22],[.195,.34],
      [.215,.42],[.238,.455],[.218,.46],[.185,.42],[.145,.26]],
    inner:[[.122,.216],[.08,.175],[.039,.159],[0,.159]],
    rows:20,segments:28,
  },
  oinochoe:{
    outer:[[.062,0],[.068,.025],[.105,.13],[.108,.20],[.062,.26],[.056,.31],
      [.076,.34],[.052,.33]],
    inner:[[.046,.308],[.05,.257],[.093,.194],[.091,.13],[.055,.039],[0,.039]],
    rows:16,segments:24,
  },
  hydria:{
    outer:[[.075,0],[.082,.03],[.155,.20],[.172,.30],[.132,.35],[.068,.38],
      [.064,.44],[.098,.475],[.065,.465]],
    inner:[[.054,.438],[.055,.37],[.123,.337],[.155,.29],[.136,.20],[.066,.052],[0,.052]],
    rows:20,segments:22,
  },
  kylix:{
    // The exact radius at y = .100 seats the wine meniscus.
    outer:[[.044,0],[.046,.005],[.043,.01],[.021,.017],[.014,.022],[.012,.043],
      [.013,.056],[.023,.061],[.051,.066],[.072,.076],[.089,.089],[.101,.104],
      [.104,.109],[.103,.111],[.097,.111],[.096,.110],[.085,.1],[.063,.08],[.042,.073]],
    inner:[[0,.068]],segments:28,
  },
  skyphos:{
    outer:[[.042,0],[.045,.014],[.068,.065],[.074,.116],[.07,.12],[.062,.104],[.054,.065],[.035,.036],[.005,.022]],
    inner:[[0,.022]], rows:14,segments:18,
  },
  kantharos:{
    outer:[[.044,0],[.048,.01],[.014,.022],[.013,.052],[.056,.074],[.07,.132],
      [.076,.144],[.068,.144],[.06,.122],[.047,.083],[.005,.068]],
    inner:[[0,.068]],rows:18,segments:16,
  },
  chytra:{
    outer:[[.095,0],[.102,.022],[.148,.095],[.156,.165],[.118,.228],[.132,.258],
      [.118,.262],[.102,.215],[.095,.12]],
    inner:[[.084,.051],[.057,.033],[0,.033]],rows:16,segments:18,
  },
  lamp:{
    outer:[[.036,0],[.056,.016],[.058,.034],[.042,.046],[.024,.044],[.02,.024]],
    inner:[[.016,.015],[0,.015]],rows:10,segments:14,
  },
};

function form(kind){
  const {outer,inner,rows,segments}=profiles[kind];
  const points=coords=>coords.map(([r,y])=>new Vector2(r,y));
  const profile=rows?new SplineCurve(points(outer)).getPoints(rows):points(outer);
  const outside=profile.length-1;
  // A shallow recess under the foot leaves a narrow bearing ring.
  const ring=outer[0][0]*.86;
  profile.unshift(new Vector2(0,ring*.067),new Vector2(ring,0));
  profile.push(...points(inner));
  const geo=new LatheGeometry(profile,segments);
  const {normal:n,uv,position:p}=geo.attributes;
  const count=profile.length;
  for(let i=0;i<p.count;i++){
    const row=i%count;
    uv.setY(i,Math.max(0,Math.min(1,(row-2)/outside)));
    // Pinch a trefoil pouring lip opposite the pitcher's upright handle.
    const y=p.getY(i);
    if(kind==='oinochoe' && y>.294){
      const t=Math.min(1,(y-.294)/.034);
      const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x);
      const pinch=t*t*(.144*Math.cos(3*a)+.064*Math.cos(a));
      p.setXYZ(i,x*(1+pinch),y+.025*pinch,z*(1+pinch));
    }
  }
  if(kind==='oinochoe'){
    geo.computeVertexNormals();
    // The two sides of the UV seam meet along a single meridian.
    for(let i=1;i<count-1;i++){
      const j=i+count*segments;
      const x=n.getX(i)+n.getX(j),y=n.getY(i)+n.getY(j),z=n.getZ(i)+n.getZ(j);
      const len=Math.hypot(x,y,z);
      n.setXYZ(i,x/len,y/len,z/len);
      n.copyAt(j,n,i);
    }
  }
  // The poles have one normal regardless of which meridian approaches them.
  for(let i=0;i<p.count;i+=count){
    n.setXYZ(i,0,-1,0);
    n.setXYZ(i+count-1,0,1,0);
  }
  return geo;
}

const forms=new Map();
export function thrownVessel(kind,scale=1){
  if(!forms.has(kind))forms.set(kind,form(kind));
  const result=forms.get(kind).toNonIndexed();
  result.userData.turned=kind;
  return scale===1?result:result.scale(scale,scale,scale);
}

// The flame rises from the mouth of the wick tube and bends at the tip.
// Keep the whole fitting in one local frame when the lychnos turns.
export function wickFlame(){
  const profile=[[0,0],[.005,.003],[.006,.009],[.004,.016],[.002,.021],[0,.029]];
  const g=new LatheGeometry(profile.map(p=>new Vector2(...p)),10);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+.004*(p.getY(i)/.029)**2);
  g.computeVertexNormals();
  return g;
}

export function oilLamp(){
  const body=thrownVessel('lamp');
  const handle=new TorusGeometry(.016,.0045,7,14).rotateY(Math.PI/2).translate(0,.032,-.056);
  const nozzle=new LatheGeometry([[.024,.032],[.019,.058],[.014,.068],[.014,.077],
    [.012,.081],[.008,.081],[.008,.067],[0,.062]].map(p=>new Vector2(...p)),14)
    .scale(1,1,.75).rotateX(Math.PI/2-.15).translate(0,.019,0);
  const flame=wickFlame().translate(0,.036,.074);
  return {body,nozzle,handle,flame};
}
