// Evidence for the phase and identification of each monument. The map
// joins these separately to geographic controls and scene coordinates.
// All registry keys are bare IDs from src/data/monuments_406bce.js.
const acropolis=slug=>'https://parthenonalive.culture.gov.gr/exhibit/'+slug;
const ysma=slug=>'https://www.ysma.gr/en/monuments/'+slug+'/';
const museum=slug=>'https://www.theacropolismuseum.gr/en/'+slug;
const perseus=id=>'https://perseus-aa.github.io/items/aa_'+id+'.html';
const hesperia=(article,page)=>'https://www.ascsa.edu.gr/uploads/media/hesperia/'+article+'.pdf#page='+page;
const agora=(id,view='ktirio')=>'https://www.athens-agora.gr/project/index.php?lang_id=en&pid='+id+'&view='+view;
const guide=(volume,page)=>'https://'+(volume===12?'':'www.')+'agathe.gr/file?field=PDF&id=Agora%3APublication%3AAgora+Picture+Book+'+volume+
  '&path=%2FAgora%2FPDFs%2FPicture+Books%2FAgora+Picture+Book+'+volume+'.pdf#page='+page;
export const monumentReferences={
  parthenon:{
    urls:[ysma('parthenon'),perseus(62)],
    period:'447–438 BCE, pedimental sculpture completed by 432 BCE',
    evidence:'The Acropolis Restoration Service distinguishes the building campaign from the later completion of the pediments. Eight Doric columns stood across each end and seventeen along each flank.',
  },
  erechtheion:{
    urls:[ysma('erechtheion'),'https://www.atticinscriptions.com/inscription/Caskey/fr-2',perseus(44)],
    period:'421–406 BCE, exact completion within the year uncertain',
    evidence:'The building accounts of 409/8 BCE (IG I³ 474) distinguish completed work, unfinished carving and blocks awaiting placement. The restoration service dates the end of construction to 406. Showing the roof and porches substantially complete in summer is an interpretation.',
  },
  propylaea:{
    urls:[ysma('propylaia'),perseus(65)],
    period:'437–432 BCE, work interrupted',
    evidence:'The gateway was in use despite the curtailment of Mnesikles’ project. The north chamber and shorter opposite wing belong to an asymmetrical scheme. The building date marks the interruption of construction. A broad ramp led up to it. The marble stair seen today is Roman, and the surface of our ramp is conjectural.',
  },
  athena_nike:{
    urls:[ysma('temple-of-athena-nike'),museum('athena-nike-temple-parapet-south-west-corner-slab-athena-and-nike')],
    period:'Temple 427–424 BCE, relief parapet about 410 BCE',
    evidence:'The marble Ionic shrine occupied the southwest bastion. Four columns at each end framed the cella. The carved parapet is a separate phase. Its surviving corner slab anchors part of the sequence.',
  },
  athena_promachos:{
    urls:[acropolis('statue-athena-promachos'),'https://atticinscriptions.com/inscription/IGI3/505',hesperia(146884,1)],
    name:'Colossal bronze Athena, conventionally called Promachos',
    period:'Mid-fifth century BCE',
    evidence:'The bronze figure of armed Athena is attributed to Pheidias. The association of the surviving inscribed fragments with its base remains a proposal. Height, pose and exact bearing are reconstructed.',
  },
  brauroneion:{
    urls:[acropolis('brauroneion'),perseus(75)],
    period:'Archaic cult, main arrangement probably 440–430 BCE',
    evidence:'Artemis Brauronia had an enclosure east of the Propylaia. The south stoa and its wings are reconstructed within a trapezoidal precinct. The fourth-century statue by Praxiteles belongs to a later phase.',
  },
  brauroneion_east:{
    urls:['https://www.ascsa.edu.gr/uploads/media/hesperia/146607.pdf',acropolis('brauroneion')],
    period:'Proposed 440–430 BCE',
    evidence:'Rock cuttings east of the terrace of Artemis Brauronia carry a second stoa in Stevens’s plan (Hesperia 5, 1936, fig. 66). It faces west into the precinct.',
    limits:'Plan from the cuttings. The Doric elevation repeats that of the south stoa.',
  },
  court_gateway:{
    urls:['https://www.ascsa.edu.gr/uploads/media/hesperia/146607.pdf'],
    period:'Mid-fifth century BCE',
    evidence:'Cuttings eight metres wide show a gateway between the processional way and the court west of the Parthenon (Stevens, Hesperia 5, 1936, pp. 475–479). Stevens proposed a Doric porch with three openings.',
    limits:'The position and width are surveyed. The columns, entablature, doors, roof and flanking walls are reconstructed.',
  },
  chalkotheke:{
    urls:[hesperia(147731,1),perseus(38)],
    period:'Disputed early hall, fourth-century date proposed',
    evidence:'The earlier reconstruction is available as a comparison. La Follette’s reassessment places the roofed hall after 406 BCE. An inventory of offerings cannot date their storage building by itself.',
  },
  arrephorion:{
    urls:[acropolis('arrephorion')],
    period:'Late fifth century BCE, completion by 406 uncertain',
    evidence:'The square eastern building by the north wall formed one part of a larger precinct. An elongated open enclosure lay to its west. The nearby descent and position support the proposed identification. The model represents only part of the complex.',
  },
  zeus_polieus:{
    urls:[acropolis('sanctuary-zeus-polieus')],
    evidence:'The precinct lay on the high ground northeast of the Parthenon. The western enclosure probably predated the Periclean temple. The second enclosure and proposed ritual installations need separate phasing. The scene simplifies the irregular boundaries.',
  },
  great_altar_athena:{
    urls:[acropolis('altar-athena-0')],
    evidence:'Bedrock east of the Old Temple preserves faint traces within a cutting of about 15 × 8.5 m. A stepped platform is plausible. The visible altar dimensions, elevation and ornament are conjectural.',
  },
  theatre_dionysus:{
    urls:[museum('sanctuaries/sanctuary-and-theatre-dionysos'),'https://diazoma.gr/en/theaters/theatre-of-dionysos/',
      hesperia(147488,7),'https://www.logeion.upatras.gr/sites/logeion.upatras.gr/files/pdffiles/LOGEION_10_2020_02_Pohlmann.pdf#page=4'],
    name:'Theatre of Dionysus, fifth-century reconstruction',
    evidence:'The theatre occupied the slope above the sanctuary. The shape of the earlier audience banks, the extent of timber seating and the stage building remain debated. The later stone auditorium cannot supply an exact outline for 406 BCE.',
  },
  dionysus_sanctuary:{
    urls:[acropolis('sanctuary-dionysus-eleuthereus-archaic-temple'),acropolis('sanctuary-dionysus'),hesperia(147488,7)],
    name:'Sanctuary of Dionysus Eleuthereus and Archaic temple',
    period:'Late Archaic temple, built by 480 BCE',
    evidence:'The earlier shrine south of the theatre had an east-facing porch with two columns between the side walls, limestone below and poros above. The Ministry dates the larger temple farther south to the fourth century and its four-column porch to a subsequent phase.',
  },
  odeion_pericles:{
    urls:[acropolis('odeion-pericles-0'),'https://www.ysma.gr/wp-content/uploads/2018/07/EN_PERIPATOS-EKPAID.pdf#page=7'],
    period:'Fifth-century hall of Pericles',
    evidence:'The hall east of the theatre had many internal supports beneath a roof descending on four sides. Reconstruction of the first building depends in part on a successor erected after the destruction of 86 BCE. The timber frame and openings are inferred.',
  },
  asclepieion:{
    urls:[museum('founding-stele-sanctuary-asklepios-telemachos-relief'),'https://www.odap.gr/wp-content/uploads/demo_products/007___D_____heatro_Dionysou_W.pdf#page=2'],
    period:'Cult established in 420/419 BCE',
    evidence:'The dedication of Telemachos anchors the arrival of the cult. The establishment date leaves the exact arrangement of rooms, water supply and access on the western terrace in 406 uncertain. The map point represents the sanctuary as a whole.',
  },
  hephaisteion:{
    urls:['https://www.ascsa.edu.gr/publications/hesperia/article/93/2/191-250',hesperia(147354,6),perseus(82)],
    name:'Hephaisteion, temple of Hephaistos and Athena',
    period:'Fifth century BCE, cult images installed about 416/415 BCE',
    evidence:'The construction sequence is disputed. A 2024 reappraisal of the excavations proposes foundations around 480 and a superstructure by about 465–460 BCE. The later date of the joint bronze images cannot establish completion of the building. The marble flight on the east slope is Roman, so earth slopes to the square here. Its outline is conjectural.',
  },
  royal_stoa:{
    urls:[hesperia(147527,3),hesperia(147527,19),agora(1),perseus(74)],
    name:'Royal Stoa (Stoa Basileios)',
    period:'Late Archaic stoa with fifth-century alterations',
    evidence:'The king archon’s stoa stood at the northwestern approach. The oath stone lies in front. The date of the projecting wings is debated. Restoring the northern porch alone in 406 follows one reading of the evidence.',
  },
  stoa_zeus:{
    urls:[hesperia(146486,31),agora(11,'ekdpar'),perseus(77)],
    name:'Stoa of Zeus Eleutherios',
    period:'About 425–410 BCE',
    evidence:'The central section and two projecting wings faced the Agora. Ionic supports stood inside the Doric façade. The roof and the transition between the wings and centre depend on restoration of fragmentary architectural members.',
  },
  stoa_poikile:{
    urls:[hesperia(147938,18),hesperia(147938,49),perseus(78)],
    period:'About 470–460 BCE',
    evidence:'The western end and adjoining streets help place the building along the north of the Agora. The picture arrangements and total extent are interpretive. The philosophical school associated with the stoa came later.',
  },
  old_bouleuterion_metroon:{
    urls:[agora(7),perseus(59),hesperia(146486,128)],
    period:'About 500 BCE, change of use late in the fifth century',
    evidence:'The earlier council house stood east of its replacement. Public records and the cult of the Mother of the Gods are associated with its subsequent use. The larger Hellenistic Metroon belongs to a different building phase.',
  },
  new_bouleuterion:{
    urls:[agora(9),hesperia(146486,156)],
    period:'Late fifth century BCE, proposed range 415–406 BCE',
    evidence:'The newer council chamber occupied the slope west of the old one. Completion by the summer of 406 and the exact entrances are uncertain. The modeled centre has been shifted west to keep the two buildings distinct.',
  },
  tholos:{
    urls:[agora(14),perseus(85)],
    period:'About 470–460 BCE',
    evidence:'The circular hall served the councillors on duty as prytaneis. Its kitchen lay to the north. The shape of the service rooms and the entrance steps are restored. The Roman entrance porch belongs to a later phase.',
  },
  altar_twelve_gods:{
    urls:[hesperia(148235,6),hesperia(148235,15),perseus(35)],
    name:'Altar of the Twelve Gods',
    period:'Dedication probably 522/521 BCE, subsequent changes to the enclosure',
    evidence:'Gadbery separates the original foundation and lower sill from the later enclosure. The model adopts her proposed survival of much of the earlier arrangement into the late fifth century. The height and form of the central altar are inferred.',
  },
  aiakeion:{
    urls:[guide(16,22),hesperia(25067976,22)],
    name:'Rectangular enclosure, proposed Aiakeion',
    period:'Early fifth century BCE',
    evidence:'The enclosure stood open to the sky. Identification with the sanctuary of Aiakos is a scholarly proposal. Evidence for public grain storage by the early fourth century does not establish that use in 406.',
  },
  south_stoa_i:{
    urls:[hesperia(147537,11),hesperia(147537,14),guide(16,22),perseus(71)],
    name:'South Stoa I',
    period:'About 430–420 BCE',
    evidence:'A double colonnade fronted rooms with offset doors. The reconstruction follows Thompson’s fifteen-room plan. The ASCSA short guide gives sixteen. The internal stair passage is a late alteration. Its absence in 406 keeps the rear street separate from the square.',
  },
  se_fountain_house:{
    urls:[hesperia(147105,7),hesperia(2668480,3),guide(16,23)],
    name:'Southeast Fountain House',
    period:'About 530–520 BCE',
    evidence:'The fountain house lay immediately west of the later workshop site. Comparison with other early waterworks supports the late Archaic date. Identification with the famous Enneakrounos remains disputed.',
  },
  mint:{
    urls:[hesperia(2668480,5),hesperia(2668480,19),guide(16,24)],
    name:'Workshop site east of the fountain house, later Agora Mint',
    period:'Around 400 BCE, a start in the 410s is possible',
    evidence:'Camp and Kroll report foundations about 28.9 m east–west by 27.2 m north–south, with three rooms on the south. The model uses a reduced footprint. Completion, use and minting activity here in summer 406 are unconfirmed. The secure bronze-coin evidence is later.',
  },
  state_prison:{
    urls:[hesperia(146745,36),guide(16,20)],
    evidence:'The long Poros Building provides a control for the industrial district. Its identification as a prison remains tentative. Neither the building’s appearance nor its location identifies a particular prisoner.',
  },
  simon_shoemaker:{
    urls:[guide(12,16),agora(17,'ekdpar')],
    name:'House and workshop traditionally associated with Simon',
    evidence:'A cup fragment bearing the name Simon and finds consistent with shoemaking suggest a possible association with the shoemaker of literary tradition. They cannot identify the owner of the building or prove a visit by Socrates.',
  },
  pnyx_phase_1:{
    urls:[hesperia(146476,20),'https://ime.gr/projects/bouleuterion/en/katopsis/athens_pnyx.html'],
    name:'Pnyx, first assembly terrace',
    period:'Fifth century BCE, before the reversal around 400 BCE',
    evidence:'In the first arrangement the audience faced north, seated on the slope above the speaker’s terrace. The reversed orientation and its monumental retaining works belong to later phases. Exact transition dates vary by reconstruction.',
  },
  olympieion_unfinished:{
    urls:['https://www.visitgreece.gr/en/experiences/culture/archaeological-sites-monuments/the-olympieion-and-the-arch-of-hadrian',
      'https://penelope.uchicago.edu/encyclopaedia_romana/greece/olympieion/olympianzeus.html'],
    name:'Olympieion, unfinished Archaic project',
    period:'Sixth-century BCE project, unfinished in 406 BCE',
    evidence:'Work on the early Olympieion stopped long before the Hellenistic and Roman campaigns. The distribution of unfinished blocks in the model is conjectural. The standing Corinthian columns cannot supply the elevation of the earlier project.',
  },
  apollo_delphinios:{
    urls:['https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=399'],
    name:'Doric temple south of the Olympieion, proposed Delphinion',
    period:'Around 450 BCE',
    evidence:'The poros temple has been attributed to Apollo Delphinios. Binder questions the provenance of the inscribed sherds used for this identification and considers Kronos and Rhea instead. The dedication remains disputed.',
  },
  artemis_agrotera:{
    urls:[hesperia(147361,15),hesperia(147912,1),'https://app.arvip.gr/poi/temple-of-artemis-agrotera/'],
    period:'Fifth century BCE, exact date disputed',
    evidence:'Drawings by Stuart and Revett, foundations and frieze fragments inform the reconstruction of this lost Ionic temple. Comparisons with Athena Nike have produced competing dates. The association with Artemis Agrotera is traditional.',
  },
};
