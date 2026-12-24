// The feasts of the Attic year that fall inside the game's months. Days after
// Mikalson, The Sacred and Civil Calendar of the Athenian Year (1975), and
// Parke, Festivals of the Athenians (1977). sure: known · near (the month is
// known, the day is worked out). One line each, in our own words.
export const festivals=[
  ['Hekatombaion',12,1,'Kronia','Masters and slaves eat at one table, for a day.','known'],
  ['Hekatombaion',16,1,'Synoikia','For the day when Attica became one city.','known'],
  ['Hekatombaion',28,1,'Panathenaia','Athena’s birthday. The robe goes up to the rock.','known'],
  ['Boedromion',5,1,'Genesia','A day for dead fathers, kept by the whole city.','known'],
  ['Boedromion',6,1,'Artemis of the Wild','Five hundred goats for Marathon, still being paid off.','known'],
  ['Boedromion',15,7,'The Mysteries','To Eleusis by sea, since the Spartans sit across the road. Nobody says what happens there.','known'],
  ['Pyanopsion',7,1,'Pyanopsia','Beans in a pot for Apollo. Boys carry a branch from door to door.','known'],
  ['Pyanopsion',8,1,'Theseia','For Theseus, whose bones were brought home from Skyros.','known'],
  ['Pyanopsion',11,3,'Thesmophoria','Three days on the hill for the wives of citizens. No men.','known'],
  ['Pyanopsion',24,3,'Apatouria','The brotherhoods meet, and new children are written in.','near'],
  ['Pyanopsion',30,1,'Chalkeia','The smiths’ day. The loom for Athena’s new robe is set up.','known'],
  ['Maimakterion',20,1,'Maimakteria','For Zeus of the storms, so that he may be mild.','near'],
  ['Poseideon',18,3,'Country Dionysia','Every village on its own day: a pole, a song, new wine soon.','near'],
  ['Poseideon',26,1,'Haloa','The threshing floors, in winter. Women’s business.','known'],
  ['Gamelion',12,4,'Lenaia','Dionysos in the cold. New comedies.','near'],
  ['Anthesterion',11,3,'Anthesteria','The jars are opened. On the third day the dead are sent home.','known'],
  ['Anthesterion',23,1,'Diasia','For Zeus the Kindly, outside the walls. Cakes shaped like animals.','known'],
  ['Elaphebolion',10,6,'City Dionysia','Tragedies from first light, for days.','near'],
  ['Mounichion',16,1,'Mounichia','Round cakes with candles, for the full moon over the harbour.','known'],
  ['Thargelion',6,2,'Thargelia','First fruits for Apollo.','known'],
  ['Thargelion',19,1,'Bendideia','For the Thracian goddess, down in Piraeus. A torch race on horseback.','known'],
  ['Thargelion',25,1,'Plynteria','Athena’s old image is undressed and washed. A bad day to begin anything.','known'],
  ['Skirophorion',12,1,'Skira','A white parasol goes out on the road to Eleusis.','known'],
  ['Skirophorion',14,1,'Bouphonia','An ox is killed for Zeus. Then the axe is put on trial.','known'],
].map(([month,day,days,name,text,sure])=>({month,day,days,name,text,sure}));
export const inMonth=name=>festivals.filter(f=>f.month===name);
