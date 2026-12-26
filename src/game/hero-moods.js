// How Lykos feels in the talks of the story, set by hand: what lies under a scene as long as it lasts (at two thirds), and the
// lines where it turns. The words themselves stand in story-text.js and the pack-*.js files; here only their beginnings are kept,
// and test/hero-moods.test.mjs asks whether each is still said by him. A line that is said in two places means the same in both, or
// it does not belong here. Where the story sets {feel} itself, that counts.
// Names: MOODS in hero-feelings.js.

export const UNDER={
  // ---- the meal tub ----
  'zea-line':'tired','zea-clerk':'tired','mikon-bag':'tired','zea-women':'sad','zea-carter':'tired',ride:'curious','city-gate':'sure','front-way':'curious',
  'myrto-door':'sorry','myrto-kiln':'curious','myrto-night':'sad','myrto-morning':'curious','melite-door':'stern',pamphilos:'sorry',korax:'sorry','two-chairs':'sorry',
  'philinna-busy':'sorry',philinna:'sorry','ribbon-tied':'sad','philinna-after':'warm',simias:'sorry',kerdon:'warm','whose-bone':'sad',loaf:'curious','dry-ship':'sad',
  'last-torch':'wry',bench:'sad','the-word':'afraid',cloaks:'stern','after-cloaks':'stern',friend:'stern',pilot:'stern',samian:'curious',oarsman:'sad',sister:'sorry',
  'in-black':'sad',hired:'stern',sherds:'tired','sherds-after':'sad',singing:'warm','round-house':'tired','old-man':'curious','zea-hill':'warm','make-room':'tired',
  'word-for-word':'sad',trial:'afraid',vow:'sorry',beside:'sad','beside-philinna':'sad','one-name':'sad','last-door':'warm',
  // ---- the year after ----
  'b3-poet':'curious','b3-father':'sorry','b3-asks':'stern','b3-hear':'curious','b3-mother':'sorry','b3-speech':'sad','b3-behind':'sad','b3-table':'curious','b3-bowls':'sad',
  'b3-out':'sad','b3-idea':'curious','b3-name':'warm','b3-sea':'sad','b3-home':'warm',
  'b2-soup':'warm','b2-cold':'tired','b2-coal-s':'stern','b2-knock':'stern','b2-juror':'afraid','b2-cheese':'curious','b2-owner':'stern','b2-list':'stern','b2-oar':'sorry',
  'b2-half':'stern','b2-cloak':'warm','b2-won':'warm','b2-lost':'tired','b2-wake':'curious','b2-wind':'afraid','b2-dawn':'tired',
  'g-stern':'warm','g-wax':'stern','g-bowl':'sad','g-list':'sorry','g-instead':'sorry','g-barber':'stern','g-source':'stern','g-news':'afraid','g-ran':'afraid','g-gate':'afraid',
  'g-crew':'sad','g-hut':'sorry','g-last':'sad','g-table-m':'tired','g-table-t':'tired',
  'w-knock':'sorry','w-rope':'afraid','w-dawn':'tired','w-chair':'stern','w-cut':'stern','w-signal':'stern','w-sacks':'stern','w-idea':'wry','w-play':'wry','w-hill':'tired','w-down':'sad',
  'w-pipes':'sad','w-stone':'wry','w-meet':'sorry','w-say-myrto':'warm','w-say-mikon':'warm',
  'home-doubt':'stern','home-mate':'sorry','home-fig':'wry','home-hearth':'warm','home-hang':'warm','home-dinner':'warm',
};

