// One shared ember material also serves the theatre's small offering
// bowl. Only chart a rectangular grill accompanied by three fires.
import {Box3,Vector2,Vector3} from 'three';

export function altarFuel(mesh){
  if(mesh.geometry.type!=='BoxGeometry')return;
  const flames=mesh.parent?.getObjectByName('GreatAltar:flames');
  const p=flames?.geometry.attributes.position;
  if(!p||p.count!==972)return;
  const centers=[],bounds=new Box3(),v=new Vector3();
  for(let i=0;i<3;i++){
    bounds.makeEmpty();
    for(let j=0;j<324;j++)bounds.expandByPoint(v.fromBufferAttribute(p,i*324+j));
    bounds.getCenter(v).add(flames.position).sub(mesh.position);
    centers.push(new Vector2(v.x,v.z));
  }
  return centers;
}

export function installAltarCoals(target,clock,centers){
  target.customProgramCacheKey=()=>'athens/altar-coals';
  target.onBeforeCompile=shader=>{
    const common='varying vec3 grill;\n';
    shader.uniforms.fuelClock=clock;
    shader.uniforms.vents={value:centers};
    shader.vertexShader=common+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ngrill=position;');
    shader.fragmentShader=common+/* glsl */ `
      uniform vec2 vents[3];
      uniform float fuelClock;
      vec2 charcoalSeed(vec2 p){
        vec3 t=fract(p.xyx*vec3(.1371,.1237,.1541));
        t+=dot(t,t.yzx+17.69);
        return fract((t.xx+t.yz)*t.zy);
      }
      vec2 fracture(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(charcoalSeed(i),charcoalSeed(i+vec2(1,0)),f.x),
          mix(charcoalSeed(i+vec2(0,1)),charcoalSeed(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',/* glsl */ `
      #include <color_fragment>
      vec2 p=grill.xz;
      float d=min(length(p-vents[0]),min(length(p-vents[1]),length(p-vents[2])));
      // Fractured, slightly elongated fuel. Distance to the second cell
      // places the incandescent seams *between* the dark chunks.
      vec2 grain=fracture(p*72.),coal=fracture(p*16.),pile=fracture(p*3.);
      vec2 q=mat2(.89,.45,-.45,.89)*p*vec2(12.,19.);
      q+=1.65*pile+.52*coal+.205*grain;
      float a=10.,b=10.,salt=0.;
      vec2 slope=vec2(0.);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 cell=vec2(x,y);
        vec2 seed=charcoalSeed(cell+floor(q));
        vec2 delta=cell+.09+.82*seed-fract(q);
        float dist=dot(delta,delta);
        if(dist<a){b=a;a=dist;salt=seed.x;slope=delta;}
        else b=min(b,dist);
      }
      float crack=1.-smoothstep(.022,.31,sqrt(b)-sqrt(a)+.34*(grain.x-.5));
      float fuel=(1.-smoothstep(.20,1.15,d+.39*(pile.x-.5)+.24*(coal.x-.5)))*smoothstep(.031,.077,grill.y);
      float emberHeat=fuel*(.79+.1*sin(2.*fuelClock+salt*31.)+.11*cos(4.7*fuelClock+grill.x*6.));
      float ash=mix(.011,.066,coal.x)*(.25+1.02*grain.x+.61*slope.x-.41*slope.y);
      ash=max(.002,ash)+.071*smoothstep(.52,.95,grain.y*.5+pile.y*.5);
      diffuseColor.rgb=vec3(ash,ash*.87,ash*.73)*(1.-.73*crack);
    `).replace('#include <emissivemap_fragment>',/* glsl */ `
      float live=smoothstep(.36,.73,.46*coal.y+.32*grain.y+.22*salt);
      totalEmissiveRadiance=emberHeat*(vec3(.42,.041,.003)*live+
        vec3(1.97,.271,.009)*crack*live*(.42+salt));
    `);
  };
}
