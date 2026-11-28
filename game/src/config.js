// Gobble Dash — tuning, palette and stage table. One file, one job: every
// number the game runs on lives here so the rest of the code reads like the
// design instead of a pile of literals.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 604;

export const PALETTE = {
  skyTop: '#ffd9a0',
  skyMid: '#ffb37a',
  skyLow: '#ff9d6b',
  sun: '#fff3c4',
  sunCore: '#ffe27a',
  hillFar: '#a8b878',
  hillNear: '#7d9b58',
  treeDark: '#4c6b34',
  treeMid: '#5d8140',
  trunk: '#6b4a2f',
  groundTop: '#c98f4e',
  groundMid: '#a06a35',
  groundLow: '#7c4f26',
  barnRed: '#b4482f',
  barnDark: '#8f3520',
  barnRoof: '#6e2a1c',
  hayGold: '#e8b64c',
  hayDark: '#c98f2e',
  cream: '#fff6e3',
  ink: '#3a2417',
  inkSoft: '#5c3a24',
  amber: '#f59e1b',
  amberDeep: '#d97e06',
  teal: '#2e8b8b',
  tealDeep: '#1f6b6b',
  red: '#d63c2a',
  plum: '#4a2c3d',
  featherBrown: '#8a5a33',
  featherGold: '#e8a83c',
  featherTeal: '#2e8b8b',
  wattle: '#e23b2e',
  beak: '#f59e1b',
  leafA: '#e07840',
  leafB: '#e8b64c',
  leafC: '#b4482f',
  corn: '#ffd23e',
  cornDark: '#e8a83c',
  knifeBlade: '#e8ecf2',
  knifeEdge: '#ffffff',
  knifeHandle: '#3a2417',
  flameA: '#ffcf3d',
  flameB: '#ff7a1a',
  flameC: '#e83a12',
  ovenIron: '#4a4a52',
  ovenDark: '#33333a',
};

// Escape distance in metres. The run crosses three stages on the way out.
export const ESCAPE_DISTANCE = 1000;

export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 300,
    skyTop: '#ffd9a0',
    skyMid: '#ffb37a',
    skyLow: '#ff9d6b',
    hillFar: '#a8b878',
    hillNear: '#7d9b58',
    speed: 340,
    spawnGap: [420, 640],
    hazards: ['fence', 'haybale', 'knife', 'puddle'],
  },
  {
    name: 'BARN LANE',
    from: 300,
    to: 650,
    skyTop: '#ffc98f',
    skyMid: '#ff9e66',
    skyLow: '#f2824f',
    hillFar: '#9aa864',
    hillNear: '#6f8a4a',
    speed: 430,
    spawnGap: [380, 560],
    hazards: ['fence', 'haybale', 'knife', 'branch', 'puddle'],
  },
  {
    name: 'KITCHEN DASH',
    from: 650,
    to: 1000,
    skyTop: '#e8a06b',
    skyMid: '#d97e4a',
    skyLow: '#b85c33',
    hillFar: '#8a7a52',
    hillNear: '#5f6b3e',
    speed: 520,
    spawnGap: [340, 500],
    hazards: ['fence', 'knife', 'oven', 'branch', 'haybale'],
  },
];

export const TURKEY = {
  x: 300,
  w: 78,
  h: 62,
  slideH: 30,
  jumpV: -1020,
  gravity: 2750,
  dashSpeed: 980,
  dashTime: 0.34,
  dashCooldown: 2.2,
};

export const FARMER = {
  startGap: 230,
  catchGap: 26,
  // How far the farmer gains on a stumble, and loses on corn / dash.
  stumbleGain: 150,
  cornLoss: 46,
  dashLoss: 110,
  featherLoss: 210,
};

export const SCORE = {
  corn: 10,
  feather: 50,
  metre: 1,
  stageBonus: 150,
};
