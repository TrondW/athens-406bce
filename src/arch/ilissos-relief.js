// Original profiles after the descriptions of Berlin 1483 B, C2 and
// Vienna I 1094 C1. Perseus aa_2006 gives the widths and maximum relief.
// The join of B to C and the placement over this porch are speculative.
// There is no mirrored return or extrapolation onto the missing blocks.
import {columnInfo} from './orders.js';
import {BufferGeometry,Vector3} from 'three';

// At the lip of a semicircular flute, the limiting tangent is nearly
// perpendicular to its adjoining fillet. Give that narrow edge a share
// of the fillet light so it remains legible at street distance. Keep
// the exact cut of the stone and the cached order for other buildings.
export function dressIlissosFlutes(columns){
  const source=columns.geometry;
  const {position,aux}=source.attributes;
  const normal=source.attributes.normal.clone();
  const radial=new Vector3(),v=new Vector3();
  for(let i=0;i<position.count;i++){
    // The order marks the shaft with 1 + y/100, its lips with .7.
    if(aux.getW(i)<=1||aux.getW(i)>=2||aux.getY(i)<.69)continue;
    radial.set(position.getX(i),0,position.getZ(i)).normalize();
    v.fromBufferAttribute(normal,i).lerp(radial,1/3).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
  }
  const g=new BufferGeometry().setIndex(source.index);
  for(const [name,a] of Object.entries(source.attributes))g.setAttribute(name,a);
  columns.geometry=g.setAttribute('normal',normal);
}

export function ilissosField({plan,D,colH,order}){
  // Same Ionic fascia and setback as prostyleTemple and ionicRun.
  const fA=.485*columnInfo({order,height:colH,diameter:D}).abacus;
  return {width:2*(plan.xs.at(-1)+fA),length:2*(plan.zP+fA-.02*D),
    base:colH+plan.cornice.hA,face:plan.zP+fA-.02*D,height:plan.cornice.hF,
    B:.90,C:.96,depth:.045};
}

