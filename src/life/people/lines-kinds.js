// What people in the street say, by who they are. Every word is ours; nothing
// is quoted. One line of text is one line of speech. A head says when it may
// be said:  # topic who,who | key=value,value | …   (see rules.js)
//
// topics: greet (he has said good day), self (asked about himself), work
// (asked for work), more (asked again and again).
// They are short and about their own business, because one hears them in
// passing and often: a greeting, a sore back, a price, something forgotten.
export const kinds=`
# greet potter
Good day. I won’t shake hands, I’m all over clay.
Mind the board, those are still wet.
Careful there! They’re not dry yet.
Good day. Are you buying, or only looking?
You’re in my light. A bit to the left. Thank you.
Don’t lean on that shelf. It’s not as strong as it looks.
Not just now, I’ve got one on the wheel.
If it’s about the cracked one, you’ll have to ask my brother.
It’s the handles today. They keep coming off.
# self potter
I make cups, mostly. My father made the big jars, but I haven’t got the back for it.
I can do a hundred and twenty in a day, if nobody talks to me.
We’re firing the day after tomorrow, if it doesn’t rain.
My son’s supposed to be learning this. He’d rather go and look at horses.
The painter always gets his name on the front. I only made the thing!
My hands split in the winter. You wouldn’t believe how clay stings.
I used to make them for a man who shipped them to Sicily. That’s all finished now.
I put my mark under the foot, and nobody’s ever asked me about it.
# work potter
Can you tread clay? It’s dull, and your feet get cold. But it’s an obol.
I could do with somebody to carry wood. Not today. Ask me again.
Ask Myrto, at the yard with the two kilns. She’s always short of hands.
Not at the moment. Nobody’s buying.
# greet mason
Shut your eyes, there’s chips flying.
Don’t stand just there. You’ll get one in the eye.
Is it dinner time yet? I can’t see the sun from down here.
You’re standing on my line. No, it’s all right, I’ll do it again.
Good day. Just a moment. One more. There.
You couldn’t pass me that mallet, could you? No, the other one.
Careful, that isn’t wedged yet.
Good day. It’s my wrist. It goes numb by the afternoon.
# self mason
I cut the flutes on the porch up there. Twenty-four to a column. I still see them when I shut my eyes.
My brother did leaves. He was much better than I am. They put him on a ship.
I’ve had this cough since I was twenty. It’s the dust. We’ve all got it.
We got a drachma a day up on the hill, slaves as well. That was good money.
My wife says I tap in my sleep.
I lost the end of that finger on a doorstep. All those years on the temple, and then a doorstep!
It’s all gravestones now. There’s always gravestones.
# work mason
There’s nothing on the hill. They’ve stopped paying.
You could try the Walls. They always need people to carry.
Can you saw stone? It’s sand and water, back and forth, all day long. No, I don’t blame you.
Ask the foreman. He’s the one who’s shouting.
# greet porter
Can’t stop, it’s heavy!
Mind out! Mind your back!
Good day. How far is it to the gate from here?
If I put this down I’ll never get it up again. Good day!
You wouldn’t take the other end, would you?
Can I get past? Thank you!
Is there something running down my back? It feels wet.
What? I can’t hear you, I’ve got a sack on that ear.
# self porter
I’ve got a bad knee, so I charge for stairs.
I’m from Thrace. I was nine. I don’t remember what the village was called.
Two obols a day go to my master, and I keep what’s over. There’s not often much over.
I dropped a whole jar of oil on that corner once. They still talk about it.
I sleep over the stable, with the mule. He’s nice and warm.
It’s the neck that goes first. Feel that. It’s like wood.
I haven’t eaten yet. They don’t pay me till the evening.
# work porter
Stand at the crossroads before it’s light. Somebody always wants something carried.
They pay better at the harbour, but you want good shoes for it.
You can have this one if you like. It’s going up to Melite.
They’re short of men everywhere. You’ve only got to ask.
# greet water
Don’t make me laugh, it’s full.
Mind, I’m dripping.
Can you let me past? It’s heavy.
Good day. There’s such a queue at the fountain today.
Good day. I can’t nod, I’m sorry.
I can’t stop, they’re waiting for this.
This is my third. There’s one more after this.
The fountain’s back that way, if you’re thirsty.
# self water
I go four times a morning. It was three, and then the grandmother moved in.
It’s all right going down. It’s the coming back.
My neck aches the whole time. My mother said you get used to it. You don’t.
You hear everything at the fountain. I’m not saying I listen.
There’s a woman there who sings while she’s waiting. We always let her go first.
I broke one once. I walked about till it was dark, I was so frightened of going home.
I’m getting a bald patch. Just there, where the jar sits.
# work water
Not at the fountain, that’s all women. They’d laugh at you.
The baths always want water. Ask the stoker, round at the back.
There’s a widow in our lane who can’t carry her own any more. She’d give you some bread for it.
# greet maid
Good day. I can’t stop, she’s waiting.
I’m only going for onions, if anybody asks.
Quick, what is it? I’ve got to be back before the bread’s out.
You haven’t seen a little boy with a hoop, have you?
I’m not supposed to talk to people in the street. Good day.
Is it as late as that already?
Good day. If you want the mistress, she’s lying down.
Now I’ve forgotten the salt! I knew there was something.
# self maid
They gave me the last girl’s name, so that they needn’t learn a new one.
I was born in the house. My mother was the cook.
The little one sleeps in my bed. She kicks.
I can read a bit. I got it from listening, when the boy had his lesson.
I sleep next to the kitchen. It’s the warmest place in the house.
She gave me her old earrings, and then she wanted them back.
I’ve got seven obols saved up. I’m not telling you where.
It’s washing tomorrow. I hate washing. My hands come out like plucked chickens.
# work maid
They’re not taking anybody on. They’ve just sold the pony.
The cook wants wood split. He won’t pay you, but he’ll feed you.
Go round to the back and ask. But don’t say I sent you.
# greet servant
I’m in a hurry, he wants it hot.
Is he looking? The one with the stick? No? Then I’ll stand here for a bit.
Good day. Which way are the baths? He’s sent me to the wrong ones.
I’ve been sent for fish, and there isn’t any fish. What do I do now?
Good day, friend.
Don’t talk to me, I’m counting. Four, five. Oh, now I’ve lost it.
He told me to be quick. This is me being quick.
You rowed, didn’t you? You can tell by the shoulders.
# self servant
He calls me boy. I’m forty-one.
I was a carpenter’s son, in Karia. Then a ship came.
When the Spartans built that fort, a lot of them ran for it. I had a boil on my foot.
I row when they need rowers. The rest of the time I do the lamps.
I taught both his sons to walk. The big one doesn’t say good day to me now.
I can keep one obol in six. I’ve got nineteen so far.
They freed everybody who rowed at Arginousai. I was in bed. I had a cold.
# work servant
My master’s looking for somebody. I’m supposed to say that. Don’t do it.
The baths want a stoker. It’s hot, but you get fed.
There’s a man going round hiring for the mines. Whatever he tells you, don’t.
You’re free, aren’t you? Then you can ask at the front door.
# greet wife
Good day. I’m only going to my sister’s.
Good day. My husband’s just coming.
Is the fish man still there? Has he got anything left?
Good day. Do I know you?
No, thank you, we don’t need any. Oh, you’re not selling. Good day.
I’ve left something on the fire, I can’t stop.
Have you seen what they’re asking for onions?
Don’t stand so close, the whole street’s looking.
# self wife
There are ten of us in the house, and two of them are his mother and his aunt.
I’ve got one boy at Samos and one at home. The one at home eats for both of them.
I was fourteen when I came to this street, and I cried for a month. Now I wouldn’t live anywhere else.
I keep the keys. He’s always losing things.
I’m making a blanket for my sister’s wedding. It’s a secret, so if you meet her, don’t tell her.
The baby’s teething. I haven’t slept since the new moon.
My mother-in-law says I put in too much salt. She has two helpings.
# work wife
You’d have to ask my husband. He’ll say no, and then he’ll ask me.
We’ve got a wall that’s leaning, in the yard. Are you any good with walls?
Ask the baker. She can’t manage on her own any more.
Can you mend a loom? I’ve asked all down the street.
# greet widow
Good day. Would you help me over the gutter? Thank you, dear.
Good day, dear. I thought you were somebody else.
You couldn’t read this for me, could you? No, never mind, I’ll ask the boy.
It’s only a drop of oil for the grave. I go every few days.
Good day. Don’t hurry on my account.
Slowly, slowly. It’s my hip.
# self widow
I still put out two cups. I’ve stopped telling my daughter about it.
He’s on one of the stones out there. I can’t read, so I don’t know which.
His brother’s meant to look after me. He came once, and he went off with the good chair.
I’m selling his tools. The plane went this morning.
We were married for eleven years, and he was at sea for five of them.
My daughter wants me to come and live with them. I don’t know. They’ve got four children and a goose.
# work widow
The roof leaks. I can’t pay you much, but I can cook.
You could dig the garden for me. You’d get half the onions.
No, dear. Ask at the bakery.
# greet spinner
Don’t talk to me for a moment, I’ll lose the thread.
Mind the basket.
You’ve got a hole in that sleeve, did you know?
Sit down, if you like. I can’t get up, or I’d have to start again.
Good day. You can talk. I’m only working.
It’s the wool, it’s full of dust. My eyes won’t stop running.
# self spinner
I get an obol and a half for a basket. It takes me four days.
My eyes are going. I do it by feel now. Don’t tell the weaver.
There used to be five of us sitting along this wall. It was never quiet.
Wool’s twice what it was, and it’s bad wool!
My mother could do this while she was walking. I’ve got to sit down.
I spun all the wool for a cousin’s wedding. She’s fallen out with him since.
# work spinner
You? No. You’d only get it in knots.
You could take this over to the weaver for me. She still owes me for the last lot.
There’s hardly enough for me, I’m afraid.
# greet baker
Good day. There’s barley loaves left. The wheat’s all gone.
Don’t touch, they’re hot!
You’re too late for the good ones.
Good day. Is it one or two?
Elbows off, please!
It won’t rise today. It’s the damp.
Have you got it in small? I can’t change that.
Yesterday’s are over there. They’re cheaper.
# self baker
I get up at midnight. I can’t remember when I last had supper with anybody.
I keep burning this arm, and it’s always in the same place.
The flour’s been bad all year. There’s grit in it. It isn’t my fault, but it’s me they shout at.
The lad who takes the loaves round eats one on the way. He thinks I don’t count.
People come in and say, oh, that lovely smell. I can’t smell it any more.
They all want to pay tomorrow.
# work baker
Can you turn a mill? I’ve had to sell the donkey.
Come when it’s still dark. It’s an obol and a loaf.
I need dry wood. I’d pay for that.
# greet elder
What? Oh. Good day.
Good day, young man. Whose son are you?
Would you give me your arm? Only as far as the step.
I came out for something. Now, what was it?
Good day. I’m only having a rest.
Speak up! I can’t hear you!
Is it going to rain, do you think? My knee says it is.
Do I know you? You look like somebody.
# self elder
I’m seventy-eight. Or seventy-nine.
I had the plague, and I got over it. My brother didn’t.
I carried stones for that temple when I was a boy. We had a mule, and when it got old the city gave it its dinner for the rest of its life. The mule!
That’s Koroneia, that knee. I was in the wrong place.
They’ve put me in the little room at the back. It’s a very nice little room.
It’s always soup now. I can’t manage the crusts.
My grandson’s on the Paralos. He’s been to Samos. I’ve never been to Samos.
# work elder
Work? I wish I could.
Ask my son. He sees to all that now.
You can sit in court, for three obols. But you’ve got to be thirty.
# greet juror
I can’t stop, they’ll shut the door on me!
You haven’t seen a token, have you? About so big?
Good day. There’s no court today, and I’ve come all this way.
Good day. Do you know which court’s sitting?
Have you got a quarrel with anybody? No? Pity.
I was up before it was light, to be sure of a seat.
# self juror
I go to court every day, if they’ll have me. It’s three obols.
We had a stolen goat today. They’d brought the goat.
I can’t hear very well, so I watch their hands.
My daughter-in-law’s glad when I’m out of the house. She doesn’t say so.
I always take a cushion. You’d be surprised how long it goes on.
I had a murder last month, and it was the cook! I shouldn’t be telling you that.
# work juror
You’ve got to be a citizen and thirty years old, and then they draw lots for it.
I couldn’t tell you. I haven’t worked since my back went.
Try the harbour.
# greet gentleman
Yes? What is it? Oh. Good day.
Have you seen my slave anywhere? A tall fellow, with a stool.
Good day. I’m afraid I’m late for somebody.
If it’s about money, you’ll have to see my steward.
Is there mud on the back of this? Be honest.
Good day, good day. Have we met?
Good day. You don’t happen to know where the man with the eels has got to?
Do mind the cloak.
# self gentleman
I had a farm with a view of the sea. There are Spartans in it now.
I paid for a warship last year. They haven’t even given me back the ropes.
I paid for a chorus once, and we came second. My wife still brings it up.
I used to have four horses. I’ve got one now, and he’s not well.
I’m having people to dinner, and there isn’t an eel to be had in the whole city.
I’ve got three vineyards. You can see one of them from the wall. There’s a tent in it.
The doctor says I should walk. So I walk.
# work gentleman
No, I’m sorry. I’m having to let people go.
See my steward, at the side door.
I need a man who knows about roofs. You’d better see my steward.
# greet youth
Have you seen my friends? There’s three of them, and one’s got a cock under his arm.
Sorry, were you talking to me? Good day.
Does this look all right? The belt, I mean.
If an old man with a white beard asks you, I wasn’t here.
Good day. You were on the ships, weren’t you? What’s it like?
I’m late! Good day!
You haven’t got an obol, have you? I’d give it back.
We’re going to look at the horses. Are you coming?
# self youth
I’m seventeen. I get my shield next year.
My father wants me to go in with him. It’s hides. I don’t want to.
I ran from here to the Dipylon without stopping. There was a dog behind me.
I’m growing a beard. You can feel it, if you go that way.
I wrote her a poem. She showed it to her brother.
We went up on the wall last night to look at their fires. It was quite boring, really.
My mother cuts my hair. Is it straight?
# work youth
You can have mine. I’m meant to be at my uncle’s.
I don’t know. Ask my father. No, don’t, he’ll want to know where I am.
They’re taking anybody for the fleet. My mother says I’m not to go near it.
# greet child
Are you a sailor?
I’m not lost. I’m waiting.
Look what I’ve got! It’s a beetle. Do you want to hold it?
Can you whistle? I can’t. Listen.
That’s our step!
You’ve got to say the password.
I’m not allowed to talk to you. Good day.
Sh! I’m hiding! Go away!
Have you got anything to eat?
# self child
I’m six. I’m nearly seven.
My father’s on a ship. He’s bringing me a knife.
We had a goose, and then it was a feast. I didn’t know it was going to be her.
I can count to a hundred. Do you want to hear? One, two, three …
I know a bad word. My brother told me.
I’ve got a loose tooth. Look. Look!
When I’m big I’m going to be a horse.
My sister says I was found in a jar.
# work child
You can play with us. But you’ve got to be the Spartan.
You can hold my beetle.
I don’t know. My mother’s got lots. Ask her.
# greet tutor
You haven’t seen a boy with one sandal, have you?
Say good day to the man. Well, he’s shy.
Leave that dog alone! Good day.
Good day. We’re late. We’re late every single day.
Don’t put that in your mouth! I’m sorry. Good day.
I’ve got his lyre and his tablet and his lunch, and now he wants to be carried.
# self tutor
I fell off a ladder, so they put me with the boys.
This is the third one I’ve had. The other two are grown up.
I’m not allowed to hit him. He knows that.
I’ve been going to school every day for twenty-six years. I still can’t read.
He can’t do his letters, and they’ll say it’s my fault.
He’s not a bad boy. He gave me half his egg this morning.
# work tutor
If you had a bad leg, they might give you a boy to look after.
Not at our house. They’d sell me if they could.
# greet archer
Good day. Go on, please. Go on.
Is this your dog? Whose dog is this?
Not here. No standing here. Good day.
Good day. Yes, trousers. Everybody asks.
You have seen a man run past? With a cheese?
No fighting? Good. Good day.
# self archer
I am from the north. It is far. There is much grass.
We live in tents, on the hill. In summer good, in winter no.
In the Assembly I tell them, sit down. They do not sit down.
The city bought us, three hundred. Two of them owe me money.
People laugh how I talk. My mother would laugh also.
I have a bow. Here I never use it. I clean it.
# work archer
You cannot. They must buy you.
Ask the clerk, in the Council house. He knows.
# greet guard
Good day. Move along, please, you can’t stand there.
Anything in the bag? No? Go on, then.
You haven’t got any water on you, have you?
Good day. All quiet.
Is it long till supper?
Halt! No, it’s all right. I thought you were somebody else.
My feet are killing me.
# self guard
I make shields, really. They’ve put me on this till the spring.
It’s two nights on and one off. My wife’s forgotten what I look like.
I’m fifty-two. I thought I’d done with all this.
You count their fires, that’s the job. It was thirty-eight last night.
The helmet’s my brother’s. It’s too big for me. I’ve put wool in it.
It’s not the Spartans that get you, it’s the cold.
# work guard
They’ll take you for the wall. Ask the captain, up those steps.
Do you want my turn tonight? No, I can’t, they’d have my head.
There’s always carrying. Stones, mostly.
# greet farmer
Is it always this loud here?
Good day. We’re only here until it’s over.
Good day. You don’t know where I can get hay, do you?
Do you smell that? That’s rain.
I’m looking for my cousin’s house. All the doors look the same!
Have you seen what they want for a leek here? It’s robbery!
# self farmer
We’ve got a place at Acharnai. We had. Sixty olives.
We’re living in a tower on the wall, four families. There’s always somebody coughing.
I’ve got a bit of ground by the ditch. It’s nine paces. I’ve put beans in.
My youngest’s never seen the farm. She keeps asking me if it’s true about the well.
You can see my roof from the wall. Somebody’s mended it.
I had to sell the ox. I’d rather not talk about it.
I can’t sleep here. It’s the people overhead.
# work farmer
You could come and pick, when the olives are ready. There’s not many left.
I’d take you on, if I had a field.
Can you prune? They all tell me they can, and then I’m left with a stick.
# greet drover
Not behind him! He kicks!
Get up! Get up, you lazy beast! Not you. Good day.
If the brown one follows you, just push her.
Mind your cloak! She’ll have it!
Whoa! Stand still! Good day.
Come on, it’s only a gutter! He won’t go over it. Good day.
You haven’t seen a goat, have you? White, with one horn?
Are you going to walk, or do I have to carry you? Good day. I meant him.
# self drover
We came in over the hills, in the night. You can’t use the road.
He’s fourteen years old, and he’s never once done what I told him.
I sleep at the gate with them. If I don’t, they’re gone in the morning.
I’ve sold two today. I wanted to sell four.
It’s two days from Marathon with goats. On your own it’s one.
That one’s not for sale. My wife’s fond of her.
# work drover
You could walk behind and push the ones that sit down. It’s an obol.
Do you know about goats? No? Then no.
# greet rower
Have they paid you? They haven’t paid us.
What ship?
Good day, brother. You haven’t got a drink on you?
Don’t sit there, that’s pitch.
Is it me, or is the ground going up and down?
We’re off as soon as the wind drops.
I’m not sitting down. I’ve sat enough.
# self rower
I’ve been at it for six years. My hands don’t shut any more. Look.
They owe me for three months.
I’ve been to Samos and Chios and Lesbos, and all I ever saw was the man in front.
I can’t sleep in a bed. It’s too quiet.
Somebody pinched my cushion at Samos. That was a good cushion.
I send half of it home to my mother. She thinks I’m a marine.
# work rower
Go to Zea in the morning. They’re taking everybody.
Ask at the rope-walk. At least it’s dry.
They want people for the pitch. You don’t get the smell out, though.
# greet metic
Good day. Come in, come in, we’re open.
Careful, that’s sharp.
I’ll be with you in a moment.
Good day, friend. You’re not from here either, are you?
Have you got a pot that wants mending? I do knives as well.
I’ve got to get this finished before it’s dark.
It’ll be ready tomorrow! Oh, you’re not him. Good day.
# self metic
I’ve been here for twenty-two years. They still ask me how I like it.
It’s a drachma a month for us, just for living here. And then I pay the same as everybody else on top.
My son was born here. He says I’ve got an accent.
I’ve mended that roof three times, and it isn’t mine. We’re not allowed to buy.
My brother keeps asking when I’m coming home. I don’t know what to tell him.
We’ll have to row again in the spring. They’ve been round already.
# work metic
You could work the bellows. It’s hot, but it’s two obols.
Can you sew? Sails, I mean. No? Come back if you learn.
I’ve got two people already, and nothing for them to do.
# greet foreigner
Excuse me, where’s the harbour? Is it far?
Which is the famous one? They’re all temples!
Good day. Is there anywhere to eat round here?
I can’t help you, I’m not from here.
A man’s just sold me this. What is it?
Good day. Do you know an inn? One without fleas?
# self foreigner
I came to buy oil. I’ve been here a month, and I still haven’t got any oil.
I only wanted to see the temples. And now there’s no ship back.
I’ve been up and down that hill twice today. My feet are finished.
It’s much louder than at home.
They made me pay twice at the harbour. Is that usual?
The fish is good. I will say that.
# work foreigner
I don’t know, I’m sorry. I’m only visiting.
You could carry my bag to the inn. I’d give you an obol.
# greet priestess
Wipe your feet, please.
Good day. No food inside, please.
Good day. Have you come to sacrifice, or only to look?
Not so loud, there’s somebody praying.
Mind the step, I’ve just washed it.
Could you hold that door for me?
# self priestess
They drew my name out. I’d only gone along with my sister.
I get the hides, and a leg from each. We can’t eat all that!
I’ve got the only key. It’s so heavy that I’m getting crooked.
People leave things on the step. There was a wooden foot last month.
It’s mostly ashes. Somebody’s got to carry them out. Nobody tells you that beforehand.
My husband has to get his own supper when there’s a feast. He tells everybody.
# work priestess
You could wash the steps before the feast. There’d be a sausage in it.
We need somebody to hold the animals. Are you good with goats?
# greet seller
Good day! What can I get you?
Good day! Have a look, it doesn’t cost anything.
Don’t squeeze it, please.
Two for an obol! All right, three!
For you I’ll take a bit off.
Not that one. That one’s got a mark on it. Take this one.
If you’re not buying, would you stand to one side?
I’m just packing up. What did you want?
# self seller
I’ve had this place for sixteen years. My mother had it before me.
I’m here from when it gets light till it gets dark, and my legs know it.
They fined me last month for a short measure. It was a new measure!
I haven’t sold a thing since noon. It’s the wind. People don’t stop.
The woman next to me sells exactly the same as I do. We don’t speak.
If it rains, I’ve paid for my place, and I take it all home again.
# work seller
Could you mind the stall for me while I … no. No, better not.
Somebody’s got to fetch it up from the harbour. It’s an obol, and you’re off before it’s light.
Can you shout? Go on, then. No, louder.
# more *
I’ve got to get on, I’m afraid.
I really can’t stop now.
That’s all I know, honestly.
Ask somebody else, would you? I’m busy.
Was there anything else?
Not now. Another time.
You do ask a lot.
I’ve told you everything. There isn’t any more.
I’m sorry, somebody’s waiting for me.
Good day! I did say good day.
# bye *
Good day.
Good health to you.
Go well.
Good day, then.
Go well. Look after yourself.
Mind how you go.
Good health. I’ve got to get on.
All right, then. Good day.
And you. Go well.
Good day. Mind the cart!
Go well. I’m glad you stopped.
Good day to you.
# bye maid,servant,water,porter
I’ve got to run. Good day!
Go well. They’ll be shouting for me.
Good day. That was a nice rest.
# more child
I’ve got to go home now.
I don’t know any more.
You ask a lot of questions.
# bye child
Bye!
Bye! Come back tomorrow!
# bye elder,juror
Good day, good day. What did he say his name was?
Go well. Remember me to your father.
`;
