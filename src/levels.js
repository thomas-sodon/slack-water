// ~ deep channel, 0 low sand, 1 sand, 2 high sand, 3 turf. n nest, c cockle, o rock, r raft.
// "par" is the fewest moves possible, filled in and checked by the solver (npm test).
export const CHAPTERS = [
  { name: 'Dawn', from: 0 }, { name: 'Noon', from: 8 }, { name: 'Dusk', from: 16 }, { name: 'Night', from: 24 },
];
// Shown playing itself on the title screen. Not one of the thirty, so it gives nothing away.
export const DEMO = { name: 'Title', par: 20, tide: [0, 1, 2, 3, 2, 1], map: ['2 2 2 3 3n', '2 2r 1 1 1', '1 1r 0c 0 0c', '0 0c 0 ~ ~'] };
export const LEVELS = [
  { name: 'First light', par: 7, tide: [0, 1], tip: 'The tide moves when you do. Fetch the cockle and bring it home to the nest. White dots show where you can step.', then: 'Striped ground goes under next turn. Waiting counts as a turn too, so use Wait to let the tide change.', map: ['2 2 2 2 2', '2n 1 1 0c 1', '1 1 0 0 0'] },
  { name: 'Stand and wait', par: 10, tide: [0, 0, 2, 2], tip: 'The chart shows how high the water will be on each turn. Each color on it is the same ground you see on the shore.', map: ['3 3 2 2 2', '3n 2 1 1c 2', '2 1 1 1 1'] },
  { name: 'The long way round', par: 11, tide: [0, 1], map: ['2 2 2 3 3', '2 2 2 3 3', '1 1 1 0 0c', '1 1 1 1n 0'] },
  { name: 'Two dry, two wet', par: 15, tide: [0, 0, 2, 2], map: ['2 1 1 2 2', '2n 1 1 1c 1', '1 1 1 1 1', '1 1 1 0 0'] },
  { name: 'Ebb', par: 12, tide: [2, 1, 0], map: ['2 2 1 2 2 2', '2 2 1c 1 1c 2n', '1 1 1 1 1 1', '0 0 1 1 1 1'] },
  { name: 'Chop', par: 13, tide: [0, 2, 1, 2], map: ['2n 2 2 2 2', '1c 1 2 2 2', '1 1c 2 2 2', '0 0 0 0 0'] },
  { name: 'Full basket', par: 21, tide: [0, 1], map: ['1 0 1 1 1', '1 0 1 1 1', '1n 0c 0 0 1', '0c 0 0 0 0c'] },
  { name: 'Spring tide', par: 20, tide: [0, 0, 1, 2, 2, 1], map: ['3 3 1 1 1', '3 3n 1 1 2', '1 1 1 1 2', '1 1c 1 1c 1', '1 1 1 1 1'] },

  { name: 'Stepping stone', par: 10, tide: [0, 1], tip: 'Push a rock off an edge and it fills the cell below by one step. Filled ground keeps its color around the stones.', then: 'Deep channels never dry out on their own.', map: ['3 3 ~ ~ 3 3', '2n 2o ~ 1 1 1c', '2 2 ~ ~ 1 1'] },
  { name: 'Off the shelf', par: 12, tide: [1, 2], map: ['3 3 2 2 2', '3 3 2o 2 2', '3 3 2 2n 1', '~ ~ 1 1 1c', '~ ~ 0 0 1'] },
  { name: 'Corner stone', par: 13, tide: [0, 1], map: ['0c 0 3 3 3', '0 0 0 3o 3', '0 1n 1 0 0', '0 0 0 0 0'] },
  { name: 'Two boulders', par: 12, tide: [0, 0, 2, 2], map: ['2 2 2o 3 3', '2 2 2o 2n 1', '1 1 2 2 1', '1 1 1 1 1c'] },
  { name: 'Rolled downhill', par: 14, tide: [0, 1, 2, 1], map: ['3 3 2 2 2', '2 2o 2 2 2', '2 2 2 1 1', '2 2 2 0 0', '2 2n 0 0c 0'] },
  { name: 'Breakwater', par: 18, tide: [1, 2], map: ['1 2 2 2 3', '1 1 1o 2o 3', '2 1c 1 2n 2', '2 1 1 2 2'] },
  { name: 'Jetty', par: 20, tide: [0, 1, 2, 1], map: ['3 0 1 2o 2', '3o 0 1 2 2', '0 0 1 2 2o', '0c 0 1 2c 2n'] },
  { name: 'Sea wall', par: 20, tide: [0, 0, 2, 2], map: ['3 3 2 2 2', '2 2 2 2o 2o', '0 2 2n 2 1', '0c 0 1o 1 1'] },

  { name: 'Cast off', par: 9, tide: [0, 1, 2, 1], tip: 'A raft afloat drifts up the map on a rising tide and back down on a falling one.', map: ['3 3 3c 3', '~ ~ ~ 2', '~ ~ ~ 1', '3n ~r ~ 3'] },
  { name: 'Ferry', par: 13, tide: [0, 1, 2, 1], map: ['1 3 3 3 3', '1 3 3 3r 3', '0 0r 0 3 3', '0c 0 0c 3n 3'] },
  { name: 'Driftwood', par: 13, tide: [1, 2, 3, 2], map: ['1 1 1 1 2r 2', '1 1 1 1 1r 1c', '1 1 1 1 1 1', '1 1 1 1 3 3n'] },
  { name: 'Pair of logs', par: 14, tide: [0, 0, 2, 2], map: ['2 2 1 1 3', '1 1 1 1 3n', '1 1r 1c 1 1c', '1 1r 1 1 1'] },
  { name: 'Moorings', par: 14, tide: [0, 1, 2, 3, 2, 1], map: ['1 3 3n 0r 0', '1 1 0 0 0', '1 1 1c 1 3', '1 1 1 1 3'] },
  { name: 'Harbor steps', par: 19, tide: [0, 1], map: ['1 1 1 1 1 1', '1 1 1 1 1 1', '0 0 0r 0 0 1n', '0 0 0r 0c 0c 1'] },
  { name: 'Three in the shallows', par: 20, tide: [0, 1, 2, 3, 2, 1], map: ['2 2r 1 3n 3', '1 1 1 2 2', '1 1 1 0c 0', '0c 0r 0c 0 0'] },
  { name: 'Last ferry', par: 20, tide: [0, 1, 2, 3, 2, 1], map: ['3n 3 0c 0 0', '1 3 1 0 0c', '1 1 1 1 1', '2 1 1 1 1', '2 1 1 1r 1'] },

  { name: 'Moonrise', par: 11, tide: [1, 2], tip: 'Rocks and rafts together. A rock in the way will hold a raft still.', map: ['3 3 1 1 1', '3 3n 1 1 1', '2 1 1o 1c 0', '2 1 1r 1 0'] },
  { name: 'Wreck Cove', par: 16, tide: [0, 1, 2, 3, 2, 1], map: ['0c 0 2o 0r 0', '0 2 2 ~ ~', '3n 3 2 2 2', '3 3 2 2 2'] },
  { name: 'Night passage', par: 18, tide: [1, 2, 3, 2], map: ['3 3 2 2 3', '~ ~r 2 2 3n', '~ ~ 2o 0 0', '~ ~ 2r 2 2c'] },
  { name: 'Low lantern', par: 19, tide: [0, 1, 2, 1], map: ['1 1 2n 2 2', '1 1 2 2 2', '0 0 0r 1o 1', '0 0c 0c 3 3'] },
  { name: 'Neap', par: 20, tide: [0, 1, 2, 3, 2, 1], map: ['2 2 2c 3 3n', '2o 2 2 3 1', '1r 1 1 1 1', '0 0c 1 1 1'] },
  { name: 'Slack water', par: 22, tide: [0, 1, 2, 3, 2, 1], map: ['~ 0 3n 2 2', '~ 0 1o 1o 1', '1 1 1 1 1', '1c 1 1 2 2', '1 1 1r 3 3'] },
];
