// The strength and colour of the lamps for one hour. The sky itself is in
// gl-sky.js. Everything here follows from the same air (attic-air.js).
import * as T from 'three';
import {airState} from './attic-air.js';

const hue=new T.Color();
export function setLight(engine,cal){
  const {skyState,sunLight,hemiLight,scene,atticSky,dateSpec}=engine;
  const {dir,altitudeDeg:altitude}=skyState.sun;
  const moon=atticSky.setSun(skyState,cal,dateSpec),air=airState(altitude);
  const night=cal.nightT>.5&&altitude<-4;
  engine.moonlight=moon;
  // Without a moon the last glow of the west gives the faint key.
  engine.sunDir.fromArray(night&&moon>.02?skyState.moon.dir:dir);
  engine.sunDir.y=Math.max(engine.sunDir.y,night&&moon<=.02?.55:.06);engine.sunDir.normalize();
  sunLight.color.copy(cal.sunColor);
  if(night)sunLight.color.setRGB(.42+.12*(1-moon),.60+.04*(1-moon),1.);
  const plain=engine.film||engine.params.get('grade')==='0';
  // The bright western sky after sunset still gives every wall and person a lit and a dark side.
  const west=T.MathUtils.smoothstep(altitude,-17,-6)*(1-moon);
  engine._baseDaySunIntensity=night?.30+.46*west+1.5*moon:cal.sunIntensity*(plain?.84:1.30);
  engine._baseBgIntensity=.045+1.37*cal.dayT;
  engine._dayFactor=cal.dayT;engine._nightFactor=cal.nightT;
  hemiLight.intensity=(.15+cal.dayT*.35)*(plain?1:.8);
  // Sky light from above, warm earth from below, both in the hour's hue.
  const f=air.fill,l=Math.max(1e-4,.2126*f[0]+.7152*f[1]+.0722*f[2]);
  hemiLight.color.setRGB(.60,.76,1.).lerp(hue.setRGB(f[0]/l,f[1]/l,Math.min(2,f[2]/l)),.35*(1-cal.dayT));
  hemiLight.groundColor.setRGB(.80,.46,.20).multiplyScalar(.12+.88*cal.dayT);
  // The baked bounce was traced for a clear day. Low sun and dusk turn the
  // same field towards the open sky, and night leaves it to moon and stars.
  const day=cal.dayT*.65,low=1-T.MathUtils.smoothstep(altitude,2,26);
  // At noon the walls facing away from the sun live on light thrown back
  // by pale streets and plaster, so their shade leans warm.
  const shade=engine._shade??=new T.Color();
  const dusk=.16*T.MathUtils.smoothstep(altitude,-11,2)*(1-cal.dayT);
  shade.setRGB(day,day,day).multiply(hue.setRGB(1.13-.21*low,1-.08*low,.80+.33*low));
  // The eye is fully adapted after dark: blue, but light enough to walk by.
  const dark=1+.55*(1-T.MathUtils.smoothstep(altitude,-12,-4));
  shade.r+=dusk*.83+(.057+.070*moon)*dark;shade.g+=dusk*.87+(.083+.105*moon)*dark;shade.b+=dusk*1.33+(.150+.176*moon)*dark;
  scene.backgroundRotation.y=scene.environmentRotation.y=0;
  scene.environmentIntensity=engine.skyLight?.78:.045+.19*cal.dayT;
  engine.skyLight?.setDay(cal.dayT);
  scene.fog.color.copy(atticSky.uniforms.airSide.value);
  sunLight.intensity=engine._baseDaySunIntensity;
  scene.backgroundIntensity=engine._baseBgIntensity;
}
