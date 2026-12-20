// Retaining courses at the narrow gap between the Mint and the Southeast
// Fountain House. The surveyed wall axes differ by nearly ten degrees.
// At the north corner only 40 cm remain between the two foundations.
import {MeshBuilder,boxC} from './geom.js';
import {stoneGeometry} from './civic-stone.js';
import {pavingBlock} from './greek-dining.js';
import {mulberry32} from '../core/rng.js';

export function pairedGrounds(W,D,fountain,paired=true){
  const b=new MeshBuilder(),retaining=new MeshBuilder();
  const levels=fountain?5:3,tread=fountain ? .34 : .33,top=fountain ? .30 : 0;
  const rnd=mulberry32(18804);
  const tone=()=>[0,0,.916+.147*rnd(),0];
  // A short return against the other building, a full tread on the
  // remaining three sides. Keep the top course on its recorded footprint.
  const edges=i=>[ -W/2-i*(fountain ? .034 : tread),W/2+i*(fountain||!paired?tread:.068), D/2+i*tread ];
  for(let i=0;i<levels;i++){
    const [a,r,z]=edges(i),y=top-.19*i,front=z-(i===0?1.12:.62);
    boxC(b,(a+r)/2,y-.095,(front-z)/2,r-a,.19,front+z);
    let start=a;
    // On the top course assign a whole bearing to each shaft. The
    // slight random stagger is confined to the unloaded courses.
    const centres=fountain&&i===0?fountain.triglyphs:null;
    const n=centres?.length??Math.round((r-a)/1.55);
    for(let k=1;k<=n;k++){
      const end=k===n?r:centres?(centres[k-1]+centres[k])/2:a+(r-a)*k/n+(rnd()-.5)*.25;
      const x=(start+end)/2,mid=(front+z)/2;
      boxC(b,x,y-.121,mid-.012,end-start,.138,z-front-.024,0,tone());
      pavingBlock(b,x,y,mid,end-start,.052,z-front);
      start=end;
    }
  }
  if(fountain){
    // Flags under the draw basin stop before the outer column drums.
    const w=W-1.22,d=D-1.78;
    for(let j=0;j<6;j++){
      let left=-w/2;
      for(let k=1;k<=13;k++){
        const right=k===13?w/2:-w/2+w/13*(k-(j%2)*.5);
        pavingBlock(b,(left+right)/2,.325,-D/2+.66+d/6*(j+.5),right-left,.025,d/6);
        left=right;
      }
    }
  }
  const [a,r,z]=edges(levels-1),cap=top-.19*levels;
  // The upper courses remain visible beside the stairs. Continue with
  // one closed backing below the lowest exposed stone.
  for(let row=0;row<7;row++){
    const h=row===6?7:.46,lip=row===0 ? .016 : -.014;
    boxC(retaining,(a+r)/2,cap-.46*row-h/2,0,r-a+2*lip,h,2*z-.04+2*lip,.006,tone());
  }
  return {platform:stoneGeometry(b),wall:stoneGeometry(retaining)};
}

// The wet lining is continuous beneath the coping. The end stones bond
// into the front course so that no cut face of water shows at floor level.
export function fountainTrough(width,z){
  const stone=new MeshBuilder(),liner=new MeshBuilder(),rnd=mulberry32(5010);
  const side=width/2,front=z+1.05,back=z-1.05;
  for(const coping of [false,true]){
    const top=coping?1.062:.932,base=coping ? .932 : .30;
    const h=top-base,y=top-h/2,t=coping ? .377 : .32;
    const tone=()=>[0,0,.94+.101*rnd(),0];
    const end=side+t/2;
    let left=-end;
    for(let i=1;i<=12;i++){
      const right=i===12?end:end*((i-(coping ? .48 : 0))/6-1);
      boxC(stone,(left+right)/2,y,front,right-left,h,t,.007,tone());
      left=right;
    }
    for(const dir of [-1,1]){
      const a=back-.06,b=front-t/2;
      boxC(stone,dir*side,y,(a+b)/2,t,h,b-a,.007,tone());
    }
  }
  // Liner spans from the dado to the inner toe of the front curb.
  const depth=front-back-.30,half=side-.16;
  boxC(liner,0,.407,z,width,.186,2.1);
  for(const sign of [-1,1]){
    boxC(liner,0,.707,z+sign*.88,width-.32,.45,.066);
    boxC(liner,sign*(half-.017),.707,z,.052,.45,depth-.08);
  }
  // Close the gap between the stone backing and the back wet liner.
  boxC(stone,0,.624,back+.019,width-.32,.62,.257);
  return {curb:stoneGeometry(stone),lining:stoneGeometry(liner)};
}

// Paving below the two flights. At their feet the crossfall runs east
// to west, by several metres along the fountain. Follow this grade with
// individual sloping flags. Return the outer lip into the natural slope.
export function approachPaving(W,D,fountain,ground){
  const b=new MeshBuilder();
  const left=fountain?-W/2+.04:-Math.min(5.6,W*.34)/2;
  const right=fountain?W/2+1.3:-left;
  const edge=D/2+(fountain?1.36:.665),start=fountain?-.46:.19;
  const count=Math.round((right-left)/1.08);
  function toe(x){
    let z=edge;
    for(let i=1;i<48;i++){
      const depth=fountain?(i%10===0 ? .7 : .30):.33;
      const y=start-.19*i;
      const delta=ground(x,z+depth)-y;
      if(delta>=0)return z+depth*(1-delta/.15);
      z+=depth;
    }
    return z;
  }
  const endA=toe(left),endB=toe(right);
  function across(t){
    const x=left+(right-left)*t;
    const z=endA+(endB-endA)*t;
    return {x,z};
  }
  const rnd=mulberry32(18804);
  const rows=[-.94,-.2,.49,1.19,1.9];
  const heights=[null,null,null,.077,.023];
  function point(t,j){
    const {x,z}=across(t),v=z+rows[j];
    // Continue one transverse slope across each nosing. A simultaneous
    // fall along the run exposed a sharp triangle at every buried end.
    const y=heights[j]===null ? ground(x,z)+.078 : ground(x,v)+heights[j];
    return [x,y,v];
  }
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<count;i++){
    const pts=[[i,j+1],[i+1,j+1],[i+1,j],[i,j]].map(([k,l])=>point(k/count,l));
    const c=[0,0,.92+rnd()*.12,0];
    const centre=pts[0].map((v,k)=>pts.reduce((n,p)=>n+p[k],0)/4);
    const top=pts.map(p=>p.map((v,k)=>v*.975+.025*centre[k]));
    b.quadP(...top,c);
    for(let k=0;k<4;k++){
      const l=(k+1)%4,drop=(p,d)=>[p[0],p[1]-d,p[2]];
      const p=drop(pts[k],.005),q=drop(pts[l],.005);
      b.quadP(p,q,top[l],top[k],c);
      b.quadP(drop(p,.16),drop(q,.16),q,p,c);
    }
  }
  return stoneGeometry(b);
}
