// Keep the Sacred Way between the south curtain and the Eridanos.
// Ficuciello 2008, pp. 129–132, fig. 25a–b. The repairs c. 420 and the
// date of the channel walls leave the precise 406 line uncertain.
// Positive u is along the circuit towards Dipylon, v leads into Athens.
export function sacredReach(point){
  return [
    ...[[17.95,76],[17.65,54],[17.35,39],[17.45,25],[17.7,17],
      [17.95,10],[17.75,0],[17.55,-10],[13,-19],[10,-32],[6,-52],
      [-3,-79],[-6,-91],[-2,-110],[-4,-138]].map(([u,v])=>point(u,v)),
    [-939,-875],[-1180,-968],
  ];
}
