// The wardrobe and portrait meshes use COLOR_0 as several independent
// masks. Multiplying these channels as RGB turns a lip or clasp into a
// primary colour. Decode them in the same linear space as the TSL cast.
import {Color} from 'three';
import {cornealHighlight} from './attention.js';

const dyes=['aCitChiton','aCitHim','aCitSkin','aCitHair'];

function response({slotName:slot,rig,role,albedo}){
  switch(slot){
    case 'mat_skin':return `
      vec3 skinTint=clamp(vCitBase/vec3(.51,.263,.150),.44,1.35);
      vec3 complexion=${albedo?'diffuseColor.rgb':'vec3(.76,.56,.42)'};
      float redness=clamp(cut.g,0.,1.);
      vec3 flush=mix(vec3(1.),vec3(1.05,.68,.65),redness);
      vec3 stubble=mix(vec3(1.),${rig?.groomed?'vec3(.19,.22,.25)':'vec3(.33,.40,.49)'},clamp(cut.b,0.,1.));
      // The pore field follows the undeformed pose. Filter it out once
      // the projected footprint is larger than the pore spacing.
      vec2 patchUV=vec2(vCitPoint.x-.57*vCitPoint.z,vCitPoint.y+.38*vCitPoint.z);
      float span=length(fwidth(patchUV));
      float pore=(citNoise(369.*patchUV)-.5)*(1.-smoothstep(.0013,.0038,span));
      float pigment=(citNoise(53.*patchUV)-.5)*(1.-smoothstep(.008,.021,span));
      diffuseColor.rgb=complexion*mix(vec3(1.),skinTint,.74)*vec3(.81,.696,.631)
        *flush*stubble*clamp(cut.r,.14,1.)*(1.+.21*pore+.114*pigment);
      // Same bind-space lip crease as lipDepth() in acting.js. The skin
      // stretches with the jaw, so its shadow opens with the same vowel.
      float citLipX=abs(vCitMouth.x);
      float citSeam=vCitMouth.y+.0005-citLipX*.078;
      float citSoft=min(.0012,.45*fwidth(citSeam));
      float citInside=smoothstep(-.028,-.009,vCitMouth.z)*(1.-smoothstep(.010,.023,citLipX))
        *(1.-smoothstep(.00032-citSoft,.00148+citSoft,abs(citSeam)))
        *(.30+.53*vCitMouth.w)*(1.-smoothstep(.002,.008,fwidth(citSeam)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.003,.003),citInside);
      // Retain a little warmth at the silhouette without lighting the
      // shadow side as if it were receiving unobstructed sun.
      float rim=1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.067,.037,.025)*(.46+rim);
    `;
    case 'mat_himation':
    case 'mat_chiton':return `
      vec3 thread=diffuseColor.rgb;
      float hem=1.-smoothstep(.025,.165,vCitPoint.y);
      ${rig?.tailored?`
        vec3 dye=mix(vCitBase,vCitAccent,smoothstep(.12,.88,cut.b));
        vec3 belt=mix(vec3(.101,.043,.014),dye*.23,smoothstep(3.2,3.8,cut.b));
        float gold=smoothstep(1.68,1.99,cut.b)*(1.-smoothstep(2.03,2.34,cut.b));
        vec3 woven=mix(dye,belt,smoothstep(2.,2.38,cut.b))*(thread.r*.51+.54);
        woven=mix(woven,vec3(.616,.354,.108),gold);
        // Follow the warp down each fitted panel, including the turn at
        // the shoulder. Filter each direction independently on edge-on
        // folds, so a distant cloak does not sparkle as it moves.
        vec2 yarn=(vCitUV-vec2(.17,.25))/vec2(.52,.56);
        vec2 cloth=yarn*mix(vec2(.52,.54),vec2(.269,.87),cut.g);
        vec2 footprint=fwidth(cloth);
        vec2 visibleYarn=1.-smoothstep(vec2(.0012),vec2(.0048),footprint);
        float warp=(citNoise(cloth*vec2(332.,38.))-.5)*visibleYarn.x;
        float weft=(citNoise(cloth*vec2(55.,293.)+37.)-.5)*visibleYarn.y;
        float mottling=(citNoise(cloth*vec2(44.,69.))-.5)
          *(1.-smoothstep(.005,.022,length(footprint)));
        float nap=(warp*.31+weft*.23+.17*mottling)*(1.-citPin);
        woven*=clamp(1.+nap,.74,1.24);
        vec3 pin=mix(vec3(.66,.337,.105),vec3(.094,.057,.024),smoothstep(5.25,5.91,cut.b));
        diffuseColor.rgb=mix(woven,pin,citPin)*cut.r;
      `:`
        float chroma=max(max(thread.r,thread.g),thread.b)-min(min(thread.r,thread.g),thread.b);
        vec3 dye=${slot==='mat_himation'?'vCitAccent':role==='hoplite'?'vec3(.56,.13,.11)':'vCitBase'};
        diffuseColor.rgb=mix(thread*dye*1.18,thread*.96,smoothstep(.10,.24,chroma)*.92);
      `}
      diffuseColor.rgb*=mix(.76,1.06,clamp(cut.r,.48,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.52,.39),.19*hem)*(1.-.34*hem);
    `;
    case 'mat_hair':
      if(rig?.combed)return `
        float angle=vCitUV.x*29.+sin(vCitUV.y*5.)*.54;
        float crest=sin(angle)*(1.-smoothstep(1.,4.,fwidth(angle)))*cut.b;
        vec3 hair=(vCitBase*1.23+vec3(.013,.007,.004))*cut.r*(1.+.22*crest);
        vec3 fillet=mix(vCitAccent*.76,vec3(.72,.43,.113),smoothstep(1.04,1.98,cut.g));
        diffuseColor.rgb=${rig.fillet?'mix(hair,fillet*cut.r,smoothstep(.12,.85,cut.g))':'hair'};
      `;
      return `
        vec3 locks=diffuseColor.rgb*clamp(vCitBase*7.5+.63,.58,1.7)+vec3(.014,.009,.005);
        ${rig?.hero?`
          vec3 ribbon=mix(vCitAccent*.84,vec3(.79,.49,.146),smoothstep(.25,.75,cut.g));
          locks=mix(locks,vCitBase*1.6+vec3(.024,.018,.012),.7*(1.-smoothstep(.1,.7,cut.g)));
          locks=mix(ribbon,locks*cut.r,cut.b);
        `:''}
        diffuseColor.rgb=locks;
      `;
    case 'mat_beard':return rig?.facialHair?`
      vec3 hair=(vCitBase*1.32+vec3(.021,.011,.006))*cut.r;
      diffuseColor.rgb=mix(vCitAccent*.52,hair,clamp(cut.b,0.,1.));
    `:`diffuseColor.rgb*=clamp(vCitBase*7.5+.55,.5,1.6);`;
    case 'mat_brows':return `
      diffuseColor.rgb*=vec3(.53,.47,.41);
      diffuseColor.a=min(.94,diffuseColor.a*1.5);
    `;
    case 'mat_eyes':return `
      float r=length(vCitUV-.5);
      float lid=smoothstep(.34,.65,vCitUV.y);
      vec3 iris=mix(vec3(.133,.059,.023),vec3(.18,.144,.074),clamp(vCitBase.r*6.,0.,1.));
      iris*=clamp(diffuseColor.g*4.9+.19,.5,1.04)*(.78+.68*smoothstep(.3,.65,vCitUV.y));
      vec3 ring=mix(iris,vec3(.014,.009,.007),smoothstep(.19,.248,r));
      vec3 pupil=mix(vec3(.003,.002,.001),ring,smoothstep(.088,.117,r));
      diffuseColor.rgb=mix(pupil,vec3(.248,.218,.194)*(.32+.68*lid),smoothstep(.226,.256,r))*(.73+.27*lid);
      float disk=length(vCitUV-vec2(${cornealHighlight.join(',')})+.032*normalize(vViewPosition).xy);
      float edge=min(.25,.5*length(fwidth(vCitUV)));
      // A filtered glint covers more of the iris as it recedes. Preserve
      // its energy and let the iris take over at normal street distances.
      float area=.0025/(.0025+edge*edge);
      float cornea=citDay*area*
        (1.-smoothstep(.024-edge,.073+edge,disk))*(1.-smoothstep(.12,.24,edge));
    `;
    case 'mat_sculpted_citizen':return `
      float brightness=dot(diffuseColor.rgb,vec3(.299,.587,.114));
      vec3 cloth=mix(vCitBase,vCitAccent,clamp(cut.g,0.,1.))*clamp(.76*brightness+.36,.58,1.1);
      diffuseColor.rgb=mix(diffuseColor.rgb,cloth,clamp(cut.r,0.,1.)*.88);
    `;
    case 'mat_prop_papyrus':
    case 'mat_prop_wood':return rig?.groomed?'diffuseColor.rgb=cut;':'';
    default:return '';
  }
}

