// The Archaic temple remained in the sanctuary in 406. Two columns stand
// between long projecting side walls. See docs/DIONYSOS_TEMPLE.md.
import {declareFinish} from '../materials/finish.js';
import {Matrix4,MeshStandardNodeMaterial} from 'three/webgpu';
import {Building} from './build.js';
import {MeshBuilder,boxC} from './geom.js';
import {Run,doricRun,pediment,tiledRoof} from './entablature.js';
import {triglyphCentres} from './temple.js';
import {columnGeometry,columnInfo} from './orders.js';
import {ensureStoneUV} from './temple-distance.js';
import {marbleMaterial} from '../materials/marble.js';
import {archaicDionysusPlan} from './dionysos-temple-plan.js';
import {dionysosImage} from './dionysos-dressing.js';
import {frames,paintings} from '../world/paintings.js';

export function buildArchaicDionysus(ground){
  const p=archaicDionysusPlan(ground);
  const {x,z,rotY,W,L,ax,end,porchZ,wall,height:H,diameter:D,floor,stair}=p;
  const B=new Building('ArchaicTempleOfDionysus',{variant:'poros',detail:.72,seed:40617});
  const limestone=B.mb.limestone=new MeshBuilder();
  const wood=B.mb.timber=new MeshBuilder();
  const poros=B.marble;
  // Bedded courses with offset joints. The height exposed on the south
  // changes with the slope. All four returns extend below local ground.
  const baseRows=Math.ceil((floor-p.low+.21)/.36);
  for(let j=0;j<baseRows;j++){
    const y=-.41-.36*j;
    for(const sign of [-1,1]){
      const n=j%2?6:5,b=(W+.36)/n;
      for(let i=0;i<n;i++)boxC(limestone,(i-(n-1)/2)*b,y,sign*(L/2-.23),b-.004,.358,.82,.012);
      const m=j%2?8:9,d=(L-1.28)/m;
      for(let i=0;i<m;i++)boxC(limestone,sign*(W/2-.23),y,(i-(m-1)/2)*d,.82,.358,d-.004,.012);
    }
  }
  // Finish the foundation with a flush, fully supported limestone bed.
  // The wall footing is 18 cm wider around it and sits below its soffit.
  const bed=.23;
  // The joint between two slabs ends on the packing course. Without
  // continuous bedding the foot sampler can see bare earth in a seam.
  boxC(limestone,0,-bed/2-.013,0,W-.005,bed,L-.005,0);
  for(let j=0;j<12;j++){
    const n=j%2?6:5;
    for(let k=0;k<n;k++)boxC(limestone,(k-(n-1)/2)*W/n,-bed/2,(j-5.5)*L/12,W/n-.003,bed,L/12-.003,.005);
  }
  // Poros wall courses. Long walls project beyond the cross-wall and
  // terminate in squared antae on the axis of the two freestanding shafts.
  const doorW=1.94,doorH=H*7/10;
  function course(y,h,a,b,v,t,odd){
    const n=Math.max(1,Math.round((b-a)/1.16));
    const pitch=(b-a)/n;
    let start=a;
    for(let i=0;i<n+(odd?1:0);i++){
      const stop=Math.min(b,a+(i+(odd?.5:1))*pitch);
      boxC(poros,(start+stop)/2,y,v,stop-start-.003,h-.002,t,.007);
      start=stop;
    }
  }
  for(let j=0;j<10;j++){
    const y=H*(j+.5)/10,h=H/10;
    for(const sign of [-1,1]){
      poros.push().translate(sign*ax,0,0).rotateY(-Math.PI/2);
      course(y,h,-end-wall/2,end-.365,0,wall,j%2);
      poros.pop();
      if(j<7)course(y,h,sign<0?-ax+wall/2:doorW/2,sign<0?-doorW/2:ax-wall/2,porchZ,wall,j%2);
    }
    course(y,h,-ax+wall/2,ax-wall/2,-end,wall,j%2);
    if(j>7)course(y,h,-ax+wall/2,ax-wall/2,porchZ,wall,j%2);
    if(j===7){
      boxC(poros,0,y,porchZ,doorW+.87,h-.002,wall+.026,.009);
      for(const sign of [-1,1])boxC(poros,sign*(ax-wall/2+doorW/2+.435)/2,y,porchZ,
        ax-wall/2-doorW/2-.439,h-.002,wall,.008);
    }
  }
  for(const sign of [-1,1]){
    boxC(poros,sign*ax,.113,end,.845,.226,.845,.013);
    for(let j=0;j<8;j++)boxC(poros,sign*ax,.226+(j+.5)*(H-.55)/8,end,.75,(H-.55)/8-.002,.75,.007);
    boxC(poros,sign*ax,H-.272,end,.81,.108,.81,.011);
    boxC(poros,sign*ax,H-.182,end,.865,.072,.865,.01);
    boxC(poros,sign*ax,H-.073,end,.918,.146,.918,.009);
    boxC(wood,sign*.892,doorH/2,porchZ+.141,.156,doorH,.305,.012);
    // The leaves stand open for the festival. A low gate keeps the room.
    for(const m of [wood,B.bronze])m.push().translate(sign*.80,0,porchZ-.10).rotateY(-sign*1.46);
    for(let i=0;i<4;i++)boxC(wood,-sign*(i+.5)*.197,doorH/2,0,.194,doorH-.048,.075,.006);
    for(const r of [.35,1.48,2.59]){
      boxC(wood,-sign*.394,r,.055,.77,.097,.05,.006);
      for(const a of [.088,.70])boxC(B.bronze,-sign*a,r,.087,.035,.035,.031,.006);
    }
    for(const m of [wood,B.bronze])m.pop();
  }
  boxC(limestone,0,.036,porchZ+.2,doorW,.072,.74,.008);
  // A plain timber soffit above the porch. The roof and any surface
  // decoration are conjectural. Do not add a later sculptural group.
  for(let j=0;j<8;j++)boxC(wood,0,H+.085,porchZ+(j+.5)*(end-porchZ)/8,
    ax*2,.17,(end-porchZ)/8-.006,.005);
  const order={order:'doric',height:H,diameter:D,detail:.74,circularFlutes:true};
  const shaft=columnGeometry(order).geometry;
  for(const u of p.columns)B.addInstance('columns',shaft,new Matrix4().makeTranslation(u,0,end));
  const fA=columnInfo(order).abacus*.48,dA=fA*1.82,tw=.44*D,ov=.39*D;
  let yTop;
  for(const [a,b,owner] of [
    [[-ax,end],[ax,end],true],[[ax,end],[ax,-end],false],
    [[ax,-end],[-ax,-end],true],[[-ax,-end],[-ax,end],false],
  ]){
    const run=new Run(a,b),bays=owner?3:6;
    const axes=Array.from({length:bays+1},(_,i)=>run.len*i/bays);
    yTop=doricRun(B,run,{y0:H,D,fA,dA,ov,hA:.72*D,hF:.72*D,hG:.38*D,tw,
      triglyphs:triglyphCentres(axes,fA,tw),axes,owner,detail:.72,seed:40617,plaques:false,gild:0}).yTop;
  }
  const pitch=15*Math.PI/180,hR=.32*D,yEaves=yTop+hR/Math.cos(pitch),xo=ax+fA+ov;
  for(const sign of [-1,1]){
    pediment(B,new Run([-ax*sign,end*sign],[ax*sign,end*sign]),{yBase:yTop,fA,ov,D,pitch,hR,
      acroteria:'none',corners:'none',detail:.72,gild:0});
    boxC(poros,sign*(xo-.14),(yTop+yEaves)/2,0,.28,yEaves-yTop,2*(end+fA),.009);
  }
  const ridge=tiledRoof(B,{xo,z0:-end-fA-ov+.08,z1:end+fA+ov-.08,yEaves,pitch,
    tileW:.58,courseL:.72,antefixes:true,ridgePalmettes:false,gild:0,antefixH:.188});
  // A terrain-fitted east stair, with the same toe and cheeks as the
  // collision plan. Each tread is continuous to the buried support.
  for(let i=0;i<stair.count;i++){
    const y=-(i+1)*stair.rise,v=stair.start+(i+.5)*stair.tread;
    const bottom=p.low-floor-1;
    boxC(limestone,0,y-.099,v,stair.width-.01,.17,stair.tread+.002,0);
    for(let k=-1;k<=1;k++)boxC(limestone,k*stair.width/3,(y+bottom)/2,v,
      stair.width/3-.004,y-bottom,stair.tread+.002,.008);
    for(const sign of [-1,1])boxC(limestone,sign*(stair.width/2+.145),(y+bottom+.245)/2,v,
      .29,y-bottom+.245,stair.tread-.003,.012);
  }
  const group=B.finalize({position:[x,floor,z],rotY,ao:false});
  group.userData.siteTerrain={enu:[x,z],bearingDeg:90,W,L,rotY,c:p.c,s:p.s,y:floor,
    hC:ground(x,z),hMin:p.low,hMax:p.high};
  group.userData.approach={...stair};
  group.userData.archaeology={phase:'Late Archaic',placement:'fitted',form:'Doric distyle in antis',
    hypothetical:['height','wall coursing','roof','door','stairs'],ridge:ridge.yRidge};
  const finishes={
    limestone:marbleMaterial({variant:'limestone',tint:0xc9bea3,coursing:0}),
    timber:declareFinish(new MeshStandardNodeMaterial({name:'dionysus-cedar-timber',color:0x754830,roughness:.88}),{kind:'wood'}),
    roof:declareFinish(new MeshStandardNodeMaterial({name:'dionysus-terracotta',color:0xb7744c,roughness:.91}),{kind:'roof'}),
  };
  for(const mesh of group.children){
    const key=mesh.name.split(':').at(-1);
    if(finishes[key])mesh.material=finishes[key];
    if(key==='marble')mesh.name=group.name+':poros';
    mesh.userData.walkable=key==='limestone';
    if(mesh.userData.walkable)mesh.userData.noMerge=true;
    ensureStoneUV(mesh.geometry);
  }
  group.add(dionysosImage(p));
  // Hephaistos brought home, Pentheus and Lykourgos punished, Ariadne asleep
  // (Paus. 1.20.3). He does not say in which of the two temples they were nor
  // when they were painted; here they hang in the older one, as a conjecture.
  const inner=p.ax-p.wall/2-.09,face=p.porchZ+p.wall/2+.03,seen=[
    {name:'hephaistos-return',at:[-inner,1.2,.55],turn:Math.PI/2},{name:'ariadne',at:[inner,1.2,.55],turn:-Math.PI/2},
    {name:'pentheus',w:1.62,at:[-2.18,1.3,face]},{name:'lykourgos',w:1.62,at:[2.18,1.3,face]}];
  group.add(paintings(seen,{name:'ArchaicTempleOfDionysus:pictures',reach:45}),frames(seen,{name:'ArchaicTempleOfDionysus:picture-frames'}));
  return group;
}
