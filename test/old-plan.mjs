// Import this first to test records of the scattered layout that came before
// the city plan (decision D18). They describe hand-fitted plots, trails and
// journeys that the planned quarters replaced, and still hold for `?plan=old`.
process.env.ATHENS_PLAN='old';
// The wall, five gates and the Panathenaic Way moved on 22 December 2026 (D34).
// Some of these journeys now end at the new wall or a new road, so the checks
// that walk every one of them no longer apply. The lanes still used in the
// city are walked in test/kept-lanes.test.mjs.
export const wallMoved={skip:'archived journeys predate the moved wall and roads (D34)'};
