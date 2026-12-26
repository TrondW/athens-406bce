// What colour a cloth has close before the lens: that of the same cloth in the light in which he stands, taken from the picture
// itself, a hand's breadth of it. Where there is no picture to take it from it is reckoned from the hour.
//   light(hero,held)       what the light makes of white wool there, linear; held: what he holds before him, else his tunic. null: not seen
//   bright(hero)           how bright he himself is in the picture: {skin,wool}, 0 to 1, linear, or null. By that the lens opens and closes (mirror.js)
//   sunUp(engine)          the sine of the sun's height, by night below 0
//   eased(k,b,day)         how far open it is to be then, if it is k now
//   whenShown(look,use)    look() is asked when a picture stands on the screen, and use() gets its answer. Between two pictures the canvas is empty
//   shade(hero,{light,id}) {colour,band}: 0 to 255, as on the screen. id: the piece that comes or goes; what is not of wool passes as his tunic
import {Color,SRGBColorSpace,Vector3} from 'three';
import {byId} from './catalogue.js';
const v=new Vector3(),c=new Color(),lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4},srgb=x=>255*(x<=.0031308?12.92*x:1.055*Math.max(0,x)**(1/2.4)-.055);
let eye=null;
/** The middle colour of a small square of the picture round a place on him. */
function seen(hero,at){
  const e=hero.walker?.engine,gl=e?.renderer?.domElement,cam=e?.camera;if(!gl||!cam||typeof document==='undefined'||document.hidden)return null;
  try{
    v.copy(at).applyMatrix4(hero.body.root.matrixWorld).project(cam);if(!(Math.abs(v.x)<.95&&Math.abs(v.y)<.95&&v.z<1))return null;
    eye??=(()=>{const k=document.createElement('canvas');k.width=k.height=8;return k.getContext('2d',{willReadFrequently:true})})();const w=gl.width*.022,x=(v.x*.5+.5)*gl.width-w/2,y=(.5-v.y*.5)*gl.height-w/2;
    eye.clearRect(0,0,8,8);eye.drawImage(gl,x,y,w,w,0,0,8,8);const d=eye.getImageData(0,0,8,8).data,s=[0,0,0];let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){n++;for(let k=0;k<3;k++)s[k]+=lin(d[i+k])}
    return n>40&&s[0]+s[1]+s[2]>.002*n?s.map(k=>k/n):null;
  }catch{return null}
}
/** The right half of his breast is the place where neither the mantle nor the strap lies on the tunic. The loom's own colours (held.js, OWN), and the woven borders. */
const HEX={'t-sack':0x6d5038,'t-cream':0xd8c9af,'m-madder':0x8c382b},BAND={'t-cream':0xa9813f,'m-madder':0xdcb294};
const linear=hex=>{c.setHex(hex,SRGBColorSpace);return [c.r,c.g,c.b]},wool=id=>{const m=byId.get(id)?.make;return m?.cut?linear(HEX[id]??m.colour):null};
export function light(hero,held=null){
  const body=hero.body,own=wool(held?.id??body.wardrobe.on.tunic);if(!own||!body.root.visible)return null;const P=body.pose.P('Spine1'),S=held?.sheet,k=S?3*(Math.round(S.R*.42)*S.C+(S.C>>1)):0,s=seen(hero,S?new Vector3(S.o[k],S.o[k+1],S.o[k+2]):new Vector3(P.x-.10,P.y+.10,P.z+.15));if(!s)return null;
  // Never more light than there can be, never quite none; and of one colour as far as the lamp allows.
  const l=s.map((x,i)=>x/Math.max(.004,own[i])),m=(l[0]+l[1]+l[2])/3;return l.map(x=>Math.min(2.2,Math.max(.03,x*.6+m*.4)));
}
/** His head and his calves; his breast, his belly and his lap: from which joint, and how far from it, in metres. The middle of them, not the
 *  front: that is on him from whichever side he is seen, and beside him lies a white wall or the bright street. */
const SPOTS=[['skin','Head',0,.06,.02],['skin','L_Calf',0,-.13,-.01],['skin','R_Calf',0,-.13,-.01],['wool','Spine1',-.06,.10,.02],['wool','Spine1',.06,.10,.02],['wool','Spine',0,.02,.02],['wool','Pelvis',-.06,-.14,.02],['wool','Pelvis',.06,-.14,.02]],
  /** So close that neither his face nor his legs are in it: his forearms, and with a mantle on only the right one, which it leaves bare. */
  ARMS=[['skin','R_Forearm',0,0,0,'R_Hand'],['skin','L_Forearm',0,0,0,'L_Hand']],WIDE=48,TALL=96;
