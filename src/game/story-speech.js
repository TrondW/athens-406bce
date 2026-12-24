// What Lykos says on the platform. The player builds it from the pieces he
// laid out in Act 3, three at most, and the hill answers each. Whatever he
// chooses, the charge is said, because that is what was remembered
// (Xenophon, Hellenika 1.7.11).
import {pieces,scenes,speech as words} from './story-text.js';
export function speech(){
  const end=used=>{
    const others=used.some(p=>p!=='asked'),out=[];
    if(!used.includes('asked')){const a=pieces.find(p=>p.id==='asked');out.push(...words.ask,['lykos',a.say,{shot:'lykos'}],...a.then)}
    return [...out,{set:{said:others?'all':'charge'}},...(others?words.all:words.charge)];
  };
  const turn=(used,n)=>[{choose:'spoken'+n,rows:true,shot:'crowd',options:[
    ...pieces.filter(p=>!used.includes(p.id)).map(p=>({say:p.text,value:p.id,row:p.row,draw:p.draw,then:()=>{const now=[...used,p.id];return [['lykos',p.say,{shot:'lykos'}],...p.then,...(n<3?turn(now,n+1):end(now))]}})),
    {say:words.enough,value:'end',then:()=>end(used)}]}];
  return {who:['lykos','cloak-1'],partner:null,place:'platform',beats:[...words.open,...turn([],1)]};
}
export const hillScenes={...scenes,speech:speech()};
