// Every program of the city keeps the lights it was last given, and three.js
// gives them anew whenever it changes from one program to the next: sixteen
// lamps to nearly two hundred programs, over three thousand messages a frame.
// The lights do not change while one picture is drawn, so each program is told
// once. A lamp in a temple reaches some ten metres: when nothing in the picture
// lies within its reach it counts as out, and of a lamp that is out a program
// needs to hear only once that it is out.
import {Frustum,Sphere} from 'three';

const NIGHT={r:0,g:0,b:0,isColor:true},FAR=.02; // ten metres of light, half a kilometre away
const sight=new Frustum(),reach=new Sphere();
/** Whether light of the lamp can fall on anything that this eye sees. The lamp is given as the eye sees it. */
export function lampReaches(l,planes){
  const c=l.color;if(c.r===0&&c.g===0&&c.b===0)return false;
  if(!(l.distance>0))return true;
  reach.center.copy(l.position);const d=reach.center.length();
  if(d>l.distance&&l.distance<d*FAR)return false;
  // The four sides only: a mirror tilts the near plane, and that bends the far one.
  for(let i=0;i<4;i++)if(planes[i].distanceToPoint(reach.center)<-l.distance)return false;
  return true;
}
const GROUPS=new Set(['ambientLightColor','lightProbe','directionalLights','directionalLightShadows','directionalShadowMatrix','hemisphereLights',
  'pointLights','pointLightShadows','pointShadowMatrix','spotLights','spotLightShadows','spotLightMatrix','rectAreaLights']);

export function rememberLights(renderer){
  const stats={told:0,spared:0,dark:0,quiet:false},draw=renderer.render,steps=renderer.renderSteps;
  let kind=null,picture=0,count=0,eye=null,seen=0;const near=[];
  const dark={position:null,color:NIGHT,distance:0,decay:0};
  // three.js does not hand out the class that sends the values. Any program has it.
  function adopt(){
    const p=renderer.info.programs?.[0];if(!p)return;
    kind=p.getUniforms().constructor;if(kind.lights)return;
    const lamps=(gl,u,list,textures)=>{
      if(seen!==picture){
        seen=picture;sight.setFromProjectionMatrix(eye.projectionMatrix,eye.coordinateSystem,eye.reversedDepth);
        for(let i=0;i<list.length;i++)near[i]=lampReaches(list[i],sight.planes);
      }
      for(const one of u.seq){
        const l=list[one.id],lit=near[one.id];
        if(!lit&&one.out){stats.dark++;continue}
        if(lit)one.setValue(gl,l,textures);
        else{dark.position=l.position;dark.distance=l.distance;dark.decay=l.decay;one.setValue(gl,dark,textures)}
        one.out=!lit;
      }
    };
    kind.lights=stats;
    kind.upload=(gl,seq,values,textures)=>{
      for(let i=0,n=seq.length;i!==n;++i){
        const u=seq[i],v=values[u.id];
        if(v.needsUpdate===false)continue;
        // Lists that count their own changes (uniform-memory.js).
        const stamp=v.value?.stamp;
        if(stamp!==undefined){
          if(u.from===v.value&&u.stamp===stamp){stats.spared++;continue}
          u.from=v.value;u.stamp=stamp;
        }
        let light=u.light;if(light===undefined)light=u.light=GROUPS.has(u.id);
        if(!light||!picture){u.setValue(gl,v.value,textures);continue}
        if(u.picture===picture&&u.from===v.value){stats.spared++;continue}
        u.picture=picture;u.from=v.value;stats.told++;
        if(u.id==='pointLights'&&u.seq)lamps(gl,u,v.value,textures);
        else u.setValue(gl,v.value,textures);
      }
    };
  }
  // A picture within a picture (a reflection, a portrait) has lights of its own.
  renderer.render=function(scene,camera){
    // A plain sheet over the whole screen has no lights, and leaves the others theirs.
    if(stats.quiet)return draw.call(this,scene,camera);
    if(!kind)adopt();
    const outer=picture,before=eye;picture=++count;eye=camera;
    try{return draw.call(this,scene,camera)}finally{picture=outer&&++count;eye=before}
  };
  // The same picture, drawn in pieces (between.js). Whoever drew something else with lights meanwhile has taken a number.
  if(steps)renderer.renderSteps=function*(scene,camera){
    if(!kind)adopt();
    const work=steps.call(this,scene,camera);let mine=++count;
    try{
      for(;;){
        if(count!==mine)mine=++count;
        const outer=picture,before=eye;let r;picture=mine;eye=camera;seen=0;
        try{r=work.next()}finally{picture=outer;eye=before}
        if(r.done)return;
        yield r.value;
      }
    }finally{work.return?.()}
  };
  return renderer.lightMemory=stats;
}