const LINES={
  sad:[
    'I hoped you were.',
    'And Nauson.',
    'I was. They’ve freed everybody who rowed.','There were two hundred men on her.','Timon wasn’t rich.','They each gave me something to take home','All of us, until dark.','There was a wind. But we were alive','He told me. That’s how I found you.',
    'He was cold. He talked the whole time.','He said the hinge was his fault.','I don’t know. I was counting','That’s fair. I’m not him.','Somebody had to.','There were twelve.','From Theodoros. Me and him shared a bench.','His hands bled.','I rowed next to him.','He knew what it cost.',
    'He said his was the fourth from the left.','I was at sea.','They were dying when they said it.','We were calling out to you.','There was another man on the plank with me.','It was before I had the tub.','That’s for the ones they didn’t find.',
    'He never said.','You told me about him. He came home.','He was standing on the quay when the ships came in.','I was on one of those.','That’s how we sat.','Theodoros will sit on the floor.','Sosias. Theodoros. Timon. Sannion.',
    'On the table. They’ve been out in the cold','No. Close it up. That’s what we did on the ship.','For a drowned man.','Did he have anybody?','Half my pay.','The fleet. At the Hellespont. All but nine.','He’d have been buying onions.','Moschion. He sat behind me','On the bench they never asked him whose man he was.','I’ve never had a door, on this day.',
  ],
  warm:[
    'Nauson? You’re soaking wet!',
    'Somebody’s bought him. I know what that’s like.',
    'A tenth of that’s mine.',
    'Short. I’d have liked to hear it again.',
    'Can we do it again?',
    'They’ll all be looking at me. And there won’t be one',
    'What’s your name?','That one’s off a sheep. It’s Sannion’s.','You’re my cousin.','A bow. Not a knot.','He used to talk about you. You and the horse.','Timon told me you like to say it yourself.','We kept asking him to go on.','But it was still burning.','Then you brought it in.','He used to talk to you. I know.','You’re a long way from Zea.','Out you go, then.','You’d have laughed about the oars.',
    'You sit there, by the fire. I tip the figs','That this is Mikon’s house.','There’s porridge.','There’s bread. Sit down.','Come in and eat. Leave the bowl on your belt.','Then we’ll begin with the water.','He’s got a good one now.','You steered like one.','Here. The second row, and four along','I don’t know. I still turn round','He wants: Pistias. He could whistle.','This is yours. A jar and a half.','I hope it’s a good wedding.',
    'Look how well, though.','Why did you come to the ship?','I was going to tell you.','I saw you.','It’s open.','He says you’re the only one who stands up-wind kindly.','They’re for the boy.',
  ],
  wry:[
    'It’s never been worth anything before.',
    'I thought about it.',
    'I’ve been sitting down all summer.','I was hired out by the day.','I’m not used to the room.','I’m not a delivery.','He said you’d say that.','I was walking slowly.','I took him his bread last night.','I had something at noon.','You there! With the elbows!','I was looking at the stars.','I’d sooner have been wrong.','I don’t know. I’d just like to have it.','It’s going under the table. It wobbles.',
    'It’s no older than my sandals.','With your buckles in.','That’s the trouble.','Then go and measure the bird.','I didn’t plant it.','You sound surprised.','They’d painted it wrong. It’s right now.','You were very ill.','On the fish.','And you’ve paid for it ever since? For forty years?','Then you’ll have to be polite to all nine.','In a fishmonger’s mouth.','Is it from Megara?','He’s gone home.','Dead, I hear.','Ask me again.','Two of them, if you count me.','They make me stand on a stone.','Fifty-four. Is that with the pear?','I know. My barber told me.','I built that bit.',
  ],
  stern:[
    'Which beach?',
    'Who’s paying you? What do they want to know?',
    'There’s a friend of mine on one of those ships.',
    'You wanted to sell me. Go home.',
    'Nobody fetched me.','Who told you that?','The men in the water said it was the generals.','We were short of ships. They could have sent','But he knows me.','What do I get for it?','Could they have come?','One of those men told the boat to come back','Who said to stop?','So they didn’t want to go out for us.','My friends are dead. And you get three obols','I only want to ask something.','I know who used to pay for your shaves.','You didn’t swim here because of the price.','You said it wasn’t for the price.','So tell them.',
    'I’d stop him again.','You got it here.','There’s wax in your measure.','You’ll hear of it. Every time I walk past','Then you’ll have sold cheaply to hungry people.','You asked for my father’s name','I’ve been sold before.','It says I was a slave.','That’s what I need you to say.','You’re the one with the books.','Forty of them are copper.','Tip the jar out, then.','No. I want the city to say it.','Then prove it.','Go back to the pay table with it.',
  ],
  afraid:['He’d have taken the old man.','What if they don’t come?','What do they want?','What boy?','I may have to speak tomorrow.','They’ll kill you.','And if I lose?','What have I done?','Is anybody up there?','What is it this time?','Is it bad?','And if he doesn’t answer?','And the Spartans?'],
  sorry:['No. I’m sorry.','I’ve brought something from Theodoros.','I haven’t come about money.','My name’s Lykos. I rowed with Sosias.','I’ve come about Timon.','He told us he’d cut it a hair too deep','This was his. Who do I give it to?','I don’t know. Have it.','I didn’t take them.','There’s a bit I always leave out.','There’s too much in here.','What if I’d said no?','He couldn’t remember the face.','I’d break something.','I can’t. I’ve counted it, and there’s nothing over.'],
  tired:['Nine days.','Middle. Left side.','And now?','I want to go home!','I’ve got things to do.','I’ve been living on barley.','I’ve counted it twice.','I’ve done nothing else.','One, and a half.'],
  awe:['I’ve never come in this way before.','Is that her?','It’s like a ship when everybody’s stopped talking.','Up there. Higher than any mountain.'],
  curious:['What have I done? If it’s about the jar','So a tenth of her would be mine.','I’ve never done anything with other people that wasn’t work.','There are six people here. Ask them what they heard.','What does a cousin do?','What are the heads for?','What’s in the box?','A lamp.','A real one?','What gull?','The one at the bank’s got two ears.','Asked you what?'],
  sure:['Lykos.','My own.','(Put up your hand','I’ll say it.','Give me that one. I’ll do this myself.','I was on the Halkyone. I came home','They said it. I only carried it.','I saw a ring. The rest I was told.','Open the gate.','I’m free already.','They wrote us down with the Plataians.','I rowed at Arginousai.','By Zeus, and Poseidon, and Demeter.','Lykos. With a kappa.','They said I’m from here.','I’ll swear to it. Come to the table.','I’ll take it.','I know. I’ll sit with her.','It’s hung well.'],
};
export const TURNS=Object.entries(LINES).flatMap(([mood,l])=>l.map(t=>[plain(t),mood]));
function plain(t){return String(t??'').replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim().toLowerCase()}
/** The mood that is set for a line of his, or null. The longest beginning that fits counts; a short line only as a whole. */
export function turnOf(text){
  const t=plain(text);let best=null,n=0;for(const [k,m] of TURNS)if(k.length>n&&(t===k||k.length>11&&t.startsWith(k))){best=m;n=k.length}return best;
}
