import {buildGroundTile} from './ground-dressing-plan.js';

self.onmessage = ({data}) => {
  const tile = buildGroundTile(data);
  self.postMessage(tile, [tile.anchors.buffer, tile.points.buffer, tile.colours.buffer,tile.stubble.buffer,tile.spring.buffer]);
};
