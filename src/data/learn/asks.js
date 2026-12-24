// Questions he can put to anybody in the street once he has understood
// something: they open to those who know, and are not announced. `kinds`: whom
// one may ask (see life/people/who.js); without it, anybody. One a meeting.
export const asks=[
 {key:'parthenon/lean',kinds:['mason','porter','elder','youth','gentleman'],say:'Do you know that the columns up there lean?',then:[['x','Everything up there leans, friend. Only we’re told it’s on purpose.'],['lykos','It is on purpose.'],['x','That’s what my brother-in-law said about his wall.']]},
 {key:'promachos/tribute',kinds:['foreigner','metic','seller','juror'],say:'Have you seen the big stone with the cities on it?',then:[['x','My city’s on it. Second column. Misspelt.'],['x','I didn’t say anything. If they correct the name they’ll look at the sum as well.']]},
 {key:'council/five-hundred',kinds:['juror','elder','farmer','gentleman'],say:'Were you ever on the Council?',then:[['x','Twice. That’s all one may. One evening the keys to everything were hanging round my neck.'],['x','I didn’t sleep. I kept thinking: what if somebody wants something?']]},
 {key:'tholos/silver',say:'They eat off the city’s silver in the round house.',then:[['x','Off clay. I wash it. Don’t tell anybody, they’re proud of the silver.'],['x','It’s in a chest. It’s counted every morning. So are we.']],kinds:['servant','maid','water','metic']},
 {key:'pnyx/generals',kinds:['juror','elder','rower','mason','potter','farmer'],say:'How did you vote, in the matter of the generals?',then:[['x','…'],['x','I’d gone home by then. That’s what I say. If you ask round, you’ll find that nobody was there. It must have been quite empty.']]},
 {key:'zea/sixty',kinds:['rower','porter','servant'],say:'Which bench?',then:[['x','Lowest one. Eleventh from the front. You?'],['lykos','Top. Left.'],['x','Ah. Fresh air.'],['x','I got it, by the way. The sherd that says I’m free. I sleep on it.']]},
 {key:'street-tombs/hands',kinds:['widow','wife','elder','potter','mason'],say:'There’s a stone by the road with two hands.',then:[['x','I know it. I always say good day to them. Both of them, so that I don’t get it wrong.']]},
 {key:'demosion-sema/empty',kinds:['widow','wife','elder','rower'],say:'They carry one bed empty.',then:[['x','That one’s ours. My boy’s in that one.'],['x','They walk so carefully with it. I’ve always been grateful for that.']]},
 {key:'dipylon/trap',kinds:['guard','archer','drover','farmer'],say:'If somebody broke the outer doors, he’d be in the box.',then:[['x','You’ve looked at that very exactly. Why?'],['lykos','I had time.'],['x','Hm. Have time somewhere else. … It’s true, though. It’s a beautiful gate.']]},
 {key:'poros-building/cups',kinds:['juror','archer','servant'],say:'They grind only one portion at a time.',then:[['x','Quiet. My neighbour works there. He’s the friendliest man in the street, and nobody eats at his house.']]},
 {key:'hephaisteion/smiths',kinds:['mason','potter','porter','metic'],say:'It’s his temple, and yet they still limp up there to him.',then:[['x','The smith? He’s one of ours. The only one of them who’s ever had dirty hands.']]},
 {key:'fountain/pipe',kinds:['water','maid','wife','spinner'],say:'The water comes in clay pipes, the whole way.',then:[['x','And my back’s got to do the rest of it. Did they show you a pipe for that?'],['lykos','No.'],['x','You see.']]},
 {key:'theseion/refuge',kinds:['servant','maid','water','porter'],say:'There’s a bench by the shrine of Theseus.',then:[['x','I know where it is.'],['x','Everybody like me knows where it is. One doesn’t talk about it. But thank you for saying it as if it were nothing special.']]},
 {key:'kantharos/bank',kinds:['seller','metic','baker','foreigner'],say:'Silver sounds, copper talks.',then:[['x','Oh, one of those. All right. Then I’ll keep my left hand still.']]},
 {key:'academy/torch',kinds:['youth','child','tutor','potter'],say:'Too fast, and it goes out.',then:[['x','Have you run it?'],['lykos','No.'],['x','I have. Up to the potters’ street. Then I got a slap from a man with clay on his hand. One could still see it in the evening.']]},
 {key:'semnai/acquitted',kinds:['juror','elder','priestess'],say:'Whoever’s let off goes and thanks them first.',then:[['x','And do you know what those do who weren’t? Nothing. One never sees them say anything about it.'],['x','I think about that when I drop my pebble in.']]},
 {key:'thesmophorion/gate',kinds:['wife','widow','priestess','spinner','baker'],say:'What do you do in there, those three days?',then:[['x','We sit on the ground and are hungry.'],['lykos','And then?'],['x','Then we laugh. But not about that.']]},
 {key:'agrotera/goats',kinds:['farmer','drover','elder'],say:'Five hundred goats a year, for Marathon.',then:[['x','I sold them eleven last year. They paid. They looked each one in the teeth, as if she did it herself.']]},
 {key:'theatre/masks',kinds:['youth','elder','potter','tutor','gentleman'],say:'The same man plays the mother and the messenger.',then:[['x','Don’t say that to my wife. She sent the mother a cake.']]},
];
/** The one question he can put to this person today, if he knows enough for it. */
export function askFor(kind,book,said,roll){
  const l=asks.filter(a=>book[a.key]&&!said[a.key]&&(!a.kinds||a.kinds.includes(kind)));return l.length?l[roll%l.length]:null;
}
