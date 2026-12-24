// three.js makes a vertex and a fragment shader for every program, though many programs differ in
// only one of the two: a wall that casts a shadow and one that does not share the other half. Handing
// the same hundred thousand letters to the driver again takes as long as the first time. Here a shader
// with a text that was handed over before is that shader. The programs stay the same.
export function shareShaders(gl){
  if(gl.sharedShaders)return gl.sharedShaders;
  const {createShader,shaderSource,compileShader,attachShader,deleteShader}=gl,kind=new WeakMap(),twin=new WeakMap(),texts=new Map(),kept=new Set();
  const stats={made:0,shared:0,letters:0,spared:0,
    /** After the start: the texts are not needed any more. Shaders made later stand alone. */
    close(){texts.clear();for(const s of kept)deleteShader.call(gl,s);kept.clear();stats.closed=true}};
  gl.createShader=function(type){const s=createShader.call(this,type);if(s)kind.set(s,type);return s};
  gl.shaderSource=function(s,text){
    if(!stats.closed){
      let own=texts.get(kind.get(s));if(!own)texts.set(kind.get(s),own=new Map());const first=own.get(text);
      if(first){twin.set(s,first);stats.shared++;stats.spared+=text.length;return}
      own.set(text,s);kept.add(s);
    }
    stats.made++;stats.letters+=text.length;shaderSource.call(this,s,text);
  };
  gl.compileShader=function(s){if(!twin.has(s))compileShader.call(this,s)};
  gl.attachShader=function(p,s){attachShader.call(this,p,twin.get(s)??s)};
  // One that others may still ask for stays until close().
  gl.deleteShader=function(s){if(!kept.has(s))deleteShader.call(this,s)};
  for(const name of ['getShaderParameter','getShaderInfoLog','getShaderSource']){const ask=gl[name];gl[name]=function(s,...rest){return ask.call(this,twin.get(s)??s,...rest)}}
  return gl.sharedShaders=stats;
}
