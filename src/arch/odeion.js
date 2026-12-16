// South slope, local +Z faces the porch. The internal grid gives the bay
// spacing. This reconstruction of the elevations and finishes is interpretive.
import {bearingToRotY} from '../geo/enu.js';

export function odeionPlan({W,L}){
  const bay=6.15,back=L/2-bay,thickness=W-10*bay;
  const axis=L/2-thickness/2;
  const doors=[];
  for(const s of [-1,1]){
    doors.push({x:s*bay/2,z:back,angle:0,w:3.25,h:4.9},
      {x:s*W/2,z:0,angle:s*Math.PI/2,w:3.20,h:4.8});
  }
  const columns=Array.from({length:9},(_,i)=>(i-4)*bay);
  const edgeX=W/2+3.5,edgeZ=L/2+3.5;
  const walls=[
    [0,-bay/2,W+.22,L-bay+.22,'hall'],
    [0,-edgeZ+.23,2*edgeX,.46,'parapet'],
    [edgeX-.23,0,.46,2*edgeZ,'parapet'],
  ];
  for(const s of [-1,1]){
    walls.push([s*5*bay,(L-bay)/2,thickness,bay,'return'],
      [s*5*bay,axis,thickness+.3,thickness+.42,'anta'],
      [s*(edgeX+4.2)/2,edgeZ-.23,edgeX-4.2,.46,'parapet'],
      [-edgeX+.23,s*(edgeZ+3.9)/2,.46,edgeZ-3.9,'parapet']);
  }
  for(const {x,z,w,angle} of doors){
    const extent=w+.64;
    walls.push([x+Math.sin(angle)*.236,z+Math.cos(angle)*.236,
      angle ? .472 : extent,angle ? extent : .472,'jamb']);
  }
  return {W,L,bay,back,thickness,axis,columns,doors,walls};
}

// Match makeSiteGroup's nine terrain samples and 65 cm perimeter margin.
// Test against the rendered group's actual elevation in test/odeion.test.mjs.
export function odeionLevel({enu:[x,z],W,L,bearingDeg},heightAt){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  let top=heightAt(x,z)+.5;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const u=i*(W+5.7),v=j*(L+5.7);
    top=Math.max(top,heightAt(x+c*u+s*v,z-s*u+c*v)+.48);
  }
  return top;
}

export function odeionFlights({W,L},fantasy=false){
  const common={topY:-.78,riserH:.19,treadD:.35,cheekWidth:.64,joint:fantasy ? .014 : 0};
  return [
    {...common,lx:-(W/2+3.45),lz:0,dirX:-1,dirZ:0,width:6.6,maxSteps:60,
      name:'odeion-of-pericles-west-staircase'},
    {...common,lx:0,lz:L/2+3.45,dirX:0,dirZ:1,width:7.4,maxSteps:fantasy ? 60 : 104,
      name:'odeion-of-pericles-south-staircase'},
  ];
}

// Match the three terrain probes under each tread in addErgonomicApproachStairs.
// Short sections follow the coping so an overhead camera can pass behind it.
export function odeionCheeks(spec,floor,heightAt){
  const [x,z]=spec.enu,a=bearingToRotY(spec.bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const walls=[];
  for(const flight of odeionFlights(spec)){
    const {lx,lz,dirX,dirZ,width,cheekWidth,topY,riserH,treadD,maxSteps}=flight;
    let n=0;
    for(;n<maxSteps;n++){
      const along=(n+.5)*treadD;
      const grade=across=>{
        const u=lx+dirX*along-dirZ*across,v=lz+dirZ*along+dirX*across;
        return heightAt(x+c*u+s*v,z-s*u+c*v)-floor;
      };
      if(topY-n*riserH<=Math.min(grade(-width/2),grade(0),grade(width/2))-.12)break;
    }
    for(let i=0;i<n;i+=4){
      const start=i*treadD-(i===0 ? .39 : 0);
      const end=Math.min(i+4,n)*treadD+(i+4>=n ? .28*treadD+.61 : 0);
      const along=(start+end)/2,span=end-start,cap=cheekWidth+.24;
      for(const side of [-1,1]){
        const across=side*(width+cheekWidth)/2;
        walls.push({x:lx+dirX*along-dirZ*across,z:lz+dirZ*along+dirX*across,
          w:dirX ? span : cap,d:dirZ ? span : cap,top:floor+topY-i*riserH+(i===0 ? 1.22 : .87)});
      }
    }
  }
  return walls;
}
