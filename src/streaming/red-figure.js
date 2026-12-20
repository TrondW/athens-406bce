import {CanvasTexture,RepeatWrapping,SRGBColorSpace} from 'three';

// Preserve the order around each pot. Shift the handles to the two
// palmettes and keep the scenes on the front and back. The first four
// numbers are real heights from the foot to the rim. The final value
// marks the turn down the inside, which stays plain black.
const bands={
  amphora:[.072,.19,.436,.618,.85],
  hydria:[.043,.132,.334,.471,.85],
  krater:[.093,.20,.413,.462,.75],
};
// The first scene keeps its original resolution. Smaller shelf pieces
// share the same textures and draw, with two narrower strips below it.
const sceneHeight=512,stripHeight=192,atlasHeight=sceneHeight+2*stripHeight;
const ornaments={owl:1,garland:2};
export function ornament(parts,design){
  parts[0].userData.ornament=design;
  return parts;
}
export function paintVessels(parts){
  for(const g of parts){
    const {uv,position:p}=g.attributes,knots=bands[g.userData.turned];
    if(!knots){
      // Handles were pulled separately and dipped in black slip.
      for(let i=0;i<uv.count;i++)uv.setY(i,.019+.028*uv.getY(i));
      continue;
    }
    // Alternating sides face the viewer, even in a row on the shelf.
    const side=Math.cos(14*p.getX(0)+9*p.getZ(0))<0?.75:.25;
    const [foot,lower,upper,rim,inside]=knots;
    const strip=ornaments[g.userData.ornament];
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    for(let i=0;i<uv.count;i++){
      const t=rim*(p.getY(i)-min.y)/(max.y-min.y);
      const v=uv.getY(i)>=inside?.988:t<foot?.144*t/foot:t<lower?.144+.17*(t-foot)/(lower-foot)
        :t<upper?.314+.437*(t-lower)/(upper-lower)
        :t<rim?.751+.226*(t-upper)/(rim-upper):.988;
      uv.setXY(i,side+uv.getX(i),strip?(v-strip)*stripHeight/sceneHeight:v);
    }
  }
  return parts;
}

const clay='#cf7444',slip='#161312',thin='#44231d',light='#de9059';