const grain=`
  float citNoise(vec2 q){
    vec2 p=floor(q),f=fract(q);
    f=f*f*(3.-2.*f);
    vec4 n=fract(dot(p,vec2(.06711056,.00583715))+vec4(0.,.06711056,.00583715,.07294771));
    n=fract(n*52.982);
    return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
  }
`;

export function installCitizenFinish(target,source,mesh,night){
  const info=source.userData.citizen;
  const {rig,slotName:slot,dyes:palette,albedo}=info;
  target.userData.citizen=info;
  const attrs=mesh.geometry.attributes;
  const hair=['mat_hair','mat_beard','mat_eyes'].includes(slot);
  const first=hair?3:slot==='mat_skin'?2:0,second=slot==='mat_beard'?2:hair?0:1;
  const body=response(info);
  if(!body)return;
  // The fitted locks and facial hair replace their source alpha cards.
  if(rig?.combed||rig?.facialHair)target.map=null;
  else if(albedo)target.map=albedo;
  if(target.map)target.color.setScalar(1);
  if(slot==='mat_eyes')target.roughness=.27;
  target.vertexColors=Boolean(attrs.color);
  const names=[dyes[first],dyes[second]];
  const inputs=[first,second].map(i=>attrs[dyes[i]]?'attribute':'uniform');
  const cut=attrs.color?'vColor.rgb':slot==='mat_skin'?'vec3(1.,0.,0.)':'vec3(1.)';
  const pin=rig?.tailored?'step(4.5,cut.b)':'0.';
  const woven=rig?.tailored&&(slot==='mat_chiton'||slot==='mat_himation');
  const varyings='varying vec3 vCitPoint,vCitBase,vCitAccent; varying vec2 vCitUV;\n'+
    (slot==='mat_skin'?'varying vec4 vCitMouth;\n':'');
  const id=['attic-wardrobe-4',slot,cut,inputs,info.role,!!albedo,!!rig?.hero,!!rig?.groomed,
    !!rig?.combed,!!rig?.fillet,!!rig?.facialHair,!!rig?.tailored].join('|');
  target.customProgramCacheKey=()=>id;
  target.onBeforeCompile=shader=>{
    const header=names.map((name,i)=>inputs[i]+' vec3 '+name+';').join('\n');
    for(const [i,idx] of [first,second].entries())if(inputs[i]==='uniform')
      shader.uniforms[dyes[idx]]={value:new Color(palette[idx])};
    shader.vertexShader=varyings+header+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCitPoint=position;
      vCitUV=uv;
      vCitBase=${names[0]};
      vCitAccent=${names[1]};
      ${slot==='mat_skin'?`
        #ifdef ACM_SKIN
          vec3 citRest=position-acmEye;
          vCitMouth=vec4(dot(citRest,acmSide),dot(citRest,acmUp)-acmLip,
            dot(citRest,acmFront),acmExpression.x*clamp(-acmState.x,0.,1.));
        #else
          vCitMouth=vec4(0.,0.,-.1,0.);
        #endif
      `:''}
    `);
    if(slot==='mat_eyes'||slot==='mat_skin')shader.uniforms.citNight=night;
    const extra=slot==='mat_skin'||slot==='mat_eyes'?
      'uniform float citNight;\n'+(slot==='mat_skin'?grain:''):woven?grain:'';
    shader.fragmentShader=varyings+extra+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 cut=${cut};
      float citPin=${pin};
      ${slot==='mat_eyes'?'float citDay=1.-citNight;':''}
      ${body}
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      ${woven?'roughnessFactor=clamp(.862+.06*cut.g+.108*mottling,.78,.97);':''}
      metalnessFactor=mix(metalnessFactor,.76,citPin);
      roughnessFactor=mix(roughnessFactor,.31,citPin);
      ${slot==='mat_skin'?'roughnessFactor=clamp(.591+.20*pore+.059*pigment-.08*rim,.405,.78);':''}
    `);
    if(woven)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 clothDx=dFdx(-vViewPosition),clothDy=dFdy(-vViewPosition);
      vec3 warpT=cross(clothDy,normal),weftT=cross(normal,clothDx);
      float faceArea=dot(clothDx,warpT);
      vec3 fibreSlope=(dFdx(nap)*warpT+dFdy(nap)*weftT)
        *(.00058*sign(faceArea)/max(abs(faceArea),1.e-9));
      normal=normalize(normal-fibreSlope*min(1.,.14/max(length(fibreSlope),.0001)));
    `);
    if(slot==='mat_eyes'){
      // The cornea sees the bright sky, even in a dark iris. Once in the
      // awning's shade its reflection must fall with the available light.
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        vec3 incident=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/
          max(diffuseColor.rgb,vec3(.002));
        float sky=clamp(dot(incident,vec3(.21,.72,.07)),0.,1.35);
        // A glossy cornea catches the bright strip of sky between roofs
        // even when the face receives mostly diffuse light. Let that
        // contrast vanish in darkness and in full sun.
        sky+=sky*.22/(sky+.15)*(1.-smoothstep(.04,.84,sky));
        reflectedLight.indirectSpecular+=vec3(.146,.167,.194)*sky*cornea;
      `);
    }
    if(slot==='mat_skin'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // A shallow bump in metres along the animated surface. Both
        // the pore field and its gradient disappear below a pixel.
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 r1=cross(dy,normal),r2=cross(normal,dx);
        float det=dot(dx,r1);
        vec3 slope=(dFdx(pore)*r1+dFdy(pore)*r2)*(.00028*sign(det)/max(abs(det),1.e-9));
        normal=normalize(normal-slope*min(1.,.093/max(length(slope),.0001)));
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.directSpecular*=1.-citInside;
        reflectedLight.indirectSpecular*=1.-citInside;
        #if NUM_DIR_LIGHTS > 0
          float edgeLight=dot(normal,directionalLights[0].direction);
          float band=1.-smoothstep(.04,.72,abs(edgeLight-.08));
          vec3 scatter=diffuseColor.rgb*vec3(.129,.079,.058);
          reflectedLight.indirectDiffuse+=scatter*(.38+band)*(1.-citNight);
        #endif
      `);
    }
  };
}
