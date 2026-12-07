// Senja Kickoff — shared constants for the dusk five-a-side match.
// One place holds every number the other modules agree on: the canvas,
// the pitch markings, the two invented clubs and the match rules.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch sits below the scoreboard strip and inside the crowd stands.
export const PITCH = {
  left: 70,
  top: 108,
  right: 1210,
  bottom: 648,
  goalDepth: 26,
  goalHalf: 52,
};

export const MATCH_SECONDS = 180; // a 3-minute match
export const WINNING_GOALS = 3; // first to 3 also ends the match

export const HOME = {
  name: 'SENJA FC',
  short: 'SEN',
  shirt: '#ff7a1a',
  shirtTrim: '#ffd23f',
  shorts: '#1d3557',
  socks: '#ff7a1a',
  attacksRight: true,
};

export const AWAY = {
  name: 'PURNAMA UTD',
  short: 'PUR',
  shirt: '#0fb5a6',
  shirtTrim: '#e8fff9',
  shorts: '#14213d',
  socks: '#0fb5a6',
  attacksRight: false,
};

// Formation spots, as fractions of the pitch, for the five players of a
// side: goalkeeper, two defenders, one midfielder, one striker. The
// striker of the home side starts at the centre spot for kick-off.
export const FORMATION = [
  { x: 0.06, y: 0.5, role: 'keeper' },
  { x: 0.28, y: 0.24, role: 'defender' },
  { x: 0.28, y: 0.76, role: 'defender' },
  { x: 0.48, y: 0.5, role: 'midfield' },
  { x: 0.66, y: 0.5, role: 'striker' },
];

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const SPEEDS = {
  walk: 175,
  sprint: 265,
  ai: 185,
  keeper: 205,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 34, // per second while sprinting
  restGain: 22, // per second while not sprinting
  tiredBelow: 18, // below this the player cannot sprint
};

export const BALL = {
  friction: 0.94, // velocity kept each physics tick at 60 Hz
  stopBelow: 6, // px/s under which the ball is treated as still
  passSpeed: 520,
  shotSpeed: 780,
  dribblePush: 30,
};
