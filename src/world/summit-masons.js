// Loose workpieces for the sanctuary approaches. The locations are scenic.
// The 11 cm timber fitting and the 3 cm pin follow the Acropolis Museum
// example (inventory 20412). Blocks at the different sites vary in size.
import {Mesh} from 'three';
import {MeshBuilder,box,lathe,tube} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';

export const masons=[
  {x:-46.4,z:12.5,rotY:-.45,r:.51,h:.86},
  {x:-58,z:-56,rotY:.35,r:.48,h:.79},
  {x:27.9,z:-48,rotY:.85,r:.535,h:.91}
];

// Both yards are scenic. Keep the eastern yard outside the solid west
// stair of the Odeion, beyond the kerb of the festival path.
export const theatreMasons=[
  {x:62,z:146.22,rotY:.42,r:.50,h:.86},
  {x:144.4,z:146.62,rotY:-.08,r:.47,h:.81},
];

export function workpieces({r,h}){
  return [
    {kind:'upright',x:-.86,z:.23,w:r,d:r,h},
    {kind:'side',x:.37,z:-.50,w:h/2,d:r,h:r*2},
    {kind:'blocks',x:.83,z:.62,w:.64,d:.37,h:.64}
  ];
}

// The recess is open on both ends of the loose drum. A ring of faces
// around the square keeps the socket legible on the exposed vertical face.
function drum(stone,r,h){
  const count=40;
  lathe(stone,[
    [.115,.005,.26],[r-.092,.005,.24],[r-.082,0,.12,.55,true],
    [r-.02,0,.14,.68,true],[r,.021,.10,.84,true],
    [r,h-.021,.08,.18,true],[r-.02,h,.07,.71,true],
    [r-.082,h,.08,.44,true],[r-.092,h-.005,.25],[.115,h-.005,.27]
  ],count,{streak:.13});
  const square=.056;
  for(const side of [-1,1]){
    const y=side>0?h-.005:.005;
    const edge=i=>{
      const a=2*Math.PI*i/count,c=Math.cos(a),s=Math.sin(a);
      const k=square/Math.max(Math.abs(c),Math.abs(s));
      return [[.115*c,y,.115*s],[k*c,y,k*s],[k*c,y-side*.060,k*s]];
    };
    for(let i=0;i<count;i++){
      const a=edge(i),b=edge(i+side);
      stone.quadP(a[0],a[1],b[1],b[0],[.24,.2,.19,0]);
      stone.quadP(a[1],a[2],b[2],b[1],[.82,.1,.23,0]);
    }
    const bottom=y-side*.060;
    stone.quadP([-square,bottom,side*square],[square,bottom,side*square],
      [square,bottom,-side*square],[-square,bottom,-side*square],[.94,.02,.05,0]);
  }
}

// A continuous line laid in five turns, with the loose end carried
// around the arris of the upper block and hanging against its face.
function liftingLine(m){
  tube(m,(t,p)=>{
    const a=(1-t)*10*Math.PI+Math.PI;
    p[0]=(.15+.25*t)*Math.cos(a);
    p[1]=.655+.0008*Math.sin(7*a);
    p[2]=(.055+.158*t)*Math.sin(a);
  },.0145,180,8,{aux:[.31,.2,.4,0]});
  tube(m,(t,p)=>{
    if(t<.5){
      const u=t*2;
      p[0]=-.4-.017*u;
      p[1]=.655;
      p[2]=.273*u;
    }else if(t<.6){
      const a=(t-.5)*5*Math.PI;
      p[0]=-.417;
      p[1]=.619+.036*Math.cos(a);
      p[2]=.273+.036*Math.sin(a);
    }else{
      const u=(t-.6)*2.5;
      p[0]=-.417-.009*u;
      p[1]=.619-.212*u;
      p[2]=.309-.004*u;
    }
  },.0145,30,8,{aux:[.32,.2,.4,0]});
}

export function buildMasons(ground,marble,timber){
  return yards(masons,'acropolis',ground,marble,timber);
}

export function buildTheatreMasons(ground,marble,timber,obstacles){
  return yards(theatreMasons,'theatre',ground,marble,timber,obstacles);
}

function yards(sites,district,ground,marble,timber,obstacles){
  const stone=new MeshBuilder(),wood=new MeshBuilder();
  for(const site of sites){
    const {r,h,rotY}=site,c=Math.cos(rotY),s=Math.sin(rotY);
    const grade=(x,z)=>ground(site.x+x*c+z*s,site.z-x*s+z*c);
    for(const part of workpieces(site)){
      const {x,z,w,d,kind}=part;
      // Lay each pair of timber bearers level on its own patch of rock.
      // The adjacent workpiece may be a full riser higher on this grade.
      const corners=[-1,1].flatMap(a=>[-1,1].map(b=>grade(x+a*w,z+b*d)));
      const y=Math.max(...corners)+.085,under=Math.min(...corners)-y-.018;
      // A separate footprint for each workpiece leaves the cart lane
      // open. The timbers extend 34 mm beyond both ends.
      obstacles?.push({cx:site.x+x*c+z*s,cz:site.z-x*s+z*c,rotY,
        halfW:w,halfD:d+.034,minY:y+under,maxY:y+part.h+(kind==='upright' ? .055 : 0),
        tag:'prop:theatre-stonework',blocksCamera:false});
      for(const m of [stone,wood])m.push().translate(site.x,y,site.z).rotateY(rotY).translate(x,0,z);
      for(const side of [-1,1]){
        const u=side*w*.61;
        box(wood,[u-.068,under,-d-.034],[u+.068,0,d+.034],.008,[.24,.3,.1,0]);
        if(kind==='side'){
          const inner=.255,stop=r-Math.sqrt(r*r-inner*inner);
          for(const edge of [-1,1]){
            const mid=edge*(inner+.086);
            box(wood,[u-.061,0,mid-.086],[u+.061,stop,mid+.086],.003,[.14,.4,.11,0]);
          }
        }
      }
      if(kind==='upright'){
        drum(stone,r,h);
        box(wood,[-.055,h-.065,-.055],[.055,h-.005,.055],.002,[.14,.34,.16,0]);
        wood.push().translate(0,h-.005,0);
        lathe(wood,[[.015,0],[.015,.058],[.013,.060]],14,{capTop:true});
        wood.pop();
      }else if(kind==='side'){
        stone.push().translate(-h*.5,r,0).rotateZ(-Math.PI/2);
        drum(stone,r,h);
        stone.pop();
      }else{
        box(stone,[-w,0,-d],[w,.36,d],.014,[.21,.51,.17,0]);
        stone.push().rotateY(-.09);
        box(stone,[-w+.06,.36,-d+.07],[w-.05,.64,d-.08],.009,[.10,.47,.13,0]);
        // Excess marble left on the ends for hoisting, to be removed
        // when the block has been set in its course.
        for(const side of [-1,1]){
          const end=side*(w-.026);
          box(stone,[end-.064,.46,-.11],[end+.064,.57,.11],.014,[.32,.63,.02,0]);
        }
        stone.pop();
        if(site===masons[0]){
          wood.push().rotateY(-.09);
          liftingLine(wood);
          wood.pop();
        }
      }
      stone.pop();
      wood.pop();
    }
  }
  return [[stone,marble,'drums'],[wood,timber,'supports']].map(([m,mat,name])=>{
    const geo=m.geometry();
    ensureStoneUV(geo);
    const mesh=new Mesh(geo,mat);
    mesh.name=district+':masons-'+name;
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  });
}
