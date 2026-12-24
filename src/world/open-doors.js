// What is seen through a door left ajar, a shop front or a small window in a
// wall of the living city. One flat card fills each opening. Its shader walks
// the line of sight through a plain room or a passage and a court behind the
// wall, so the view shifts as one passes, at the cost of a single draw.
// The rooms are invented: whitewash with a painted foot, beaten earth, shelves
// of pots, an inner porch on posts.
import * as T from 'three';

// 0 workshop · 1 passage and court · 2 dark room
export function openingMaterial(fade=56){
  const m=new T.MeshStandardMaterial({roughness:1,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  m.name='front-openings';m.userData.keepShader=true;const night=m.userData.night={value:0};
  m.customProgramCacheKey=()=>'front-openings-1/'+fade;
  m.onBeforeCompile=s=>{
    s.uniforms.oNight=night;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 opening;varying vec3 vOp,vOv;varying vec4 vOs;')
      .replace('#include <project_vertex>',`#include <project_vertex>
      {vec3 ox=instanceMatrix[0].xyz,oy=instanceMatrix[1].xyz;vec2 os=vec2(length(ox),length(oy));mat3 om=mat3(modelViewMatrix);
      vec3 ax=normalize(om*ox),ay=normalize(om*oy),az=cross(ax,ay);
      vOs=vec4(os,opening.yz);vOp=vec3(position.x*os.x,(position.y+.5)*os.y+opening.z,opening.x);
      vOv=vec3(dot(mvPosition.xyz,ax),dot(mvPosition.xyz,ay),dot(mvPosition.xyz,az));}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vOp,vOv;varying vec4 vOs;uniform float oNight;
    float oh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float on(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(oh(i),oh(i+vec2(1,0)),f.x),mix(oh(i+vec2(0,1)),oh(i+vec2(1,1)),f.x),f.y);}
    float of(vec2 p){return .55*on(p)+.3*on(p*2.3+4.)+.15*on(p*5.1);}
    // Nearest wall of the box [lo,hi] seen from inside. n is its inward normal.
    float obox(vec3 o,vec3 d,vec3 lo,vec3 hi,out vec3 n){
      vec3 t=((mix(lo,hi,step(0.,d)))-o)/(d+vec3(equal(d,vec3(0.)))*1e-5);float k=min(t.x,min(t.y,t.z));
      n=-sign(d)*vec3(k==t.x,k==t.y&&k!=t.x,k==t.z&&k!=t.x&&k!=t.y);return k;}
    // Pots on a shelf: a row of profiles standing on y = 0.
    float opot(vec2 q,float w,float r){float i=floor(q.x/w);float h=.13+.11*oh(vec2(i,r));vec2 e=vec2(q.x-(i+.5)*w,q.y/h);if(e.y<0.||e.y>1.||oh(vec2(i,r+3.))<.16)return 0.;
      float p=e.y<.62?.25+.75*sin(e.y*2.6+.25):.42+.3*smoothstep(.84,1.,e.y);return step(abs(e.x),.38*w*p);}
    vec3 owall(vec2 q,float r,float band){
      vec3 white=vec3(.74,.71,.64)*(.86+.26*of(q*2.3+r));vec3 foot=r<.3?vec3(.42,.085,.05):r<.55?vec3(.60,.38,.12):r<.75?vec3(.10,.21,.32):vec3(.50,.23,.15);
      return mix(white,foot*(.8+.4*of(q*5.)),(1.-smoothstep(band,band+.012,q.y))*step(.12,r));}
    `).replace('#include <opaque_fragment>',`{
      ${fade?`if(smoothstep(${(fade-8).toFixed(1)},${fade.toFixed(1)},length(vViewPosition))>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;`:''}
      vec3 sun=directionalLights[0].color;float day=1.-smoothstep(.2,.8,oNight);
      vec3 lit=sun*.19*mix(.25,1.,day),shade=(sun*.034+hemisphereLights[0].skyColor*.05)*vec3(.92,.98,1.08);
      vec3 lamp=vec3(1.5,.68,.22)*smoothstep(.3,.85,oNight);
      vec3 o=vec3(vOp.xy,0.),d=normalize(vOv),n,c=vec3(0.);float r=vOs.z,w=vOs.x,top=vOs.w+vOs.y;d.z=min(d.z,-1e-3);
      if(vOp.z<.5){
        // Workshop. Daylight falls in over the board and dies away behind.
        vec3 lo=vec3(-.5*w-.55,0.,-3.1),hi=vec3(.5*w+.35,2.55,0.);float t=obox(o,d,lo,hi,n);vec3 p=o+d*t;
        if(n.y>.5)c=vec3(.42,.31,.19)*(.7+.6*of(p.xz*4.));else if(n.y<-.5)c=vec3(.14,.09,.05)*(.6+.8*step(.32,fract(p.x*2.1)));
        else{vec2 q=vec2(n.z!=0.?p.x:p.z,p.y);c=owall(q,r,.72);
          if(n.z>.5){for(int i=0;i<3;i++){float y=.92+.46*float(i);if(abs(q.x+.1)<w*.46){
            float sh=1.-.45*smoothstep(.10,.0,abs(q.y-y+.09));c*=sh;
            if(opot(q-vec2(0.,y),.21,float(i)+floor(r*9.))>.5){float i2=floor(q.x/.21);vec3 pc=oh(vec2(i2,float(i)))<.45?vec3(.045,.035,.03):vec3(.50,.22,.10);c=pc*(.55+.9*(1.-abs(fract(q.x/.21)-.42)*1.7));}
            if(abs(q.y-y+.018)<.018)c=vec3(.24,.15,.08);}}}
          else if(abs(p.z+1.5)<.75&&abs(p.y-1.72)<.012)c=vec3(.2,.12,.06);
          else{float k=fract(p.z*2.4),g=floor(p.z*2.4);if(abs(p.z+1.5)<.75&&p.y<1.71&&p.y>1.20+.25*oh(vec2(g,r))&&abs(k-.5)<.05+.16*step(p.y,1.36+.2*oh(vec2(g,r))))c=vec3(.10,.075,.055);}
        }
        // The bench and what lies on it.
        float tb=(.78-o.y)/d.y;vec3 b=o+d*tb;if(d.y<0.&&tb>0.&&tb<t&&b.z<-1.25&&b.z>-2.05&&abs(b.x-.15)<w*.34){t=tb;p=b;n=vec3(0,1,0);c=vec3(.30,.20,.11)*(.8+.4*of(b.xz*vec2(3.,22.)));if(on(b.xz*7.+r*40.)>.68)c=mix(vec3(.5,.22,.1),vec3(.62,.55,.42),step(.5,r));}
        else{float tf=(-1.25-o.z)/d.z;b=o+d*tf;if(tf<t&&abs(b.x-.15)<w*.34&&b.y<.78&&(b.y>.70||abs(abs(b.x-.15)-w*.31)<.035)){t=tf;p=b;c=vec3(.21,.13,.07);}}
        float fall=exp(p.z*.62)*(.45+.55*smoothstep(2.6,.2,p.y));
        vec3 q=p-vec3(-.25*w,1.55,-2.7);
        c=c*(lit*.42*fall+shade*(.28+.5*fall)+lamp*(.20+1.1/(1.+3.*dot(q,q))));
        c+=lamp*1.6*exp(-900.*dot((o+d*dot(-(o-vec3(-.25*w,1.55,-2.7)),d)-vec3(-.25*w,1.55,-2.7)),(o+d*dot(-(o-vec3(-.25*w,1.55,-2.7)),d)-vec3(-.25*w,1.55,-2.7))));
      }else if(vOp.z<1.5){
        // The leaf stands inward on its pivot. A short passage, then the court.
        float side=r<.5?-1.:1.,ang=.95+.55*fract(r*7.);vec2 h=vec2(side*(.5*w-.02),-.07),dir=vec2(-side*cos(ang),-sin(ang));
        vec2 nn=vec2(-dir.y,dir.x);float tl=dot(h-o.xz,nn)/dot(d.xz,nn);vec3 pl=o+d*tl;float along=dot(pl.xz-h,dir);
        vec3 lo=vec3(-.5*w-.10,0.,-1.9),hi=vec3(.5*w+.22,2.35,0.);float t=obox(o,d,lo,hi,n);vec3 p=o+d*t;
        if(tl>0.&&tl<t&&along>0.&&along<w*.96&&pl.y<top){
          float b=along/(w*.24);c=vec3(.23,.135,.07)*(.75+.5*of(vec2(along*16.,pl.y*1.4)))*(.8+.35*oh(vec2(floor(b),r)));c*=smoothstep(.0,.05,abs(fract(b)-.5)<.5?min(fract(b),1.-fract(b))*2.:0.)*.5+.5;
          if(abs(pl.y-.55)<.055||abs(pl.y-1.55)<.055)c*=1.35;
          c*=shade*1.1+lit*.20*exp(pl.z*.8)+lamp*.22;
        }else if(n.z<.5){
          c=n.y>.5?vec3(.40,.30,.19)*(.7+.6*of(p.xz*4.)):n.y<-.5?vec3(.15,.10,.055):owall(p.zy,r,.62);
          c*=shade*.75+lit*(.10*exp(p.z*1.3)+.16*exp(-(p.z+1.9)*1.6))+lamp*.20;
        }else{
          vec3 a=vec3(-2.6-1.2*r,0.,-6.4),b=vec3(2.9,9.,-1.9);float u=obox(p,d,a,b,n);vec3 q=p+d*u;float open=0.;
          // Post and low wall of the inner porch on the far side.
          float tp=(-5.0-p.z)/d.z;vec3 v=p+d*tp;float px=fract((v.x+r)/1.9)-.5;bool post=tp>0.&&(v.y<2.35&&abs(px)*1.9<.075||v.y>2.33&&v.y<2.52);
          if(n.y>.5){float sunny=smoothstep(-.03,.03,q.x*.6+q.z+3.9+1.4*fract(r*5.));sunny*=1.-smoothstep(4.95,5.0,-q.z);
            c=vec3(.56,.43,.27)*(.78+.42*of(q.xz*3.));c*=mix(shade*1.8,lit*1.05+shade,sunny)+lamp*.16;}
          else if(q.y>(n.z>.5?2.62:3.0)){float tilev=q.y-(n.z>.5?2.62:3.0);if(tilev<.55){c=vec3(.50,.20,.10)*(.7+.5*abs(sin((n.z>.5?q.x:q.z)*12.)));c*=lit*.85+shade;}else{c=mix(vec3(.55,.70,.92),vec3(.30,.48,.80),clamp(d.y,0.,1.))*(length(sun)*.13+.01);}}
          else{vec2 e=vec2(n.z>.5?q.x:q.z,q.y);c=owall(e,fract(r*3.7),.8);
            if(n.z>.5){float dx=abs(e.x-(r-.5)*1.6);if(dx<.42&&e.y<1.9){c=vec3(.05,.035,.025)+lamp*.10;}else if(dx<.50&&e.y<1.98)c=vec3(.21,.12,.06);}
            float under=n.z>.5?.35:smoothstep(-.1,.4,e.y-1.2-.6*r)*step(0.,-n.x*side);
            c*=shade*1.55+lit*mix(.12,.75,n.z>.5?.22:under);
            vec3 g=q-vec3((r-.5)*1.6+.75,1.6,-6.3);c+=c*lamp*2.6/(1.+2.6*dot(g,g));c+=lamp*1.8*exp(-260.*dot(g,g));}
          if(post){c=vec3(.26,.15,.08)*(shade*1.6+lit*.35+lamp*.3);}
          // Jars or a tub with a bay bush against the light.
          vec2 k=v.xy-vec2(-.35+.9*r,0.);tp=(-4.2-p.z)/d.z;k=(p+d*tp).xy-vec2(-.4+.9*r,0.);
          if(k.y<.38&&k.y>0.&&abs(k.x)<.14+.05*k.y)c=vec3(.52,.23,.11)*(lit*.5+shade*1.5+lamp*.2);
          else if(length((k-vec2(0.,.78))*vec2(1.25,1.))+.22*(of(k*9.)-.5)<.36)c=vec3(.10,.17,.055)*(.6+1.1*on(k*24.))*(lit*.7+shade*1.6+lamp*.15);
        }
      }else{
        vec3 lo=vec3(-1.5,0.,-2.6),hi=vec3(1.6,2.5+vOs.w*.0,0.);hi.y=max(2.5,top+.5);lo.y=min(0.,vOs.w-1.2);float t=obox(o,d,lo,hi,n);vec3 p=o+d*t;
        c=n.y>.5?vec3(.3,.22,.13):n.y<-.5?vec3(.13,.085,.045)*(.6+.8*step(.3,fract(p.x*2.))):owall(vec2(n.z!=0.?p.x:p.z,p.y-lo.y),r,.6);
        float home=step(.45,fract(r*11.));c*=shade*.30+lit*.05*exp(p.z)+lamp*home*.55/(1.+dot(p-vec3(.4,1.1,-1.8),p-vec3(.4,1.1,-1.8)));
      }
      // Thickness of the wall round the opening.
      vec2 e=min(vec2(.5*w-abs(vOp.x),vOp.y-vOs.w),vec2(9.,top-vOp.y));float rim=min(e.x,min(vOp.y-vOs.w+.05,top-vOp.y));c*=mix(.45,1.,smoothstep(0.,.07,rim));
      outgoingLight=c;}
      #include <opaque_fragment>`);
  };
  return m;
}
