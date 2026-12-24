// What happens in the game, told to whoever listens. Exactly on, off and emit.
const heard=new Map();
export function on(name,fn){
  if(!heard.has(name))heard.set(name,new Set());
  heard.get(name).add(fn);
}
export function off(name,fn){heard.get(name)?.delete(fn)}
/** One listener that fails must not silence the others. */
export function emit(name,data={}){
  const list=heard.get(name);if(!list)return;
  for(const fn of [...list])try{fn(data)}catch(e){console.error('[game] '+name,e)}
}
