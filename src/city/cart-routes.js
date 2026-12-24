// Match worn tracks to the ox carts. Lane and axle offsets are in metres
// to the right of the road polyline in its authored direction.
export const HALF_TRACK=.88;
export const CART_ROUTES = [
  { roadId: 'panathenaic_way',          u0: 0.1761, dir:  1, speed: 1.55, lane:  2.2 },
  { roadId: 'sacred_way',               u0: 0.35, dir: -1, speed: 1.40, lane:  1.4 },
  // Preserve the starting stations at the Diomeian bend and theatre
  // after reconnecting both roads around the Odeion's south flight.
  { roadId: 'olympieion_road',          u0: .37, dir: 1, speed: 1.48, lane: 1.6 },
  { roadId: 'peripatos',                u0: .63844461, dir: 1, speed: 1.25, lane:  .8 },
  { roadId: 'street_of_marble_workers', u0: 0.22005, dir:  1, speed: 1.32, lane:  0.0 },
  { roadId: 'acharnian_road',           u0: 0.33965, dir: -1, speed: 1.50, lane:  1.5 },
];

// The road UV reserves six percent at either end for the buried skirts.
// Non-cart surfaces share the road materials but have no tyre marks.
export function cartOffset(road,u,width=road?.width){
  const route=road&&CART_ROUTES.find(r=>r.roadId===road.id);
  return route?(u-.5)*width/.88-route.lane:12;
}
