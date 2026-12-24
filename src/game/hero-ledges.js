// What Lykos may climb, vault or stand on. The names are the tags of the
// collision world. Whatever belongs to a god, to the dead or to the water
// supply is never touched, however handy its height.
export const SACRED=/altar|grave|stele|tomb|mound|naiskos|funeral|statue|pedestal|colossus|podium|plinth|dais|temple|shrine|heroes|aiakeion|twelve-gods|polieus|promachos|athena_nike|pandroseion|cella|images|votive|offering|dedication|prize|trophy|monument:tripod$|stoa-tripod|\burn\b|horos|herm\b|herm-|hekate|agyieus|axones|laws|krater|asclepieion-(furniture|pitcher|court)|well\b|windlass|basin|fountain|spring|klepsydra|brazier|incense|watchfire|hearth|kiln|oven|olive\b/;
const LOW=/wall|parapet|terrace|kerb|bench|seat|exedra|fence|rail|retaining|step|stair|stone-?heap|stones|stonework|footings|drain|trough|house|porch|yard|outwork:garden|crag|cliff|plateau|roof|forecourt|platform|landing/;
export const sacred=c=>SACRED.test(c?.tag??'');
/** Low walls, benches and steps: what a man in a chiton gets over. */
export const climbable=c=>!sacred(c)&&LOW.test(c?.tag??'wall');
