// Runtime charts for existing emitters. No extra scene nodes, per-fire
// materials, lights or changes to positions in the reconstruction.
import {BufferAttribute,NormalBlending,Vector3} from 'three';
import {declareFinish,finishOf} from './finish.js';
import {roleOf} from '../core/roles.js';


// Extract one foot and scale per group of intersecting vanes, even where
// the monument builder has merged several bowls into a single draw.
// Only the first plane is needed as a raster surface for the ray integral.
function chart(g,vanes,vertices,rise,lift){
  const {position:p,uv}=g.attributes;
  const group=vanes*vertices;
  if(!p||!uv||!p.count||p.count%group)return '';
  if(g.hasAttribute('fireSeat'))return 'hearthFire';
  const data=new Float32Array(4*p.count);
  const lo=new Vector3(),hi=new Vector3();
  for(let start=0;start<p.count;start+=group){
    let a=false,b=false,top=-Infinity;
    for(let i=start;i<start+vertices;i++){
      top=Math.max(top,p.getY(i));
      if(uv.getY(i)!==0)continue;
      if(uv.getX(i)===0){lo.fromBufferAttribute(p,i);a=true;}
      if(uv.getX(i)===1){hi.fromBufferAttribute(p,i);b=true;}
    }
    if(!a||!b||top<=lo.y)return '';
    const h=top-lo.y, foot=lo.lerp(hi,.5);
    for(let i=start;i<start+vertices;i++){
      data[4*i]=foot.x;
      data[4*i+1]=foot.y+h*lift;
      data[4*i+2]=foot.z;
      data[4*i+3]=h*rise;
    }
  }
  g.setAttribute('fireSeat',new BufferAttribute(data,4));
  return 'hearthFire';
}

// A maker of crossed planes states their layout (finish.vanes), whatever it calls the material.
export function brazierFinish(source,mesh,{variant,vanes}=finishOf(source,mesh),look=roleOf(mesh).look){
  const g=mesh.geometry;
  if(vanes)return chart(g,vanes.planes,vanes.corners,vanes.rise,vanes.lift);
  switch(variant){
    case 'braziers':
      return chart(g,6,g.index?32:126,1.13,-.028);
    case 'campFire':
      // The camp kettles start 62 cm above the fire ring. Leave air
      // below their floors. Gate cups use the same source but no pot.
      return mesh.isInstancedMesh?(chart(g,3,108,.455,.105)&&'potFire'):chart(g,3,108,1.1,.025);
    case 'altarFire':
      if(look==='greatFire')return chart(g,3,108,1.01,.042)&&'altarFire';
      if(look==='altarFire')return chart(g,3,90,1.07,.022);
      return chart(g,4,108,1.13,.063);
    default:return '';
  }
}

const varyings=/* glsl */ `
  uniform float fireTime;
  varying vec3 fireLocal;
  varying vec3 fireEye;
  varying vec2 firePhase;
`;

const proxy=/* glsl */ `
  mat4 seat=modelMatrix;
  #ifdef USE_INSTANCING
    seat=seat*instanceMatrix;
  #endif
  vec3 foot=(seat*vec4(fireSeat.xyz,1.)).xyz;
  float height=max(.001,fireSeat.w*length(seat[1].xyz));
  vec2 root=foot.xz-fireOrigin.xz;
  float phase=dot(root,vec2(1.347,2.163));
  firePhase=vec2(phase, sin(phase*1.878));
  vec3 center=foot+vec3(0.,.50*height,0.);
  vec3 facing=normalize(cameraPosition-center);
  vec3 across=normalize(vec3(facing.z,0.,-facing.x)+vec3(1e-6,0.,0.));
  vec3 up=cross(facing,across);
  // The plane only bounds the ray bundle. Shading lives in world axes.
  vec3 offset=(uv.x-.5)*1.65*across+(uv.y-.5)*1.8*up;
  fireLocal=vec3(0.,.50,0.)+offset;
  fireEye=(cameraPosition-foot)/height;
  vec4 mvPosition=viewMatrix*vec4(center+height*offset,1.);
  gl_Position=projectionMatrix*mvPosition;
  if(fireSeat.w==0.)gl_Position=vec4(2.,2.,2.,1.);
`;

