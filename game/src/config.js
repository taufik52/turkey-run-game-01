// Giblet's Great Escape — tuning, stages and palette.
// One job: every number the game balances on lives here, so tuning
// never means hunting through the physics or the renderer.

export const VIEW = { width: 960, height: 540, groundY: 452 };

export const TURKEY = {
  x: 170,
  width: 54,
  height: 46,
  runSpeed: 265,
  boostSpeed: 350,
  jumpVelocity: -760,
  gravity: 1600,
  hideSeconds: 1.6,
  maxLives: 3,
};

export const FARMER = {
  width: 62,
  height: 96,
  // How far behind the turkey Bram starts, in pixels.
  startGap: 430,
  // Bram closes the gap when Giblet stumbles and falls behind when
  // Giblet runs clean. Caught when the gap reaches zero.
  catchGap: 26,
  baseSpeed: 238,
  searchSpeed: 150,
  sprintSpeed: 300,
};

// Distance in metres the turkey must cover to clear each stage.
export const STAGES = [
  {
    key: 'farmyard',
    name: 'The Farmyard',
    length: 420,
    theme: 'farmyard',
    speed: 1,
    hazardEvery: [340, 440],
    text: 'Dawn on the farm. Bram is already up — run, Giblet, run!',
  },
  {
    key: 'barn',
    name: 'The Barn',
    length: 520,
    theme: 'barn',
    speed: 1.04,
    hazardEvery: [320, 420],
    // Metres between thrown knives: a knife is only thrown when the
    // ground where it will stick is clear (see trySpawnKnife).
    knifeEvery: [100, 160],
    text: 'Through the barn! Watch the knives — and the hay is good cover.',
  },
  {
    key: 'kitchen',
    name: 'The Kitchen',
    length: 620,
    theme: 'kitchen',
    speed: 1.09,
    hazardEvery: [300, 400],
    knifeEvery: [80, 130],
    text: 'The kitchen! Dodge the oven and the carving knives — freedom is past the back door!',
  },
];

export const SCORE = {
  corn: 100,
  feather: 250,
  chilli: 50,
  metre: 2,
  stageClear: 500,
  stumble: -50,
};

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fcb56b',
  skyBottom: '#fde3a7',
  barnSkyTop: '#8a5a3b',
  barnSkyBottom: '#d9a05b',
  kitchenWall: '#e8c39a',
  kitchenFloor: '#b06f3f',
  ground: '#7a5230',
  grass: '#7fae4c',
  hay: '#e3b93c',
  turkeyBody: '#8a5a2b',
  turkeyHead: '#c98a4b',
  turkeyWattle: '#d23c2e',
  feather: '#6b4423',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#33507e',
  farmerSkin: '#e8b98a',
  farmerHat: '#c9a227',
  knife: '#dfe6ee',
  oven: '#3d3d3d',
  corn: '#ffd23e',
  uiPanel: 'rgba(46, 26, 12, 0.82)',
  uiCream: '#fff3d6',
  uiRed: '#d23c2e',
  uiGreen: '#5da244',
};