// Model the two worn groups as one continuous height field in millimetres.
// A stroke has a radius, projection and a path across the stone. Round
// the profiles where the folds turn over, then cut back at the outlines.
export function carveIlissos(mb,options){
  const field=ilissosField(options);
  const step=6,w=Math.round(1000*(field.B+field.C)/step)+1,
    h=Math.round(1000*field.height/step)+1;
  const surface=new Float32Array(w*h);
  function stroke(radius,depth,...path){
    for(let i=2;i<path.length;i+=2){
      const a=path[i-2],b=path[i-1],c=path[i],d=path[i+1];
      const dx=c-a,dy=d-b,div=dx*dx+dy*dy||1;
      const x0=Math.floor((Math.min(a,c)-radius)/step),x1=(Math.max(a,c)+radius)/step;
      const y0=Math.floor((Math.min(b,d)-radius)/step),y1=(Math.max(b,d)+radius)/step;
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=x*step-a,v=y*step-b;
        const t=Math.min(1,Math.max(0,(dx*u+dy*v)/div));
        const q=1-((u-t*dx)**2+(v-t*dy)**2)/(radius*radius);
        if(q<=0)continue;
        const k=x+y*w;
        if(depth<0)surface[k]=Math.max(0,surface[k]+depth*q);
        else surface[k]=Math.max(surface[k],depth*Math.sqrt(q));
      }
    }
  }
  // Worn facial features. Hair masses and the turn of the neck are
  // interpreted. No identification or portrait is intended.
  function head(x,y,turn,beard){
    stroke(16,25,x-turn*6,y-38,x,y-8);
    stroke(23,33,x,y+5,x+turn*4,y-8);
    stroke(16,38,x-8*turn,y+10,x+4*turn,y+13);
    stroke(7,40,x+turn*13,y+1,x+turn*18,y-10);
    if(beard)stroke(15,36,x+turn*8,y-14,x+turn*5,y-23);
  }
  function fold(...points){stroke(8,39,...points)}
  function cut(...points){stroke(6,-5,...points)}
  // B. Mantled standing man, hands gathered high against the chest.
  stroke(18,19,174,242,160,128,139,40,119,28);
  stroke(13,27,202,214,213,80,207,32,238,25);
  stroke(36,26,155,138,190,238,194,336);
  stroke(30,34,123,127,140,231,147,330,170,350,212,343);
  stroke(19,26,225,319,214,211,184,127);
  stroke(20,30,119,142,129,223,140,294);
  stroke(19,23,152,108,182,154,197,206);
  stroke(13,31,219,248,214,178,204,134);
  stroke(19,31,154,353,182,361,216,343);
  stroke(17,34,124,339,108,285,143,306,169,313);
  stroke(17,36,229,334,233,286,198,311,184,321);
  fold(116,140,157,191,195,234,219,277);
  fold(140,121,167,164,191,205);
  fold(115,199,156,222,198,267,210,299);
  fold(144,246,166,268,184,299);
  fold(131,343,169,331,208,345);
  cut(117,175,146,205,192,243);
  cut(142,304,153,282,199,299);
  cut(153,252,172,229,203,218);
  cut(160,122,184,167,197,194);
  cut(138,356,157,338,178,332);
  head(169,395,-.58,true);

  // Low rock, the two seats and the tied bundles below the knees.
  stroke(25,11,305,44,503,44,679,36,848,54,1046,39);
  stroke(48,15,527,69,561,127,601,101,636,85,734,156,796,162,856,88,943,93,1026,124);
  stroke(27,18,501,57,521,93,549,114,606,82);
  stroke(35,17,665,99,746,127,781,123,837,140,882,66);
  stroke(25,19,910,81,1002,128,1063,171,1085,142);
  cut(499,70,531,86,543,117);
  cut(712,121,757,105,798,111);
  cut(808,68,841,103,853,149);
  stroke(31,24,326,74,360,74);
  stroke(13,32,341,94,334,110);
  stroke(22,24,592,69,627,84,681,66);
  stroke(11,32,624,91,627,106,639,111);
  stroke(9,29,647,66,673,94);
  // First seated man, one hand lifted to his face.
  stroke(13,23,469,159,441,94,391,35,362,31);
  stroke(20,29,484,154,474,105);
  stroke(19,27,450,147,422,92);
  stroke(12,32,474,115,476,49,450,33);
  stroke(27,30,451,172,506,158,539,181);
  stroke(34,34,511,189,535,247,525,272);
  stroke(22,24,560,274,548,202,541,156,520,133);
  stroke(18,30,484,262,489,284,525,285);
  stroke(22,31,493,256,494,220);
  stroke(18,27,519,282,565,274,584,200,570,159);
  stroke(16,35,504,266,461,205,453,177,505,286);
  stroke(13,45,467,207,497,278,507,292);
  fold(489,168,525,209,537,249,552,279);
  fold(515,151,551,191,564,245);
  fold(450,163,483,177,523,179);
  cut(458,157,497,162,529,185);
  cut(521,194,544,238,556,265);
  cut(563,252,568,206,539,171);
  head(512,321,-.61,true);
  // Younger seated man. Hands rest in his lap above the cloth.
  stroke(15,26,721,163,699,99,702,46,673,35);
  stroke(18,29,774,177,796,121);
  stroke(13,32,796,124,784,57,807,44);
  stroke(34,32,760,203,775,282);
  stroke(21,27,722,225,731,276,762,305,805,275);
  stroke(17,35,738,269,752,273,776,267,794,274);
  stroke(19,27,759,213,780,219,799,258);
  stroke(17,28,810,195,833,161,828,129);
  stroke(22,23,708,167,709,132);
  stroke(23,33,738,288,795,289);
  stroke(25,33,706,182,754,165,809,187);
  stroke(16,36,727,279,698,227,712,210,746,203);
  stroke(17,34,804,282,827,236,814,208,762,201);
  fold(691,188,728,178,770,178,812,196);
  fold(719,158,760,149,787,171);
  cut(715,195,747,188,777,189,814,202);
  cut(745,258,763,253,783,256);
  cut(770,285,763,262);
  cut(776,155,788,184,827,198);
  head(763,337,-.9,false);

  // C1. Seated figure with an extended arm and hanging mantle.
  stroke(14,29,989,165,971,109,940,48,914,36);
  stroke(16,24,1031,173,1028,113,1019,75);
  stroke(30,25,943,163,1015,167,1045,195);
  stroke(35,32,1024,196,1032,271);
  stroke(20,29,996,256,1010,295,1044,298,1060,255,1056,216);
  stroke(17,36,1003,266,1022,272,1049,266);
  stroke(25,27,1064,265,1045,214,1016,186,985,169);
  stroke(21,24,984,158,963,113);
  stroke(10,26,1100,272,1114,224,1102,174);
  stroke(19,31,993,287,1053,291,1091,280,1137,304);
  stroke(15,38,995,276,971,237,976,204,1012,188);
  stroke(19,25,1087,265,1099,172,1081,123);
  fold(938,171,989,158,1034,180,1068,242,1077,277);
  fold(959,144,1015,137,1042,153);
  fold(1081,271,1090,216,1084,157);
  cut(946,157,994,147,1032,161,1064,203);
  cut(1027,186,1048,221,1065,254);
  cut(1007,253,1020,248,1045,255);
  cut(1091,244,1103,189,1092,159);
  head(1017,341,-1,true);
  // C2. Raised arm suggested by a surviving shoulder. Its lost hand
  // and the action beyond it are deliberately left unresolved.
  stroke(14,29,1341,204,1313,132,1314,53,1339,38);
  stroke(14,31,1304,192,1290,109,1251,60,1228,54);
  stroke(34,31,1313,202,1331,260,1351,328);
  stroke(21,32,1302,237,1312,310,1302,329);
  stroke(20,31,1343,243,1363,304,1355,345);
  stroke(19,35,1314,311,1331,312,1354,311,1376,314);
  stroke(21,32,1345,244,1347,209,1319,184,1283,183);
  stroke(17,25,1289,179,1285,111,1262,91);
  stroke(24,30,1307,329,1354,342,1383,329);
  stroke(15,29,1390,330,1404,267,1384,213);
  stroke(21,34,1303,330,1293,368);
  stroke(22,32,1274,206,1301,235,1354,202,1379,150);
  stroke(15,30,1377,177,1362,97,1341,52);
  fold(1285,221,1329,190,1360,187,1374,149);
  fold(1306,240,1359,213,1389,208);
  fold(1372,163,1347,80);
  cut(1310,227,1331,210,1364,205);
  cut(1308,302,1336,295,1363,300);
  cut(1347,322,1340,296);
  cut(1334,279,1321,235);
  head(1367,391,.81,false);
  // Crossed legs and the staff of the last standing figure.
  stroke(7,18,1749,336,1730,40);
  stroke(15,24,1646,193,1627,134,1576,55,1597,39);
  stroke(17,32,1603,207,1608,147,1629,110);
  stroke(12,32,1627,122,1648,47,1678,33);
  stroke(37,30,1620,217,1634,281,1668,332);
  stroke(20,27,1599,214,1611,247,1628,315);
  stroke(21,31,1662,229,1664,263,1694,329);
  stroke(22,29,1666,347,1683,351,1698,341);
  stroke(16,35,1627,315,1648,310,1687,311);
  stroke(24,34,1640,345,1701,338,1740,333);
  stroke(14,29,1737,333,1731,304,1757,298);
  stroke(17,33,1630,338,1585,286,1577,237,1601,208);
  stroke(24,32,1584,213,1637,189,1686,234,1711,309);
  stroke(15,27,1679,218,1682,147,1659,92);
  stroke(17,26,1657,100,1660,174,1674,222);
  fold(1581,224,1628,203,1672,236,1712,319);
  fold(1601,184,1646,179,1683,203);
  fold(1680,214,1670,145,1658,117);
  cut(1590,207,1635,190,1670,214);
  cut(1631,226,1678,258,1706,316);
  cut(1624,305,1644,292,1684,299);
  cut(1668,322,1650,286);
  head(1681,394,1,false);

  // Soften the transition from relief to the flat ground and the
  // intersections between strokes. Retain the measured high point.
  const raw=surface.slice();
  let peak=0;
  // Keep the outside ring of vertices below the slab, even where
  // smoothing a heel would otherwise raise its last sample.
  for(let i=2*w;i<raw.length-2*w;i++){
    const cross=raw[i-1]+raw[i+1]+raw[i-w]+raw[i+w];
    surface[i]=(raw[i]*6+cross)*.1;
    peak=Math.max(peak,surface[i]);
  }
  for(let i=0;i<surface.length;i++)surface[i]=surface[i]<.75?0:surface[i]*field.depth*1000/peak;

  // A hand's width of marble occludes the narrow channels between folds.
  // The average sine of the local horizon over eight bearings approximates
  // that loss of sky without extra faces or a second material.
  const offsets=[];
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)if(u||v){
    const pitch=step*Math.hypot(u,v);
    offsets.push([u+v*w,pitch]);
  }
  function recess(i,r){
    let shade=0;
    for(const [d,pitch] of offsets){
      let slope=0;
      for(const k of [1,2,4,7]){
        const rise=(surface[i+k*d]??0)-r;
        slope=Math.max(slope,rise/(k*pitch));
      }
      shade+=slope/Math.sqrt(1+slope*slope);
    }
    return shade/offsets.length;
  }

  // Stitch only cells carrying relief. Their boundary vertices pass
  // 1.5 mm into the existing marble field to avoid coplanar triangles.
  const ids=new Int32Array(surface.length).fill(-1);
  const vertex=i=>{
    if(ids[i]>=0)return ids[i];
    const x=i%w,y=Math.floor(i/w),r=surface[i];
    // A Sobel stencil follows diagonal folds as well as vertical ones.
    const a=surface[i-w-1]-surface[i+w+1],b=surface[i+w-1]-surface[i-w+1];
    const nx=(a+b+2*(surface[i-1]-surface[i+1]))*.25;
    const ny=(a-b+2*(surface[i-w]-surface[i+w]))*.25;
    const pit=(surface[i-1]+surface[i+1]+surface[i-w]+surface[i+w])/4-r;
    const wear=[.09+Math.min(.72,recess(i,r)*.96+Math.max(0,pit)*.026),.03,0,0];
    return ids[i]=mb.v((x*step)/1000-(field.B+field.C)/2,field.base+y*step/1000,
      field.face+(r?r/1000:-.0015),nx,ny,2*step,wear);
  };
  for(let y=1;y<h-2;y++)for(let i=y*w+1;i<(y+1)*w-2;i++){
    if(surface[i]||surface[i+1]||surface[i+w]||surface[i+w+1])
      mb.q(vertex(i),vertex(i+1),vertex(i+w+1),vertex(i+w));
  }
}