const volume=/* glsl */ `
  uniform highp sampler3D fireHeat;
  uniform highp sampler3D fireEddies;
  uniform float fireWidth;
  uniform float fireGrill;
  uniform float fireLoaded;
  vec3 brick(float i){
    return vec3(mod(i,4.),mod(floor(i*.25),5.),floor(i*.05))/vec3(4.,5.,4.);
  }
  // Integrate an emission / absorption field front to back. Voxel
  // coordinates stop half a texel shy of the next frame in every axis.
  vec4 burn(vec3 eye,vec3 ray,float phase,float speed,float t){
    eye.xz/=fireWidth;
    ray=normalize(ray*vec3(1./fireWidth,1.,1./fireWidth));
    vec3 inv=1./(sign(ray)*max(abs(ray),vec3(.00001))+vec3(.000001));
    vec3 a=(vec3(-.53,0.,-.53)-eye)*inv;
    vec3 b=(vec3(.53,1.,.53)-eye)*inv;
    vec3 nearT=min(a,b),farT=max(a,b);
    float first=max(0.,max(nearT.x,max(nearT.y,nearT.z)));
    float last=min(farT.x,min(farT.y,farT.z));
    if(last<=first)return vec4(0.);
    float frame=mod(t*32.+phase*13.,80.);
    vec3 A=brick(floor(frame)),B=brick(mod(floor(frame)+1.,80.));
    float lerpT=fract(frame);
    vec4 sum=vec4(0.);
    // Densely sample the longest column. A jittered lower sample count
    // leaves a screen-door pattern on the hottest moving edges.
    float stepLength=(last-first)/32.;
    vec3 p=eye+ray*(first+stepLength*.5);
    float base=.256+.024*speed+.026*sin(t*5.1+phase);
    for(int i=0;i<32;i++,p+=ray*stepLength){
      float h=p.y;
      vec2 drift=vec2(.054,-.022)*h*h;
      // Rising sub-voxel folds keep the thin edges moving as a sheet.
      vec3 w=p*vec3(.29,.15,.29)+vec3(.012,-.119,.021)*t;
      w.xz+=h*vec2(.027*sin(13.*h-9.*t+phase),.022*cos(11.*h-7.*t-phase));
      vec4 swirl=textureLod(fireEddies,w+fract(phase*.193),0.)-.5;
      vec4 fine=textureLod(fireEddies,2.92*w+.112*swirl.xyz-vec3(0.,t*.079,0.),0.)-.5;
      vec3 q=vec3((p.xz-drift)*1.08+.5,h*.91).xzy;
      q+=vec3(.15,.26,.15)*swirl.xyz+vec3(.047,.08,.047)*fine.xyz;
      float edge=1.-smoothstep(.39,.5,max(abs(q.x-.5),abs(q.z-.5)));
      vec3 uvw=(.5+clamp(q,0.,1.)*vec3(19.,27.,19.))/vec3(80.,140.,80.);
      float temp=mix(textureLod(fireHeat,A+uvw,0.).r,textureLod(fireHeat,B+uvw,0.).r,lerpT);
      temp=mix(max(0.,.78-length(q.xz-.5)*1.9-h*.69),temp,fireLoaded);
      float flame=temp-base+.34*fine.w+.44*swirl.w-.10*smoothstep(.74,1.,h);
      float skin=smoothstep(-.010,.026,flame);
      float core=smoothstep(.150,.56,flame);
      float fade=edge*smoothstep(0.,.040,h)*(1.-smoothstep(.78,.99,h));
      float opacity=1.-exp(-stepLength*fade*(skin*4.6+core*7.4));
      vec3 heat=mix(vec3(1.12,.065,.003),vec3(2.68,.35,.010),smoothstep(-.008,.20,flame));
      heat=mix(heat,vec3(5.20,2.24,.26),core);
      sum+=(1.-sum.a)*opacity*vec4(heat,1.);
    }
    return sum;
  }
`;

const shade=/* glsl */ `
  vec3 ray=normalize(fireLocal-fireEye);
  float phase=firePhase.x;
  float t=fireTime*(1.+.138*firePhase.y);
  vec4 fire=burn(fireEye,ray,phase,firePhase.y,t);
  // Feather the intersection at the top of the broad, flat grill. The
  // deep metal cups already hide their contact with the fuel.
  fire*=mix(1.,smoothstep(-.005,.075,fireLocal.y),fireGrill);
  // Pinpricks of incandescent ash accelerate off the bed and cool.
  // Keep their coverage stable as they go below a pixel.
  float pixel=max(.001,length(fwidth(fireLocal)));
  for(int i=0;i<4;i++){
    float seed=phase+float(i)*13.62;
    float cycle=t*(.63+.088*float(i))+seed;
    float age=fract(cycle),start=seed+floor(cycle)*2.19;
    vec3 ash=vec3(.24*sin(start)+age*(.08+.085*sin(age*6.+start)),
      .11+age*(1.02+.16*cos(start)),.23*cos(start*1.3)+.045*sin(age*8.+start));
    float distanceToRay=length(cross(ash-fireEye,ray));
    float radius=max(.0039,pixel*.53);
    float spark=1.-smoothstep(.19,1.,distanceToRay/radius);
    spark*=smoothstep(.13,.36,age)*(1.-smoothstep(.57,.91,age))*.0039/radius;
    fire+=spark*(1.-fire.a)*vec4(7.1,1.8,.07,1.);
  }
  if(fire.a<.002)discard;
  diffuseColor=vec4(fire.rgb/fire.a,fire.a*opacity);
`;