// One scene with a lyre, the other with a pouring jug. Reserve the clay
// of the figures and work back into it with thin lines of dark slip.
export function paintFrieze(c){
  const fill=(colour,...path)=>mark(colour,0,path);
  const line=(colour,size,...path)=>mark(colour,size,path);
  function mark(colour,size,path){
    c.beginPath();c.moveTo(path[0],path[1]);
    for(let i=2;i<path.length;i++){
      const p=path[i];
      if(p.length===6)c.bezierCurveTo(...p);
      else if(p.length===4)c.quadraticCurveTo(...p);
      else c.lineTo(...p);
    }
    if(size){c.strokeStyle=colour;c.lineWidth=size;c.stroke();}
    else {c.closePath();c.fillStyle=colour;c.fill();}
  }
  function oval(colour,x,y,w,h,rotation=0){
    c.fillStyle=colour;c.beginPath();c.ellipse(x,y,w,h,rotation,0,Math.PI*2);c.fill();
  }
  function move(x,y,sx,sy,draw){
    c.save();c.translate(x,y);c.scale(sx,sy);draw();c.restore();
  }
  const ink=(...path)=>line(slip,1.85,...path);
  const hairline=(...path)=>line(thin,1.1,...path);
  function head(bun){
    fill(clay,-10,34,[-7,26],[-13,20,-13,12],[-12,1,4,-4,10,7],
      [12,13],[16,18],[12,19],[12,22],[10,23,11,25],[8,27,3,25],[3,34]);
    fill(slip,-14,19,[-18,4,-3,-5,8,3],[12,5],[9,9,3,5,-1,14],
      [-7,8,-8,17,-3,17],[-5,23],[-11,24]);
    if(bun)oval(slip,-14,12,6.5,7.7,.3);
    line(light,1.6,-13,17,[-5,9,3,4,11,6]);
    if(bun)line(light,1.4,-12,15,[-7,13,2,4]);
    hairline(-6,15,[-5,10,-3,15],[-5,16]);
    ink(3,12,[6,10,9,12]);
    hairline(3,15,[9,14],[7,16],[4,15]);
    oval(slip,7,14.85,.96,1.26);
    hairline(9,21,[12,21]);
    if(bun)oval(light,-4,19,1.9,2.4);
  }
  function lyre(){
    fill(clay,-20,9,[-18,33,15,34,19,9],[13,6,0,14,-17,5]);
    ink(-16,12,[0,20,17,12]);
    for(const s of [-1,1])move(0,0,s,1,()=>{
      line(clay,4.8,14,15,[30,-6,9,-22,22,-42]);
      line(thin,1,15,15,[29,-7,8,-23,21,-42]);
      oval(light,22,-42,3,2);
    });
    line(clay,4,-22,-36,[22,-36]);
    for(let i=-3;i<=3;i++)line(light,1.1,i*4,-35,[i*2.4,11]);
    line(light,2,-11,9,[11,9]);
  }
  function jug(){
    fill(clay,-6,3,[-8,21],[-30,29,-16,50,-8,56],[-9,61],[9,61],
      [7,55],[21,37,19,26,5,21],[6,3],[12,-2],[-10,-2]);
    line(clay,4,-8,27,[-26,25,-18,-12,-6,4]);
    ink(-7,5,[7,5]);ink(-7,20,[6,20]);ink(-14,33,[0,35,15,33]);
    ink(-14,38,[0,40,15,38]);ink(-8,53,[8,53]);
    hairline(2,23,[11,26,11,32]);
  }
  function figure(role){
    const singer=role==='singer',offer=role==='offer',pour=role==='pour';
    // The farther arm goes behind the drapery.
    fill(clay,4,34,[15,35],[27,62],[49,54],[57,47],[65,48],[62,52],
      [65,54],[61,58],[54,59],[28,73],[22,72],[7,52]);
    ink(52,55,[59,53]);hairline(23,65,[29,64]);
    if(singer)move(54,57,.92,.92,lyre);
    if(pour)move(57,57,.78,.78,jug);
    if(offer){
      fill(clay,38,47,[46,58,70,57,76,47]);
      line(light,2,36,47,[77,47]);
      ink(45,50,[68,50]);
    }
    // Ankles and the lifted heel on the trailing foot.
    fill(clay,-19,163,[-24,181],[-31,189,-25,193,-18,192],
      [-4,193],[-3,190],[-17,183],[-9,165]);
    fill(clay,10,164,[13,190],[9,193],[13,196],[37,196],[37,193],
      [22,186,20,182],[21,165]);
    hairline(17,182,[15,188,22,189]);hairline(33,193,[32,195]);
    head(singer||pour);
    fill(clay,-10,28,[-24,34,-23,39,-21,51],[-13,82],[-17,108,-34,148,-39,171],
      [-26,168],[-20,173],[-8,169],[1,175],[9,171],[22,175],[31,169],
      [19,112,26,82,16,64],[19,57,23,50,16,44],[4,28]);
    ink(-11,32,[-5,39,8,36,8,32]);hairline(-9,35,[2,43,10,35]);
    ink(-13,79,[2,84,19,79]);
    for(let i=0;i<5;i++){
      const x=-10+i*6;
      hairline(x,84,[x-6+i*1.5,127,x-17+i*7,165]);
    }
    ink(-8,93,[-10,117,-27,167]);
    ink(7,105,[7,137,11,169]);
    hairline(-17,154,[-7,131,0,117]);
    fill(light,-19,35,[-35,84,-21,116,-38,158],
      [-26,155],[-19,147],[20,86],[19,76],[3,65,-10,48,-15,34]);
    ink(-16,35,[-11,54,18,79]);ink(-20,40,[-19,70,15,88]);
    hairline(-22,55,[-21,77,-2,90]);ink(-24,65,[-24,94,-10,105]);
    ink(-19,99,[-18,127,-27,150]);hairline(-13,119,[-14,135,-20,146]);
    ink(-33,155,[-24,148],[18,85]);
    hairline(-34,165,[-8,164,8,167,26,165]);
    // The near hand crosses the tunic. Draw individual fingertips after
    // the outline, so the ground colour shows through between them.
    if(singer||pour){
      line(slip,15,-15,50,[-4,80],[37,76]);
      line(clay,11,-15,49,[-5,79],[38,76]);
      fill(clay,36,71,[44,66],[43,71],[55,72],[51,79],[37,81]);
      hairline(44,75,[54,74]);hairline(44,78,[51,77]);
    }else{
      ink(-18,50,[-20,64,-7,76],[13,64]);
      ink(-15,52,[-9,66,-5,66],[10,59]);
      hairline(10,61,[16,57],[19,59]);hairline(12,64,[17,61]);
    }
  }
  function palmette(){
    for(let k=-5;k<=5;k++){
      c.save();c.rotate(.266*k);
      const h=73-5*Math.abs(k);
      fill(clay,0,-8,[-3,-17,-10,-h+5,-2,-h],[3,-h-7,12,-h+2,0,-8]);
      c.restore();
    }
    oval(light,0,-6,9,5);
    for(const s of [-1,1])move(0,0,s,1,()=>{
      line(clay,4,0,-5,[5,17,44,13,37,-6],[33,-20,10,-12,18,-3],[21,2,29,-5,25,-7]);
      line(light,2.2,2,1,[41,35,54,-32,30,-21]);
      fill(clay,10,17,[30,24,37,37,36,46],[27,34,14,26,10,17]);
    });
  }
  c.lineJoin=c.lineCap='round';
  c.fillStyle=slip;c.fillRect(0,0,1024,atlasHeight);
  for(const [y,h] of [[28,3],[34,1.6],[71,2],[118,2],[124,3],[349,3],[382,3],[448,4],[466,2]]){
    c.fillStyle=clay;c.fillRect(0,y,1024,h);
  }
  for(let j=0;j<32;j++){
    const x=32*j;
    line(clay,3.6,x,357,[x+26,357],[x+26,372],[x+13,372],[x+13,367],[x+18,367]);
    line(clay,3,x+32,378,[x+6,378],[x+6,362],[x+21,362]);
    for(let k=0;k<2;k++)move(x+8+k*16,116,1,1,()=>{
      fill(clay,-6,-3,[-8,-51,8,-51,6,-3]);
      line(slip,2.2,0,-5,[0,-29]);
    });
    fill(clay,x+3,445,[x+16,390],[x+29,445]);
    line(thin,1,x+15,445,[x+16,419]);
  }
  for(const x of [0,512,1024]){
    move(x,236,1.04,1.08,palmette);
    move(x,257,.76,-.81,palmette);
  }
  for(const [x,side,scale,role] of [[119,1,.935,'offer'],[239,1,1.04,'singer'],[395,-1,.977,'guest'],
    [638,1,1.025,'pour'],[801,-1,.934,'offer'],[916,-1,.976,'guest']]){
    move(x,349-scale*196,scale*side,scale,()=>figure(role));
  }

  // An owl in profile with the head turned outwards. Keep the fine
  // scallops on the wing and the olive leaves legible between handles.
  function owl(){
    for(const x of [-16,23]){
      line(clay,8,x,-38,[x+2,-3],[x+26,-2]);
      line(light,3,x+6,-6,[x+23,-7]);
    }
    fill(clay,-103,-2,[-78,-61,-89,-117,-9,-136],[61,-159,83,-54,22,-31],[-13,-17,-63,-25,-103,-2]);
    ink(-25,-122,[-78,-98,-56,-47,-92,-11],[-27,-43,-5,-56,-5,-104]);
    for(let i=0;i<4;i++)ink(-57+11*i,-78,[-60+10*i,-57,-77+10*i,-24-i*5]);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=-48+14*i-4*j,y=-101+11*j;
      ink(x,y,[x+3,y+16,x+11,y+1]);
    }
    for(let j=0;j<5;j++)for(let i=0;i<3;i++)
      oval(thin,9+14*i+.9*j,-97+j*12,1.8,4,.43);
    oval(slip,12,-148,65,48);
    oval(clay,12,-149,64,45);
    for(const s of [-1,1])move(12,-145,s,1,()=>{
      oval(slip,26,-1,22,23);
      oval(light,26,-1,17,18);
      oval(slip,26,-1,10,11);
      ink(0,-13,[19,-35,43,-30,51,-17]);
      for(let i=0;i<3;i++)ink(35+i*5,22,[37+i*5,18]);
    });
    fill(slip,4,-145,[12,-150],[20,-145],[11,-112]);
  }
  function sprig(){
    line(clay,4,0,0,[-24,-62,24,-126,-3,-192]);
    for(let i=0;i<5;i++)for(const s of [-1,1]){
      const y=-13-i*33+(s<0?9:0);
      move(-9*Math.sin(-y*.034),y,s,1,()=>{
        fill(clay,0,0,[10,-32,31,-20,53,-39],[39,-7,15,-13,0,0]);
        hairline(6,-5,[13,-17,29,-21]);
        if(i%2===(s>0?1:0))oval(light,26,0,6,8,.41);
      });
    }
  }
  function band(y,h,colour=clay){c.fillStyle=colour;c.fillRect(0,y,1024,h);}
  move(0,sceneHeight,1,stripHeight/sceneHeight,()=>{
    for(const [y,h] of [[42,5],[86,2],[100,9],[348,6],[360,2],[427,5],[453,2]])band(y,h);
    for(const x of [0,512,1024])move(x,283,1.21,1.13,palmette);
    for(const x of [256,768]){
      move(x,343,x===256?1:-1,1,owl);
      for(const s of [-1,1])move(x+146*s,341,s,1,sprig);
    }
  });

  // A more restrained service has reserved clay at the belly, with
  // opposed runs of dark leaves meeting in a rosette below each handle.
  move(0,sceneHeight+stripHeight,1,stripHeight/sceneHeight,()=>{
    for(const [y,h] of [[41,8],[110,6],[142,10],[169,139],[325,5],[340,4],[417,18]])band(y,h);
    for(const x of [0,512,1024]){
      oval(slip,x,238,36,35);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        oval(clay,x+17*Math.cos(a),238+17*Math.sin(a),10,4,a);
      }
      oval(light,x,238,4,4);
    }
    for(const x of [256,768])for(const s of [-1,1])move(x,238,s,1,()=>{
      line(slip,5,0,0,[65,-19,137,20,224,0]);
      for(let i=0;i<7;i++)for(const side of [-1,1]){
        const u=2+i*26+(side===1?8:0);
        move(u,-5*Math.sin(u*.028),1,side,()=>{
          fill(slip,0,0,[4,-37,25,-24,48,-50],[39,-9,23,-28,0,0]);
          line(clay,1.6,4,-6,[10,-21,28,-27]);
          oval(thin,16,-40,5,7,.54);
        });
      }
    });
  });
}

export function paintedClay(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=atlasHeight;
  const c=canvas.getContext('2d');
  paintFrieze(c);
  // The body left in reserve is less glossy than the dark slip. Keep
  // their relief and roughness in a single linear texture.
  const surface=document.createElement('canvas');
  surface.width=canvas.width;surface.height=canvas.height;
  const s=surface.getContext('2d');
  s.fillStyle='#878787';s.fillRect(0,0,1024,atlasHeight);
  s.globalAlpha=.76;
  s.drawImage(canvas,0,0);
  for(let y=2;y<atlasHeight;y+=4){
    s.fillStyle=y%8===2?'rgba(228,228,228,.086)':'rgba(0,0,0,.124)';
    s.fillRect(0,y,1024,1);
  }
  const map=new CanvasTexture(canvas);
  const relief=new CanvasTexture(surface);
  for(const t of [map,relief]){
    t.wrapS=RepeatWrapping;
    t.repeat.y=sceneHeight/atlasHeight;
    t.offset.y=1-t.repeat.y;
  }
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=8;
  return {map,bumpMap:relief,roughnessMap:relief,bumpScale:.00086,roughness:1};
}
