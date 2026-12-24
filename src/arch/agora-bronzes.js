// The paired figures along the processional route retain their existing
// commemorative names. The base of 477/6 carried an epigram, of which one
// piece survives (IG I³ 502). The two names here are a text of ours, in the
// letters of those years: aspirate Η, Ο for the long vowel, a sigma of three
// strokes. The surround is conjectural.
import {MeshBuilder,boxC} from './geom.js';
import {stoneGeometry} from './civic-stone.js';
import {inscription} from './summit-dedications.js';

export function pairedBronzePedestal(){
  const b=new MeshBuilder(),colors=[];
  boxC(b,0,-.79,0,3.80,1.58,2.40,.008,[0,0,.86]);
  function course(y,h,w,d,n){
    const pitch=w/n;
    for(let i=0;i<n;i++){
      const tint=.98+.032*Math.cos(i*3.23+y*6);
      boxC(b,(i+.5-n/2)*pitch,y+h/2,0,pitch,h,d,.007,[0,0,tint]);
    }
  }
  course(0,.26,3.50,2.10,3);
  course(.26,.24,3.10,1.75,4);
  boxC(b,0,.528,0,2.86,.056,1.53,.008);
  boxC(b,0,.577,0,2.80,.042,1.47,.011);
  inscription(b,colors,'ΗΑΡΜΟΔΙΟΣΚΑΙΑΡΙΣΤΟΓΕΙΤΟΝ',{
    half:1.375,face:.71,bevel:.009,y0:.598,y1:1.79,scale:1.78,top:1.418,
    forms:{Σ:'89268421'},
  });
  boxC(b,0,1.809,0,2.79,.038,1.46,.006);
  boxC(b,0,1.854,0,2.87,.052,1.54,.011);
  boxC(b,0,1.97,0,3.02,.18,1.66,.012);
  const g=stoneGeometry(b);
  colors.forEach((rgb,i)=>g.attributes.color.setXYZ(i,...rgb));
  return g;
}
