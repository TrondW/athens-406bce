// The story brings back the full cast by default. Either layer can also
// be reviewed independently without touching the player's saved progress.
export function cityPopulation(params, defaultPeople = false) {
  const people = params.has('people') ? params.get('people') === '1' : defaultPeople;
  const animals = params.has('animals') ? params.get('animals') === '1' : people;
  return { people, animals };
}
