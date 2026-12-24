// What every carved slab of assets/reliefs follows, and how sure that is.
//   attested   a piece of this type from Attica survives, or a text names it, from the decades around 406 BCE
//   plausible  the type is Attic, but the pieces we know are older, later, copies, or their date is open
//   ours       nothing like it survives; made up in the manner of the time
// web names a page that was read or found by search. What has none stands on general knowledge and was not looked up again.
// The carvings are new compositions after the types, never casts of the pieces named; paint, words and places are ours.
// Earth and mineral colours, thinned with wax and rubbed: Egyptian blue, azurite, haematite red, ochre, malachite, purple, soot, rose, worn blue; bare stone.
export const pigments={B:0x456b92,D:0x2d4a75,R:0x95412f,O:0xbd8a43,G:0x587d5b,P:0x6d4860,K:0x4d3d34,S:0xc4917f,H:0x88a5b0,bare:0xe6dac6};
const type=(state,title,after,web)=>({state,title,after,...(web?{web}:{})});
export const reliefTypes={
  // gifts to the gods
  'asklepios-family':type('plausible','A family before Asklepios and Hygieia','Votive slabs from the shrine on the south slope, founded 420/19; most that survive were made after 400'),
  'asklepios-mother':type('plausible','A mother and her children before Asklepios','Slabs from the same shrine on which Hygieia leans beside her father; most after 400'),
  'asklepios-healing':type('plausible','Asklepios lays his hands on a sleeping woman','Relief from Piraeus: the god bends over the sleeper, Hygieia behind him, the family praying; dated about 350'),
  'eleusis-three':type('attested','Demeter gives the corn to Triptolemos, Kore behind him','The great relief from Eleusis, about 440-430, Athens NM 126; here a gift of smaller size'),
  'demeter-kore':type('plausible','A family before Demeter and Kore','Votive slabs from Eleusis and the city shrine; the two with torches from the late fifth century on'),
  'athena-family':type('attested','A family brings a sheep to Athena','Family slabs from the Acropolis, from Acr. 581 (about 490) through the fourth century'),
  'athena-thinking':type('attested','Athena leans on her spear before a stone','Acr. 695, about 460'),
  'artemis-girls':type('plausible','Girls brought before Artemis','Family slabs from Brauron; those that survive whole are of the fourth century'),
  'artemis-hunting':type('plausible','Artemis hunting with her hound','Votive slabs to the huntress, late fifth and fourth century'),
  'nymphs-cave':type('attested','Hermes leads the Nymphs past Pan and Acheloos','Relief of Archandros from the south slope: Pan in his cave, three Nymphs, the giver before an altar; its cave frame became the rule soon after','https://theacropolismuseum.gr/en/node/22327'),
  'pan-goats':type('plausible','Pan plays to his goats','Slabs from caves of Pan in Attica, late fifth century and later'),
  'acheloos':type('plausible','A family before Acheloos, the river with a bull\'s body','Acheloos as a bull with a man\'s head on Attic slabs from about 410 on'),
  'river-son':type('attested','Xenokrateia gives her son to the river Kephisos','Relief from New Phaleron, about 410, Athens NM 2756, 1.05 m wide, thirteen figures','https://en.wikipedia.org/wiki/Xenokrateia_Relief'),
  'hero-chariot':type('attested','Echelos carries Basile off in his chariot, Hermes ahead','Two-sided relief from New Phaleron, about 410, Athens NM 1783'),
  'hero-feast':type('plausible','A hero at his feast','Banquet slabs from Athens and Piraeus; the first about 400'),
  'hero-horse':type('plausible','A hero with his horse, a family before him','Hero slabs of the late fifth century and after, such as that of Sosippos in the Louvre'),
  'hero-rider':type('plausible','A hero rides up to those who pray','Rider slabs from Attica, most of the fourth century'),
  'herakles-shrine':type('plausible','Herakles in his four-column shrine','Relief to Herakles Alexikakos, Boston 96.696, first half of the fourth century','https://collections.mfa.org/objects/151080/votive-relief-to-herakles-alexikakos'),
  'dionysos-actors':type('attested','Actors with their masks before Dionysos on his couch','Relief from Piraeus, about 400','https://www.livius.org/pictures/greece/piraeus/piraeus-votive-stela-of-a-reclining-dionysus/'),
  'mother-of-gods':type('plausible','The Mother of the Gods with lion and drum','Small shrines after her statue in the Metroon; most of the fourth century'),
  'zeus-kindly':type('plausible','A family before Zeus the Kindly','Slabs to Zeus Meilichios and Philios from Piraeus and Athens; most of the fourth century'),
  'snake-of-zeus':type('plausible','Zeus the Kindly as a great snake','Slabs to Zeus Meilichios from Piraeus, fourth century'),
  'rowers':type('attested','Oarsmen of the upper bench of a trireme','The Lenormant relief from the Acropolis, about 410-400, Acr. 1339'),
  'potter-athena':type('plausible','A potter, crowned by Athena','The potter\'s relief from the Acropolis, about 520-500, Acr. 1332, told again in the dress of 406'),
  // headings of public decrees
  'decree-samos':type('plausible','Athena clasps hands with Hera of Samos','Decree for the Samians, IG I3 127, of 405/4, on a stone of 403/2: a little too late for us, its type is not'),
  'decree-methone':type('attested','Athena and Artemis, for the people of Methone','Decrees for Methone, IG I3 61, EM 6596, 430/29-424/3: Athena seated on a rock reaches out to Artemis with her hound','https://theacropolismuseum.gr/en/stele-decrees-methone-pieria'),
  'decree-treasurers':type('attested','Athena and Erechtheus or the People beside the olive tree','Accounts of the treasurers of 410/9, IG I3 375, Louvre MA 831'),
  'decree-neapolis':type('attested','Athena greets the Maiden of Neapolis','Decrees for Neapolis in Thrace, IG I3 101, 410/9 and about 407'),
  'decree-rheitoi':type('attested','Demeter, Kore and Athena, for the bridge on the sacred way','Decree on the bridge over the Rheitoi, IG I3 79, 422/1'),
  'decree-crown':type('plausible','Athena crowns a benefactor','Decrees of honour; the crowning becomes usual in the fourth century'),
  // graves
  'grave-charge':type('attested','A warrior attacks','Stele of Lisas of Tegea, from the war at Dekeleia, after 413'),
  'grave-two-hoplites':type('plausible','Two hoplites side by side','Stele of Chairedemos and Lykeas from Salamis, Piraeus 385; its date is disputed'),
  'grave-horseman':type('plausible','A horseman rides down his enemy','The Albani relief and the stele of Dexileos (394/3)'),
  'grave-doves':type('plausible','A girl with two doves','A stele from Paros of about 450-440, New York 27.45'),
  'grave-children':type('attested','A girl holds a bird out to her small brother','Stele of Mnesagora and Nikochares, about 420-410, Athens NM 3845'),
  'grave-athlete':type('plausible','An athlete and the boy who carries his oil','Athlete stelai of the fifth century'),
  'grave-old-man':type('plausible','An old man leans on his stick, his dog looks up','An older type, about 500-450, that comes back in Attica'),
  'grave-shoemaker':type('attested','A shoemaker with a last, two little daughters','Stele of Xanthippos, about 430-420, British Museum'),
  'grave-toddler':type('plausible','A small child with cart and bird','Children on the little jugs of the Anthesteria and on small stelai'),
  'grave-sailor':type('plausible','A man lost at sea, on the bow of his ship','Stele of Demokleides, Athens NM 752, about 400 or a little later'),
  'grave-farewell':type('attested','A seated wife takes her husband\'s hand','The handshake on Attic graves from about 420 on, as Ktesilaos and Theano, Athens NM 3472'),
  'grave-father':type('plausible','A father takes leave of his son in arms','Farewells of two men, about 420-400'),
  'grave-grandmother':type('attested','A grandmother with her daughter\'s child','Stele of Ampharete, Kerameikos P 695, about 410-400'),
  'grave-newborn':type('plausible','A mother, and the nurse with her newborn','Stele of Phylonoe, Athens NM 3790, about 400-375'),
  'grave-priestess':type('plausible','A priestess with the key of her temple','Priestesses with keys on stelai of the late fifth and the fourth century'),
  'grave-cat':type('attested','A youth with a bird, his boy beside a cat','Stele from Aegina or Salamis, about 430-420, Athens NM 715'),
  'grave-mirror':type('plausible','A woman looks into her mirror','Stele of Pausimache, Athens NM 3964, about 390-380'),
  'grave-poet':type('plausible','A poet with the masks of his play','Relief at Lyme Park, early fourth century'),
  'grave-seated-bird':type('plausible','A seated woman with a bird, her maid before her','Women with bird and jewel box on Attic stelai from about 420 on'),
  'grave-loutrophoros':type('attested','The tall water jar of one who died unmarried','Loutrophoroi in relief on stelai, as that of Panaitios, Athens NM 884, about 400'),
  'grave-palmette':type('attested','A stele with a palmette and two rosettes','Name stelai crowned by a palmette, from about 430 on'),
  'grave-painted':type('plausible','A stele with paint alone','Painted stelai of the Kerameikos; the figures drawn as on the white oil jars for the dead'),
  // bases, altars, shrines
  'maenads':type('plausible','Three maenads in their dance','Dancers of about 410-400, known from later copies'),
  'basket-dancers':type('plausible','Girls dancing with basket crowns','Dancers of the late fifth century, known from later copies'),
  'nike-tripod':type('plausible','Victory and Dionysos beside a prize tripod','Bases of choral prizes; the best known is of the fourth century, Athens NM 1463'),
  'orpheus':type('plausible','Orpheus, Eurydike and Hermes','Relief of about 410 known from copies in Naples and elsewhere'),
  'nike-bull':type('attested','Two Victories bring a bull','The parapet of Athena Nike, about 415-410'),
  'nike-wreath':type('plausible','Victory flies down with a wreath','Victories of the late fifth century'),
  'armed-dancers':type('plausible','Boys in the armed dance','Base of Atarbos from the Acropolis, Acr. 1338, fourth century; the dance itself belongs to the Panathenaia of our time'),
  'horse-race':type('plausible','Boys racing on horseback','Prize jars of the Panathenaia, and bases of the fourth century'),
  // workshops
  'half-finished':type('plausible','A votive slab the carver has not finished','Unfinished marbles from Athenian workshops show the work of point, claw and flat chisel side by side'),
  'sign-shoes':type('ours','The board of a shoemaker','No shop sign of the time survives'),
  'sign-armourer':type('ours','The board of an armourer','No shop sign of the time survives'),
  'sign-wine':type('ours','The board of a wine-seller','No shop sign of the time survives; the cup, the jug and the vine follow vases of about 420'),
  'sign-smith':type('ours','The board of a smith','No shop sign of the time survives; anvil, hammer and tongs follow vases with workshops'),
  // daily life
  'well-dancers':type('plausible','Nymphs dance hand in hand round a well','Reliefs with dancing Nymphs of the late fifth century; carved marble well heads are known from the fourth century on'),
  'altar-oxen':type('plausible','Heads of oxen, hung with wool and laurel','Skulls and garlands hang in sanctuaries on Attic vases of the fifth century; carved round altars with them are later'),
  'owl-olive':type('plausible','The owl of Athena with an olive spray','The silver coins of Athens; small slabs with an owl were found on the Acropolis'),
  'horos-agora':type('attested','“I am the boundary of the Agora”','Boundary stones of about 500, found where they stood, Agora I 5510 and I 7039'),
  'door-herakles':type('ours','Herakles rests on his club','The resting Herakles of the late fifth century; a picture of him beside a house door is our idea'),
};
