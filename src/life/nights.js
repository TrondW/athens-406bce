// Errands that go through the night. The day turns at four in the morning, but
// not in the middle of one of these: then it turns when the errand is over.
const night=h=>h!=null&&h>=0&&h<7,late=h=>h!=null&&h>=17;
const hours=s=>[s.hour,s.jump?.hour,s.leap?.hour];
/** From which step an errand belongs to the night, or -1. It does so until it is over. */
export function nightFrom(q){
  const i=q.steps.findIndex(s=>s.alone||hours(s).some(night));if(i<0)return -1;
  // What was begun in the evening before counts from the moment he took it on.
  let k=i;while(k>0&&!hours(q.steps[k-1]).some(h=>h>=7&&h<17))k--;
  const eve=q.steps.findIndex((s,n)=>n>=k&&n<i&&hours(s).some(late));return eve<0?i:eve+1;
}
/** Is he in the middle of such an errand? */
export function underway(quests){
  const q=quests?.tracked,at=x=>quests.state?.step?.[x.id]??0;
  if(q){const n=nightFrom(q);if(n>=0&&at(q)>=n)return true}
  return (quests?.active?.()??[]).some(x=>x.steps[at(x)]?.alone);
}
