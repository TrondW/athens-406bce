// What people in the street say, by who they are. Every word is ours; nothing
// is quoted. One line of text is one line of speech. A head says when it may
// be said:  # topic who,who | key=value,value | …   (see rules.js)
//
// topics: greet (he has said good day), self (asked about himself), work
// (asked for work), more (asked again and again).
export const kinds=`
# greet potter
Good day. Don’t shake my hand, it’s still wet.
Stand there if you like. You’re keeping the sun off the rims, and they need it.
Day. If you’ve come about the cracked one, it was cracked when you bought it.
Mind the board. Eleven cups, and I’ve counted them.
You can talk. My feet are busy, not my ears.
I had this one centred. Say something short.
Good day. Is there clay on my face? There’s always clay on my face.
If you lean on that shelf we’ll both be sorry, and one of us will be poor.
# self potter
My father threw jars. I throw cups. My son wants to be a cavalryman.
I’ve made nine thousand cups, near enough. I drink out of my hand.
I put my mark under the foot, where nobody looks. I know it’s there.
I burned a whole kiln the week my daughter was born. Everybody said it was luck. It was forty jars.
The black comes out black because it’s been starved of air. I know some people like that.
The painter gets his name on the front. I get mine on the floor.
My back is sixty. The rest of me is thirty-four.
# work potter
Can you tread clay? It isn’t hard. It’s only long.
I need wood carried, and I need somebody who can count to three hundred without talking.
Ask at the yard with the two kilns. The widow pays on the day, and she looks at your hands, not at your cloak.
Not this month. The ships that took my cups to Sicily don’t go to Sicily.
# greet mason
Good day. Close your eyes for the next one. Chips.
Stand behind me, not beside me. The last man who stood there blinks to this day.
Day. Is it noon? I can’t tell by the stone, it’s white all day.
You’ve walked over my line. No, leave it. It was a poor line.
Good day. This was a mountain once. Now it has an appointment.
Wait. One more tap. No. Two more.
Morning. If you want to touch it, touch it with the back of the hand.
# self mason
I cut flutes. Twenty-four to a column, and nobody has ever counted them but me.
I worked next to a slave on the temple up there. We both got a drachma. He gave his away and I drank mine.
I can tell you which quarry a man comes from by his cough.
I had a brother. He carved leaves. They came and asked for rowers, and leaves can wait.
My wife says that I tap in my sleep. She says that I’m good at it.
I’ve got a finger that knows when it’ll rain. It’s the one that isn’t there.
Every block I ever set, I set a small coin under. No, not silver. I’m pious, not mad.
# work mason
On the hill they’ve stopped paying. They haven’t stopped coming to look at what we did.
Do you know which end of a chisel to hold? You’d be surprised how many ask me for work.
There’s always hauling. Bring your own shoulder.
Go up to the porch with the stone women and ask for the one who counts. Then stand still while he counts you.
# greet porter
Talk to the front of me. I can’t turn round.
Good day. Is it far to the gate? Say no.
If I put this down I’ll never pick it up. So walk, or be brief.
Day. Mind the corner of it. The corner has no manners.
Eh? Say it on the other side. This ear’s full of sack.
Good day. No, I don’t need a hand. Well. Which hand?
You’ve been a carrying man. You looked at the load first and then at me.
Every man I meet says good day. Not one says give it here.
# self porter
I’ve carried every meal this street has eaten. Nobody’s asked me in to one.
They pay by the load, not by the stairs. I ask about stairs now.
I’m from Thrace, on a river that you couldn’t pronounce. I can’t either, any more.
Two obols a day go to my master. What’s over is mine. Some days, what’s over is the walk home.
I dropped one, once. Oil. They still call that corner by my name.
I had shoes when I started. I had a neck, too.
I sleep over the stable. It’s warm. The mule and I have an understanding about the straw.
# work porter
Stand by the crossroads at dawn with your hands empty. That’s the whole of the art.
At the harbour they pay more and they drop more. On you, mostly.
Take the other end of this. No? Then it’s not work you want, it’s money.
They’re short of backs since the ships went. Say a price. Say it as if you’d eaten.
# greet water
Good day. Don’t make me laugh, I’ve got twelve measures on my head.
Yes, it’s full. Yes, it’s heavy. Good day.
You can walk beside me. In front of me, you’re a puddle.
Good day. I’d nod, but you see how it is.
If you’ve come to ask for a drink, the fountain’s behind me, and it’s free.
Talk while I walk. If I stand still it gets heavier. I don’t know why.
Morning. That was the second. There are four.
# self water
I know everybody’s business. They think that a jar has no ears.
Four trips before the sun’s over the wall. After that you’re queueing with the cooks.
My mother carried this same jar. She had a longer neck.
I’ve never spilled one. I’ve set one down and wept, but I didn’t spill it.
I count steps. It’s three hundred and ten to the fountain, and four hundred and two back.
There’s one woman there who sings. We let her go first, so that she’ll be done sooner.
I was offered a boy to carry it for me. He was eight. I carried him home as well.
# work water
For a man? At the fountain? They’d laugh you into the basin.
Ask the bath-keeper. He wants water twice a day, and he’s too proud to be seen fetching it.
There’s a widow on our lane who’d give bread for two jars. Tell her that they were clean.
# greet maid
Good day. I’m not standing about. If anybody asks, you asked me the way.
Quick, then. She counts how long I’m gone. She does it with lentils.
Good day, sir. Or not sir. I can’t tell with you.
I’ve to be back before the bread’s out. What is it?
You’ve got a kind face. It doesn’t help. I’m still late.
Good day. If it’s for the mistress, she’s out. She’s always out. She’s upstairs.
Don’t walk with me past the corner house. There’s an old man there who tells.
# self maid
They call me Syra. I’m not from Syria. It was the last girl’s name, and it was on the door.
I was born in the house. That’s better than bought. That’s what those of us who were born in it say.
The little one calls me mother when she’s asleep. I don’t wake her.
I can read. Nobody’s asked me, so nobody knows. Now you do.
I sleep by the kitchen. It’s the best place in the house, and none of them has noticed.
She gave me her old earrings, and then she asked for them back. I’d only had the holes a week.
I’ve seven obols, in a place. I’m not telling you what it’s for. It isn’t for earrings.
# work maid
In our house? They’ve sold the pony and kept the groom. Come back when it’s the other way round.
The cook wants wood split. He’ll pay you in what’s left, and there’s never anything left.
Ask at the back. If you ask at the front they’ll say no before you’ve opened your mouth.
# greet servant
Good day. Whose are you? No. I can see that you’re not. Lucky.
He wants it hot, and it’s half the city away. Walk with me or let me go.
Good day, friend. Don’t stand so straight, they’ll think that something’s wrong.
Is he looking? The one with the stick. No? Good day, then.
Day. I’m on an errand. I’ve been on it since I was nine.
I know that walk. You’ve sat on a bench with a hole beside it for the oar.
You said good day as if you meant it. Say it again. It’ll last me till supper.
# self servant
He calls me boy. I’m forty-one.
I was a carpenter’s son in Karia. Then there was a ship. That’s all of it.
I had a chance to run, when the fort was new. Twenty thousand did. I had a boil on my foot.
I row when they need rowers, and I’m furniture when they don’t.
I’ve taught two of his sons to walk. One of them hits me. The other one looks away.
He lets me keep one obol in six. I’ll be free when I’m ninety-three. I worked it out with beans.
They freed the ones who rowed at Arginousai. I had a cold that week. Imagine. A cold.
# work servant
You’re free and you’re looking for work. I’d like to be that sort of tired.
There’s a man who hires for the mines. Don’t. Whatever he says, don’t.
The baths want a stoker. It’s warm, and nobody looks at your face.
My master’s hiring. I’m saying it because he told me to say it. Look at my face while I say it.
# greet wife
Good day. My husband’s just behind me. He isn’t, but he is, if you see what I mean.
Good day. I’m going to my sister’s, and I’m going slowly.
Do I know you? No. Then good day, and that’s as far as it goes.
Good day to you. If you’re selling, no. If you’re buying, not here.
Good health. You’re the first man today who’s spoken to me and not to my basket.
Good day. Don’t come closer. It isn’t you. There’s a woman at that window with nothing to do.
I’m out for a funeral, a birth and a leek. Good day.
# self wife
Ask for the wife of the man with the green door. That’s how it’s done. I had a name, my mother used it.
I run a house with nine mouths in it. He votes about the fleet. We’re both tired.
I came to him at fourteen, with three chests. I still have the chests.
I keep the keys. He thinks that he does.
I go to the wall at night and look for lamps at sea. I say that I’m airing the blankets.
I have a son at Samos and one at the table. I cook for two sons.
I weave better than Athena. I say that very quietly, and I look up afterwards.
# work wife
My husband hires. I tell him whom. What can you do?
There’s a wall in our yard that leans. It leaned when I came. If you can straighten a wall, knock.
Ask the baker. She lost two men to the ships, and she’s carrying her own flour.
Can you mend a loom? No. Nobody can. They all say that they’ll look at it.
# greet widow
Good day. You needn’t lower your voice. I’m used to loud ones.
Good day. You’ve stood aside for me. People do. It’s the black. It’s like being an ox-cart.
Good health. I’m not going anywhere. I only have it on my way.
Good day. Were you at sea? No, don’t say. They all look like it now.
Good day, my dear. I thought for a moment that you were somebody.
# self widow
I still put out two cups. I drink the second one, so that it isn’t wasted.
They tell me that he’s on a stone. I can’t read. I went and put my hand on all of them.
His brother’s supposed to look after me. He looks. I’ll give him that.
I sell his tools one at a time. Today was the plane. I’ve kept the hammer. I don’t know what for.
I was married eleven years, and he was home for six. We got on very well.
My son’s name is his grandfather’s name. That’s how we get them back.
# work widow
I’d pay you to talk about somebody else’s troubles. No. Ask at the bakery.
There’s a roof that wants a man on it. I used to have one.
Dig my bit of garden, and half the onions are yours. All right. A third.
# greet spinner
Good day. Watch the thread. It’s longer than you are.
Sit, if you want to talk. If you stand, I look up, and then it knots.
Good day. I can do this and listen. I can do this and sleep.
Mind the basket. That’s somebody’s wedding, still in lumps.
Good day. You’ve a hole in that sleeve. I’m not offering. I’m only saying that I’ve seen it.
# self spinner
I’ve spun enough to go to Troy and back, and I’ve been as far as the fountain.
My eyes are going, so I do it by the feel. It’s better. The eyes kept interfering.
Wool’s twice what it was. The sheep went to Euboia, and nobody asked them either.
I had four daughters at this wall, all spinning. It was like bees. Now it’s one bee.
My hands do it by themselves. I found one doing it at my mother’s funeral.
# work spinner
Can you card wool? You’d have to sit with women and hold your tongue. So, no.
Take this to the weaver’s and bring back what she owes me. Bring back what she says, too.
# greet baker
Good day. Don’t breathe on it, it’s rising.
You’ve come for bread. Everybody who’s that polite has come for bread.
Good day. If there’s flour on you, it’s mine and I want it back.
Come round this side. The heat’s that side, and so is my temper.
Day. Yesterday’s is cheaper. It’s also a very good doorstop.
Good day. Elbows off. That’s somebody’s supper you’re leaning on.
# self baker
I get up when the thieves go home. We say good morning to each other.
A loaf’s a loaf, I say. Then I see what they’re putting in it down the road.
I’ve burned this arm in the same place nine times. You’d think that the arm would learn.
I give the last one to the boy who doesn’t ask. The ones who ask are all right.
They say that a baker’s wife should be fat. Tell that to the price of wheat.
# work baker
Can you turn a millstone? The donkey’s been sold. I’m not joking. That’s what I’m asking you.
Come before it’s light, and leave your opinions at home. An obol, and a loaf that went wrong.
Wood. Bring me dry wood and I’ll never say a hard word to you.
# greet elder
Speak up. No, that’s too loud. There.
Good day, young man. You’re all young men. It’s very tiring.
Stand where I can see you. No, that’s the sun. That’s better.
Good day. I was going somewhere. It’ll come back to me, or I’ll go home.
Good day. Do you know, you walk like a man I didn’t like. It’s not your fault.
You’ve time to say good day. In my time everybody had time, and nobody said it.
Good health. I’ve just sat down. I’ve been just sitting down since breakfast.
# self elder
I was at the wedding where they danced on the news from Sicily. The first news. It was good news, the first.
I had the plague and I lived. People said that I was lucky. I had five in the house.
I carried stones for that temple when I was a boy. If you look at the third step, it’s crooked. That’s mine.
My knee was at Koroneia. The rest of me got away.
I’ve buried three friends this year. It’s getting so that I’m the only one who remembers me.
I’ve been wrong about every war so far. I’m keeping quiet about this one.
I’ve got one tooth and it’s in the wrong place.
# work elder
Work! At your age I’d built a wall. It fell down, but I’d built it.
They’ll pay you three obols to sit on a jury. You have to be over thirty, a citizen, and asleep.
Ask my son. He’ll say no. Say that I sent you. He’ll say no faster.
# greet juror
Good day. Which court are you? No? Then you’re in the queue for nothing.
I can’t stop. If the lid’s on the box, I don’t get in, and if I don’t get in, I don’t eat.
Good day. Guilty. I’m sorry. It’s a habit.
Ah. You look like a man with a dispute. No? A small one?
Good day. Stand back a little, you’re between me and three obols.
# self juror
I’ve condemned a general, a baker and a dog. The dog had the best speaker.
Three obols. It buys the barley, the wood and a bit of something with a face.
My son says, stay at home, father. At home nobody begs me for mercy.
You learn to listen to the water. The clock, I mean. Nobody lies in the last cupful. They haven’t time.
I always sit by the door. You can see their wives’ faces from there.
I once let a man off because he fainted. He’d fainted the year before, too. I remembered it on the way home.
# work juror
Sue somebody. It’s the only trade that’s never been short of flour.
You need to be thirty and in the book of your deme. I can see from your feet that you’re not in a book.
# greet gentleman
Yes? Oh. Good day. I took you for somebody’s.
Good day. I’m not hiring, and I’m not lending. Otherwise, very good day.
Good day. Walk on this side of me, would you? There’s a man over there whom I owe a dinner.
Good day to you. You’ve an honest face. I was told to beware of those.
Ah, good day. Tell me, is this cloak too much? Before noon?
Good day. If it’s about the ship, I paid for a ship last year.
You greeted me first. Quite right. Though I was about to.
# self gentleman
My grandfather had a farm with a view of the sea. The Spartans have the view now.
I paid for a chorus. We came second. Do you know what a man gets for coming second? The bill.
I’ve three vineyards. I can see one of them from the wall. There’s a tent in it.
I don’t do anything. It takes a great deal of money, and lately I’ve had to do it on less.
I was at a very clever dinner last night. I haven’t the least idea what was said.
My wife keeps the accounts, and I keep up appearances. She’s the better of the two.
I ride. I had four horses. I ride one, and I speak highly of the others.
# work gentleman
My good man, there isn’t a wall in my house that can afford you.
See my steward. He’ll keep you waiting. It’s all he has left to do.
Can you teach a boy the lyre? No. He can’t learn it either.
There’s hedging to be done at Kephisia. You’d have to ask the Spartan garrison to move their feet.
# greet youth
Day. Did you see him? The one with the crowns. He went past just there!
What? Yes. Good day. I’m not doing anything.
Good day. Is my strap straight? Don’t laugh.
Did they send you? Tell them that I’ve gone already.
Hey. You’ve rowed, haven’t you? Look at the arms on him.
Good day. If you see a man with a white beard looking for me, you didn’t.
# self youth
I’m seventeen. Next year they give me a spear and an oath. I’ve been practising the oath.
My father says law. My uncle says ships. Nobody’s asked my mother, and she says goats.
I ran the length of the Dromos before anybody could catch me. I had their figs.
I’m going to have a horse. I’ve got the bridle.
I wrote a poem. It had a ship in it. Everybody said, ah, a ship.
I shaved. Can you tell? No, before that.
# work youth
You can have mine.
There’s a man who pays boys to shout his figs. You’d have to stand on a box. And be a boy.
My uncle wants somebody to walk behind him and look poor. I was too fat for it.
# greet child
Are you a sailor? Say something in sailor.
I’m not lost. I’m waiting for somebody to find me.
Good day. I’ve got a beetle. Do you want to see it? You have to say yes first.
You’ve got big hands. Can you break a nut?
I’m not allowed to talk to people. Good day!
Shh. I’m hiding. It’s been a long time. I think they’ve gone home.
That’s my step. You can stand on the other one.
# self child
I’m six. I was five, but it was for ages.
My father’s on a ship. He’s bringing me a knife. He said a small one.
I had a goose. We don’t talk about the goose.
I know a word that you’re not allowed to say. I can’t tell you which one it is.
When I’m big, I’m going to be a horse. Or an archer. Or have a stick.
My tooth came out. I put it in the wall. The wall’s got four now.
# work child
You can hold my beetle. I can’t pay you.
You could be the donkey. Nobody ever wants to be the donkey.
My mother says that my father works. He isn’t here, though.
# greet tutor
Good day. If you see a boy with one sandal, he’s mine. He belongs to them, I mean, but he’s mine.
Good day. Speak quietly. He’s learning, and it startles him.
Good day, sir. I’m on my way to school. I’ve been going there for twenty-six years, and I still can’t read.
A moment. Leave the dog alone! Good day.
Good day. I carry the lyre, the tablet and the blame.
# self tutor
I fell off a ladder, and the master said, well, now he’ll do for the boys.
This is the third one. The first two are captains. They nod to me from the other side of the street.
I may hold him by the ear. It’s in the arrangement. I hold him by the hand.
I sit at the back while the master beats Homer into them. A good deal of it has gone into me.
When he’s eighteen he’ll be a man, and I’ll be the old fellow who carries things.
# work tutor
If you’ve a bad leg and a good temper, there’s always somebody’s son.
Don’t take a post in a house with a stepmother. That’s all I know, and it took me twenty years.
# greet archer
Move along. No, you may stand. But stand along.
Good day. I am asking everybody. Is this your dog?
Day. You go that way. I say it to all. That way is good.
Good day. I am not cold. I am asked this each day. These are trousers.
You I have seen. By the ship sheds. You did nothing. I remember.
Go by, go by. Good health. Go by.
# self archer
I have three hundred brothers here. We have one language and no mothers.
The city bought me. The whole city. I look at them in the square and I think, which part is yours?
They laugh how I speak. In my own speech I am very funny. You must take my word.
At home we shoot from the horse. Here I shoot nobody, from the feet.
I have a tent on the hill, and from it I see the sea. It is the wrong sea.
# work archer
You must be bought. It is not difficult. I do not advise.
Ask the clerk of the Council for the street-cleaning. He owes me one kindness.
# greet guard
Halt. No, go on. I only wanted to say it.
Good day. Don’t lean on the shield, it isn’t mine.
Day. All quiet. It’s the only thing it ever is.
Say your business. Good day? That’s not business. Good day.
Good day. Is there a smell of fish from that door, or am I dreaming on my feet?
# self guard
I make shields. That’s my trade. Then they gave me one, and I saw where I’d been doing it wrong.
Two nights on, one off. My wife says that she’s married to a helmet.
I’m fifty-two. They said, only the walls. I said, they’re long walls.
I can sleep standing. I was a year in Potidaia. There you learned to sleep freezing.
I count the fires at Dekeleia. When there are more, I say so. When there are fewer, I don’t say it aloud.
# work guard
Take my place till supper. I’m joking. What would you want for it?
They’ll take any man for the wall who can stay awake. They’ve stopped asking about the other things.
# greet farmer
Good day. Is it always this loud? Every day?
Good day. You’re standing on dirt, there, and nobody’s growing anything in it. It hurts me to look.
Good day. We’re only here for now.
Day. Do you smell that? Rain. No. It’s a tanner.
Good health. You’ve got a farm? No. Nor have I. Good health.
Good day. I say it to everybody. At home I knew who I was saying it to.
# self farmer
I had sixty olives at Acharnai. I can tell you about each one, if you’ve got the afternoon.
We live in a tower on the wall. Four families. You learn who snores.
I plough the bit by the ditch. It’s nine paces long. The ox takes three to turn round, so I borrowed a smaller ox.
Seven years. My youngest thinks that a farm is a kind of story.
I bury an onion here and there. In case. You’d be surprised what you find in this city in spring. That’s me.
When it’s clear I go up on the wall and look at my roof. Somebody’s mended it. I don’t know how to feel about that.
I brought the door with me. The whole door. It’s leaning on a wall in the Pelargikon, and we go round it.
# work farmer
Can you prune? Can you graft? No. Nobody here can do anything. They can all talk.
There’s picking when the olives turn. Inside the walls it’s forty trees and four hundred pickers.
I’d hire you tomorrow. First I’d need the field.
# greet drover
Good day. Go round behind, not in front. He’s shy in front.
Stand still a moment, they think that you’re a gate.
Good day. If one follows you, it’s the brown one, and I want her back.
Whoa. Not you. Good day.
Mind your cloak. She’s had two today.
Good day. You take that side of the street. We’ll be wanting the rest.
# self drover
I walk at the pace of the slowest. You see more. Mostly you see the same tail.
He was my father’s donkey. He still looks round for him at the corner.
I sleep in the straw at the gate, with one hand on a hoof. If they go, I go.
In from the Marathon side with these. By the hills, at night. Tell nobody, they’ll put a tax on the hills.
I sold the best one yesterday. I’ve been short-tempered all day, and there’s nobody to say sorry to.
# work drover
Can you whistle? Through the teeth, low. No. That’s for dogs.
Walk behind them to the Sacred Gate, and I’ll give you an obol. If you still have shoes, I’ll give you two.
# greet rower
Day. Which bench? No, don’t tell me. Low. You duck when there’s nothing there.
Good health. They haven’t paid us. I say it to everybody, in case it’s you.
Good day. Is the ground moving, or is it only me?
Brother. Sit down, or lean. Nobody who’s rowed ought to stand for nothing.
Good day. If you’ve a fig on you, I’m your oldest friend.
Day. I’ve a cushion for sale. Hardly sat on. That’s a lie.
# self rower
I was on the Eleutheria. She’s a good boat. She leaks like a cook.
My hands won’t close, and they won’t open. They’re the shape of an oar. I hold my cup with two.
I can’t sleep in a bed. There’s nobody’s knees in my back.
Three obols a day, they said. Half now, half when we’re home. I’m home.
I’ve been to nine islands, and I couldn’t tell you what one of them looks like. I row backwards.
There were a hundred and seventy of us. I knew nine of them. The nine that I could smell.
# work rower
Can you pull? They’ll take you at Zea tomorrow, and they won’t ask what you’re running from.
Go to the ropewalk. It’s dry, and you’re only going backwards again. You’ll feel at home.
The ship sheds want pitch-boys. You’ll smell of it till you’re married, and after that you’ll hear about it.
# greet metic
Good day. I pay my tax, before you ask.
Good health. You’re not from here either. You looked up at the corner to see which way was the sea.
Good day, friend. I say friend. It costs nothing, and you can’t be fined for it.
Day. You buy? You sell? No? Then you talk. Good. It’s cheap.
Good day. Twenty-two years in this street, and they still ask me how I like it.
# self metic
I came for one summer. I’ve buried a wife here. A whole dead woman, and they tell me I’m a guest.
A drachma a month for the right to breathe. I calculate that I breathe better than most.
I need a citizen to speak for me in court. Mine’s deaf. It’s cost me two cases, and it’s won me one.
My son was born by the Eridanos. He talks like a fishwife, and he can’t own the roof he’s under.
I’ve rowed for them, and I’ve sewn sails for them. At the feast I carry a tray. I carry it very well.
In my city we had a square, too. Smaller. Better plums.
# work metic
You work with your hands? Then come to us. A citizen will hire you too, but he’ll be ashamed of it, and it comes off your pay.
There’s a man from Phokaia with a wool store. Say that I sent you. No. Say that you never met me. That’s better.
Learn weights. Everybody can carry. Nobody can count.
# greet foreigner
Forgive me. Which one is the temple? They are all the temple.
Good day! Is it true that you talk about everything before you do it?
Good health. I was told to see the ships, the goddess and the fish. I’ve seen the fish.
Good day. A man sold me this. What is it?
Ah, somebody who stops. I’ve asked nine people. They all began with, well, what do you mean by it?
# self foreigner
From Kos. I came to buy oil, and I’ve bought a cloak, two cups and a cold.
From Kyrene. It’s hot, and there are more sheep than words. I miss both.
I’m from Chios. We were your friends, then we weren’t. My brother’s for you and I’m for selling wine.
I came for the plays. They told me that they’re in spring. I’ll wait. What do people do till then?
At home I’m somebody. There’s a bench with my name on it. Here I hold my own coat.
# work foreigner
I have no work, but I’ll give you an obol if you tell me what everybody’s so angry about.
You could carry my bag. Not far away with it. With me.
# greet priestess
Good health. Is that mud? Then wipe it off before you go in, and not on the step.
Good day. If you’ve come to ask her for something, everybody has. If you’ve come to say thank you, come through.
Good health. Stand a little to that side. I’ve just swept the other.
Good day. Have your hands touched blood, birth or fish? Fish is all right.
Quietly, please. I’ve a goat here who doesn’t know yet.
# self priestess
I was drawn by lot. Out of all of them. My mother-in-law hasn’t spoken to me since, so there’s a blessing already.
I get the skins, a leg from each, and the cold in my knees.
People think that I talk to her. I sweep. Now and then I notice that I’m not alone.
I have the key. It’s as long as my arm. When I come in at night my husband says, who goes there.
Somebody left a wooden foot last week. A good one. I do hope that he’s walking.
# work priestess
She wants her steps scrubbed before the feast. I can offer you a sausage and a clear conscience.
Carry the baskets behind the procession, and look at the ground. You’d be good at it. That wasn’t an insult.
# greet seller
Good day! Feel that. Go on. No, the top one.
What are you looking for? I’ve got it. If I haven’t, you don’t want it.
Good day. For you, the price. For him behind you, another price.
Don’t just look. Looking wears them out.
Good day. You’ve the face of a man who beats people down. I’m already sad.
Three left. There were three left this morning too, but I’ve been lucky with the word left.
Come closer. It’s cheaper if I don’t have to shout it.
# self seller
I sit here from dawn till the shade’s gone, and I know the feet of the whole city. Yours have been a long way.
My mother had this pitch. She’d sell a man his own hat.
I’ve been fined for a short measure. It was the measure’s fault. It’s been in the sun.
Citizens say that it’s shameful to sell. Then they come and buy, and it’s suddenly not shameful at all.
I lost a tooth over this spot. The other woman lost two. Good morning, dear! That’s her.
If it rains, I pay for the pitch and sell nothing. If it doesn’t, they say that the figs are dry.
# work seller
Can you shout? Let me hear. That’s talking.
Mind the stall while I see a man about a drain. If anybody offers less than three, look hurt.
There’s fetching from the harbour every other day. You leave in the dark and come back in the heat, and I complain. That’s the post.
# more *
Still here? You’ll take root.
We’ve said good day. How much better can it get?
I’ve told you all I know. I’ve told you some that I don’t.
Ask me tomorrow. I’ll have had time to make something up.
You’re the most polite nuisance I’ve met this week.
I’ve a pot on the fire. In a manner of speaking.
No, truly. Good day.
That’s the bottom of the jar. There’s only grit after that.
One more, and I’ll have to ask you to supper, and there isn’t any.
You could try talking to that wall. It’s from an older family.
# bye *
Go well.
Good health to you. Mind the step.
Go well. If you hear better, come and tell me.
Go on, then. The day won’t walk itself.
Good health. Keep to the shady side.
Go well. I had something else to say. It’s gone.
Good day, then. Or good evening. One of them.
Go well. And tie that sandal.
Go well, friend. If I said anything wrong, I’ll have forgotten by tonight.
Good health. And eat something.
# bye maid,servant,water,porter
Go well. I’ll run now, and then I was never here.
Good health. You didn’t see me sit down.
Go well. That was the longest rest I’ve had since the new moon.
# more child
I have to go. No, I don’t. I just said it.
That’s all the things I know. There’s one more, but it’s a secret.
You ask a lot. You’re like me.
# bye child
Bye! The beetle says bye.
You’re going? People always do, just when it gets good.
# bye elder,juror
Go well. Slowly. It’s where everybody ends up anyway.
Go, go. I’ll be here. It’s what I do.
`;
