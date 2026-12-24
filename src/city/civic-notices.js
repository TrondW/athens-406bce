// Interpretive notices for the earlier pedestal. Whitewashed wooden
// boards are described for the later monument. Neither this arrangement
// nor these postings are known from the fifth-century foundation.
// https://www.ime.gr/projects/bouleuterion/en/katopsis/athens_eponymon.html
import {DataTexture,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter,MeshStandardNodeMaterial} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {atticStroke} from '../arch/attic-lettering.js';

// Tribal headings only, in the genitive as on IG I³ 1162, lines 53–74.
// Use H for the initial aspirate. Wiped ink under each heading suggests
// reuse of the boards without inventing individual names or legislation.
// https://epigraphy.packhum.org/text/1321
const headings=['ΕΡΕΧΘΕΙΔΟΣ','ΑΙΓΕΙΔΟΣ','ΠΑΝΔΙΟΝΙΔΟΣ','ΛΕΟΝΤΙΔΟΣ','ΑΚΑΜΑΝΤΙΔΟΣ',
  'ΟΙΝΕΙΔΟΣ','ΚΕΚΡΟΠΙΔΟΣ','ΗΙΠΠΟΘΟΝΤΙΔΟΣ','ΑΙΑΝΤΙΔΟΣ','ΑΝΤΙΟΧΙΔΟΣ'];
const width=192,height=256,cols=5,rows=2;

// Atlas coordinates on the front (+X) face. Leave the narrow edges
// plain chalk and inset the UVs so neighbours cannot bleed into the ink.
export function noticeUV(g,i){
  const {uv,normal}=g.attributes;
  for(let v=0;v<uv.count;v++){
    const front=normal.getX(v)>.99;
    const u=front?.02+.96*uv.getX(v):.04;
    const t=front?.02+.96*uv.getY(v):.04;
    uv.setXY(v,(i%cols+u)/cols,(Math.floor(i/cols)+t)/rows);
  }
  return g;
}

function surface(){
  const rnd=mulberry32(4061162),w=width*cols,h=height*rows;
  const pixels=new Uint8Array(w*h*4);
  for(const [i,heading] of headings.entries()){
    const ox=i%cols*width,oy=Math.floor(i/cols)*height;
    const offset=(x,y)=>((oy+y)*w+ox+x)*4;
    const warmth=rnd()*8;
    for(let x=0;x<width;x++){
      const grain=rnd()*4+3*Math.sin(.13*x+.7*i);
      for(let y=0;y<height;y++){
        const rim=Math.max(0,14-Math.min(x,width-x,y,height-y));
        const level=214+grain+warmth+12*rnd()-rim*1.7;
        const p=offset(x,y);
        pixels[p]=level;
        pixels[p+1]=level-11;
        pixels[p+2]=level-28;
        pixels[p+3]=255;
      }
    }

    function stroke(x,y,u,v,r,col,opacity){
      const dx=u-x,dy=v-y,span=dx*dx+dy*dy;
      const maxX=Math.ceil(Math.max(x,u)+r),maxY=Math.ceil(Math.max(y,v)+r);
      for(let a=Math.floor(Math.min(x,u)-r);a<=maxX;a++){
        for(let b=Math.floor(Math.min(y,v)-r);b<=maxY;b++){
          const t=Math.max(0,Math.min(1,((a-x)*dx+(b-y)*dy)/span));
          const d=Math.hypot(a-x-dx*t,b-y-dy*t);
          const ink=Math.min(1,Math.max(0,r+.5-d))*opacity*(.86+.14*rnd());
          const p=offset(a,b);
          for(let c=0;c<3;c++)pixels[p+c]+=ink*(col[c]-pixels[p+c]);
        }
      }
    }

    const madder=[119,43,25],carbon=[57,45,32],step=Math.min(14,151/heading.length);
    const baseline=213+rnd()*5,slant=.7*rnd()-.35;
    for(let j=0;j<heading.length;j++){
      const x=(width+step*(2*j+1-heading.length))/2,y=baseline+rnd()-.5;
      for(const part of atticStroke(heading[j]).split(' ')){
        let u,v;
        for(let k=0;k<part.length;k+=2){
          const rise=Number(part[k+1])-5;
          const a=x+(Number(part[k])-5)*step*.092+slant*rise*.19;
          const b=y+rise*1.52;
          if(k)stroke(u,v,a,b,.78+.22*rnd(),madder,.94);
          u=a;v=b;
        }
      }
    }
    stroke(19,baseline-14,width-20,baseline-14.8,.64,madder,.77);
    // Worn ground. Interrupt individual brush strokes where the old
    // surface has been rubbed through. No lower line survives in full.
    for(let y=baseline-31;y>21;y-=13+rnd()*4){
      const end=86+81*rnd(),fade=.056+.112*rnd(),rub=22+rnd()*124;
      for(let x=20+rnd()*8;x<end;x+=6.5+rnd()*2){
        if(rnd()<.21)continue;
        const opacity=fade*Math.min(1,Math.abs(x-rub)*.035);
        const b=y-3+rnd(),letter=heading[Math.floor(rnd()*heading.length)];
        for(const part of atticStroke(letter).split(' ')){
          let u,v;
          for(let k=0;k<part.length;k+=2){
            const left=x+Number(part[k])*.54,right=b+Number(part[k+1])*.76;
            if(k&&rnd()>.43)stroke(u,v,left,right,.76,carbon,opacity);
            u=left;v=right;
          }
        }
      }
    }
  }
  const map=new DataTexture(pixels,w,h);
  map.name='Agora:whitewashed-notices';
  map.colorSpace=SRGBColorSpace;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

let notices;
export function publicNotices(){
  if(notices)return notices;
  const mat=new MeshStandardNodeMaterial({map:surface(),roughness:.87});
  mat.name='athens-eponymous-leukomata-tsl';
  return notices=mat;
}
