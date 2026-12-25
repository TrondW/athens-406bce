// What Lykos may climb, vault or stand on. The names are the tags of the
// collision world. Whatever belongs to a god, to the dead or to the water
// supply is never touched, however handy its height.
export const SACRED=/altar|grave|stele|tomb|mound|naiskos|funeral|statue|pedestal|colossus|podium|plinth|dais|temple|shrine|heroes|aiakeion|twelve-gods|polieus|promachos|athena_nike|pandroseion|cella|images|votive|offering|dedication|prize|trophy|monument:tripod$|stoa-tripod|\burn\b|horos|herm\b|herm-|hekate|agyieus|axones|laws|krater|asclepieion-(furniture|pitcher|court)|well\b|windlass|basin|fountain|spring|klepsydra|brazier|incense|watchfire|hearth|kiln|oven|olive\b/i;
const LOW=/wall|parapet|terrace|kerb|bench|seat|exedra|fence|rail|retaining|step|stair|stone-?heap|stones|stonework|footings|drain|trough|house|porch|yard|outwork:garden|crag|cliff|plateau|roof|forecourt|platform|landing/;
// The yards of the lost sanctuaries and offices, with their altars, hearths and
// notice boards, and the portico of the Herms, come tagged 'house': their own names tell.
const HOLY=/^(lost-|aiakeion|herm-)/;
export const sacred=c=>SACRED.test(c?.tag??'')||HOLY.test(c?.name??'');
// The small things of a court come as 'house' too, without a name: altar, well head, stove, couch.
// What is thin and long is a piece of wall.
// Nor does he walk over a baker's boards or an oil press (city/work-yards.js), the flower pots by a door, nor over the hives, the wood and the pots drying
// between the houses (city/open-ground.js), but over the hurdles and dry walls round a garden there.
const thing=c=>c?.tag==='house'&&/^open-ground/.test(c.name??'')&&Math.min(c.halfW??0,c.halfD??0)>.24||c?.tag==='house'&&/^(work-yard|door-pots)/.test(c.name??'')||c?.tag==='house'&&!/^(garden|yard-wall|hyp-|local-)/.test(c.name??'')&&Math.max(c.halfW??9,c.halfD??9)<Math.min(1.3,3.5*Math.min(c.halfW??9,c.halfD??9));
/** Low walls, benches and steps: what a man in a chiton gets over. */
export const climbable=c=>!sacred(c)&&!thing(c)&&LOW.test(c?.tag??'wall');
const DEAD=/grave|stele|tomb|mound|funeral|naiskos/i,USED=/well\b|windlass|basin|fountain|spring|klepsydra|brazier|watchfire|kiln|oven|axones|laws/i,OFFICE=/^lost-(prytaneion|boukoleion|thesmotheteion|lawcourt|gym)/;
/** Whose it is, where he takes his hand back: 'god', 'dead', or null. */
export const whose=c=>!sacred(c)?null:DEAD.test(c.tag??'')?'dead':USED.test(c.tag??'')||OFFICE.test(c.name??'')?null:'god';
const SAYS={god:'“Not that. That’s the god’s.”',dead:'“Not that. Somebody lies there.”'};
/** What he says as he takes his hand back, once in a lived day; flags are kept with the save. */
export function scruple(holy,day,flags){if(!SAYS[holy]||flags.scruple===day)return null;flags.scruple=day;return SAYS[holy]}
const BEHIND={deep:'It is a long way down on the other side.',trap:'There is no way out again on the other side.',full:'There is no room on the other side.'};
/** Why he leaves an ordinary wall alone, once for each reason. */
export function behind(why,flags){const k='behind:'+why;if(!BEHIND[why]||flags[k])return null;flags[k]=true;return BEHIND[why]}
/** Walls he pulls himself up on: of yards, terraces and quays, boats and carts. Benches, stalls and heaps he does not mean to stand on are not among them. */
const PULL=/^(house|wall|rock)$|^port:(yard|house|parapet|boat|quay)|peripatos:(retaining|stair-wall)|^terrace-wall|monument:(pnyx-wall|theatre-retaining|odeion-stair-wall|south_stoa_i-wall|tholos-yard)|prop:(potters-yard|cart)|kerameikos:yard|outwork:(yard|stones)|home:|crag|cliff|quay|fence|boat|yard-wall/;
// Stalls, benches and work of the street are not for standing on either.
const STREET=/^(local-|door-thing)/;
export const pulls=c=>!sacred(c)&&PULL.test(c?.tag??'wall')&&!STREET.test(c?.name??'')&&!thing(c);
/** The walls of the city with towers and gates, the Acropolis and every public building: he does not even try. */
const GUARD=/^(wall:|tower|gate|acropolis|enterable-wall|port:(circuit|landward|asty|middle))|^monument:/;
export const guarded=c=>/strategeion|poikile/.test(c?.name??'')||!PULL.test(c?.tag??'')&&GUARD.test(c?.tag??'');
/** Walls behind which somebody may live. */
export const private_=c=>/^house$|yard|court|garden|home:|^port:house/.test(c?.tag??'');
