// Build an element: h('button.big',{onclick},'text',child…)
export function h(spec,props,...kids){
  const [tag,...cls]=spec.split('.'),el=document.createElement(tag||'div');
  if(cls.length)el.className=cls.join(' ');
  for(const [k,v] of Object.entries(props??{})){
    if(v==null||v===false)continue;
    if(k.startsWith('on')||k in el&&k!=='list'&&typeof v!=='string')el[k]=v;else el.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat())if(c!=null&&c!==false)el.append(c);
  return el;
}