export function installBrazier(material,clock,origin,field,kind){
  material.blending=NormalBlending;
  material.forceSinglePass=true;
  material.depthWrite=false;
  material.transparent=true;
  material.customProgramCacheKey=()=>'athens/openember-hearth-v1';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{fireTime:clock,fireOrigin:origin,
      fireHeat:{value:field.texture},fireLoaded:field.ready,fireEddies:{value:field.eddies},
      fireWidth:{value:kind==='potFire'?1.55:1},fireGrill:{value:kind==='altarFire'?1:0}});
    shader.vertexShader=varyings+'uniform vec3 fireOrigin;\nattribute vec4 fireSeat;\n'+
      shader.vertexShader.replace('#include <project_vertex>',proxy);
    shader.fragmentShader=varyings+volume+
      shader.fragmentShader.replace('#include <color_fragment>',shade);
  };
}

// The camp uses a single, otherwise unpainted cylinder under each pot.
// Keep the heat in the cracks and leave a cool collar of ash at the rim.
export function installCampCoals(material,clock){
  material.name='Long Walls · cooking embers';declareFinish(material,{kind:'ember'});
  material.customProgramCacheKey=()=>'athens/cooking-embers-v1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.fireTime=clock;
    const common='varying vec3 coalLocal;\n';
    shader.vertexShader=common+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncoalLocal=position;');
    shader.fragmentShader=common+/* glsl */ `
      uniform float fireTime;
      float charcoal(vec2 p){
        vec2 u=fract(p*vec2(.1317,.3871));
        u+=dot(u.yx,u+13.17);
        return fract(u.x*u.y*11.4);
      }
      float dust(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(charcoal(i),charcoal(i+vec2(1.,0.)),f.x),
          mix(charcoal(i+vec2(0.,1.)),charcoal(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',/* glsl */ `
      vec2 p=coalLocal.xz+vec2(.17,-.21)*coalLocal.y;
      float g=dust(p*94.),c=dust(p*29.+g*.59),d=dust(p*10.);
      float beat=.72+.24*sin(fireTime*3.+12.*d+4.*c);
      float heat=1.-smoothstep(.21,.55,length(coalLocal.xz)+.22*(d-.5));
      float gap=smoothstep(.49,.77,c*.7+g*.3)*heat;
      vec3 ash=mix(vec3(.004,.002,.001),vec3(.042,.030,.021),g*g*(1.-heat));
      vec3 ember=mix(vec3(.18,.009,.001),vec3(1.21,.124,.004),gap);
      diffuseColor=vec4(ash+ember*beat*gap+vec3(.049,.004,.001)*heat*d,1.);
    `);
  };
}

export function fireReceiver(source,mesh,kind,variant=finishOf(source,mesh).variant,look=roleOf(mesh).look){
  if(kind==='bronze'&&look==='bowl')return 'bowl';
  if(look!=='camp')return '';
  const g=mesh.geometry;
  if(!g.index&&variant==='campTimber'&&g.attributes.position?.count===558)return 'kettle';
  if(g.attributes.surf)return 'ring'; // field stones from the kit (camp-dwellings.js)
  return '';
}

// Add only the near response of the bronze, hearth stones and pot to
// their own flame. No extra lights or changes to the shared GI atlas.
export function installFirelight(material,{afTime,afOrigin,afNight},receiver){
  const finish=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'/firelight/'+receiver;
  material.onBeforeCompile=(shader,renderer)=>{
    finish.call(material,shader,renderer);
    const common='varying vec3 bowlLight;\n';
    Object.assign(shader.uniforms,{bowlClock:afTime,bowlOrigin:afOrigin,bowlDusk:afNight});
    shader.vertexShader=common+'uniform float bowlClock;\nuniform vec3 bowlOrigin;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',/* glsl */ `
        #include <begin_vertex>
        mat4 vessel=modelMatrix;
        #ifdef USE_INSTANCING
          vessel=vessel*instanceMatrix;
        #endif
        float phase=dot(vessel[3].xz-bowlOrigin.xz,vec2(1.347,2.163));
        float t=bowlClock*(1.+.138*sin(phase*1.878));
        vec3 toFlame=vec3(.056*sin(phase+5.*t),${receiver==='bowl'?'.57':'.34'},.05*cos(t*8.+phase))-position;
        bowlLight.x=max(0.,dot(normal,normalize(toFlame)))*
          ${receiver==='bowl'?'smoothstep(.13,.29,position.y)':'.102/(.07+dot(toFlame,toFlame))'};
        bowlLight.y=.8+.16*sin(t*5.1+phase)+.09*cos(11.*t+phase*2.);
        // Three unindexed beams, the lathed pot with two floor faces,
        // then its suspension. Only the pot carries soot over fired clay.
        bowlLight.z=${receiver==='kettle'?'float(gl_VertexID>=108 && gl_VertexID<486)*(1.+smoothstep(.59,1.03,position.y))':'0.'};
      `);
    shader.fragmentShader=common+'uniform float bowlDusk;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(bowlLight.z>.5){
          diffuseColor.rgb=mix(vec3(.013,.009,.007),vec3(.172,.051,.018),bowlLight.z-1.);
          roughnessFactor=.91;
        }`)
      .replace('#include <opaque_fragment>',/* glsl */ `
        outgoingLight+=vec3(.25,.059,.009)*bowlLight.x*bowlLight.y*(.69+.76*bowlDusk);
        #include <opaque_fragment>
      `);
  };
}