let glass=null;
/** The pictures are made in pieces and shown at the beat of the screen (core/between.js), after whatever asks for this in the same beat has been put down. */
export function whenShown(look,use,tries=5){
  const on=globalThis.requestAnimationFrame;if(!on)return;on(()=>{const a=look();if(a)use(a);else if(tries>1)whenShown(look,use,tries-1)});
}
export function bright(hero){
  const e=hero.walker?.engine,gl=e?.renderer?.domElement,cam=e?.camera,pose=hero.body?.pose;if(!gl||!cam||!pose?.P||!hero.body.root.visible||typeof document==='undefined'||document.hidden)return null;
  try{
    const at=[],arms=hero.body.wardrobe?.on.mantle?ARMS.slice(0,1):ARMS;let x0=1,y0=1,x1=0,y1=0;for(const [what,joint,x,y,z,to] of [...SPOTS,...arms]){if(to&&at.some(a=>a[0]===what&&!a[3]))continue;const P=pose.P(joint),Q=to?pose.P(to):P;if(!P||!Q)continue;v.set((P.x+Q.x)/2+x,(P.y+Q.y)/2+y,(P.z+Q.z)/2+z).applyMatrix4(hero.body.root.matrixWorld).project(cam);const u=v.x*.5+.5,w=.5-v.y*.5;if(!(u>.02&&u<.98&&w>.02&&w<.98&&v.z<1))continue;at.push([what,u,w,!!to]);x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,w);y1=Math.max(y1,w)}
    if(!at.length)return null;x0-=.012;x1+=.012;y0-=.02;y1+=.02;
    glass??=(()=>{const k=document.createElement('canvas');k.width=WIDE;k.height=TALL;return k.getContext('2d',{willReadFrequently:true})})();glass.clearRect(0,0,WIDE,TALL);glass.drawImage(gl,x0*gl.width,y0*gl.height,(x1-x0)*gl.width,(y1-y0)*gl.height,0,0,WIDE,TALL);
    const d=glass.getImageData(0,0,WIDE,TALL).data,out={skin:0,wool:0};
    for(const [what,u,w] of at){
      const i=Math.round((u-x0)/(x1-x0)*WIDE),j=Math.round((w-y0)/(y1-y0)*TALL),l=[];const wide=what==='skin'?1:2;for(let b=-2;b<=2;b++)for(let a=-wide;a<=wide;a++){const X=i+a,Y=j+b;if(X<0||Y<0||X>=WIDE||Y>=TALL)continue;const o=4*(Y*WIDE+X);if(d[o+3]>200)l.push(.2126*lin(d[o])+.7152*lin(d[o+1])+.0722*lin(d[o+2]))}
      // Not the brightest thread, and not what lies dark across it: a strap, a hem, a shadow.
      if(l.length>8){l.sort((a,b)=>a-b);out[what]=Math.max(out[what],l[Math.floor(l.length*.75)])}
    }
    return out.skin||out.wool?out:null;
  }catch{return null}
}
/** Out in the street by day, at the exposure of the game, cream wool is .50 and his face .20 to .30; at .75 and .50 the weave drowns in white
 *  and his skin is pink. So never brighter than this, or by less than a tenth. Only by day, and only where hardly any light comes to him, more than the game. */
export const WOOL=.58,SKIN=.36,DIM=[.10,.30],LEAST=.52,MOST=1.95;
export function eased(k,b,day=true){
  if(!b)return k;const over=Math.max(b.wool/WOOL,b.skin/SKIN);let to=k;
  if(over>1.08)to=k*over**-.8;
  // Close to his belt there may be no skin in the picture: brown wool alone does not say whether it is dark.
  else if(!b.skin)to=k;
  else if(k<1&&over<.90)to=Math.min(1,k*over**-.8);
  // Opened in a dark place, and it is dark no longer.
  else if(k>1&&b.skin/k**1.1>DIM[0]*1.1)to=Math.max(1,k*.85);
  else if(day&&k>=1&&b.skin<DIM[0]&&b.wool<DIM[1])to=k*Math.min(1/over,Math.max(1.05,1.25*DIM[0]/Math.max(.01,b.skin)))**.8;
  return Math.min(day?MOST:1,Math.max(LEAST,to));
}
/** How high the sun stands, 1 overhead. By night engine.sunDir is where the moon is. */
export const sunUp=e=>{const a=e?.skyState?.sun?.altitudeDeg;return a===undefined?e?.sunDir?.y??.6:Math.sin(a*Math.PI/180)};
export function shade(hero,{light:l=null,id=null}={}){
  if(!l){const k=sunUp(hero.walker?.engine)>.05?.85:.16;l=[k,k*.96,k*.9]}
  const own=id&&wool(id)?id:hero.body.wardrobe.on.tunic,out=k=>k.map((x,i)=>Math.max(6,Math.min(250,srgb(x*l[i]))));return {colour:out(wool(own)??[.15,.08,.04]),band:BAND[own]===undefined?null:out(linear(BAND[own]))};
}
