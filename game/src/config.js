// Deep Drift — The Kestrel Survey: tuning and the seven sites of the Vesper Reach.
// Every name, place and discovery in this file is original to this game.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const HUD_HEIGHT = 56;

export const SHIP_START = { x: 120, y: 640 };
export const SHIP_RADIUS = 11;
export const THRUST_ACCEL = 150;      // px per second^2 while a thruster burns
export const DRAG_PER_SECOND = 0.10;  // gentle drag: drift is real, but not forever
export const MAX_SPEED = 240;

export const FUEL_START = 100;
export const FUEL_BURN_PER_SECOND = 5.5;
export const HULL_START = 100;
export const BELT_DAMAGE_PER_SECOND = 6;
export const MISSION_SECONDS = 300;

export const SCAN_SECONDS = 2.4;      // hold inside the orbit ring this long
export const ORBIT_RING_PAD = 30;     // orbit ring radius = planet radius + this

// The seven survey sites. `cache` sites hide a fuel cache the scan uncovers;
// `belt` sites are wrapped in an asteroid belt that chews the hull.
export const SITES = [
  {
    id: 'vesper', name: 'Vesper Prime', kind: 'amber giant',
    x: 205, y: 255, radius: 34, color: '#e8a33d', dark: '#9c6414',
    data: 60, cache: 0, belt: false,
    discovery: 'Vesper Prime: a lighthouse storm that has circled the equator for 300 years, blinking in prime numbers.',
  },
  {
    id: 'threnody', name: 'Threnody', kind: 'violet ice world',
    x: 492, y: 168, radius: 26, color: '#9a7bd8', dark: '#5a4396',
    data: 80, cache: 0, belt: false,
    discovery: 'Threnody: ice geysers on the dark side vent in slow chords. The meltwater sings before it freezes.',
  },
  {
    id: 'ostra', name: 'Ostra Vane', kind: 'teal ocean world',
    x: 772, y: 268, radius: 30, color: '#3fbfae', dark: '#1d6f64',
    data: 70, cache: 35, belt: false,
    discovery: 'Ostra Vane: a drowned supply cache from the first expedition, sealed in pearl-glass. Fuel cells still warm.',
  },
  {
    id: 'cinder', name: 'Cinder Hollow', kind: 'scarred rock',
    x: 1052, y: 178, radius: 24, color: '#d8553f', dark: '#7e2a1c',
    data: 110, cache: 0, belt: true,
    discovery: 'Cinder Hollow: the belt is not rock. It is a shattered ring-station, still warm, still filing its last report.',
  },
  {
    id: 'fen', name: 'The Glass Fen', kind: 'pale reed world',
    x: 388, y: 508, radius: 27, color: '#a8d89a', dark: '#56784c',
    data: 75, cache: 30, belt: false,
    discovery: 'The Glass Fen: reeds of living glass bow toward the Kestrel as she passes, tracking her heat like sunflowers.',
  },
  {
    id: 'morvain', name: 'Morvain Deep', kind: 'abyssal blue world',
    x: 706, y: 588, radius: 31, color: '#3f6fd8', dark: '#1f3f7e',
    data: 120, cache: 0, belt: true,
    discovery: 'Morvain Deep: something in the abyss answered the scan ping for ping, in our own transponder code.',
  },
  {
    id: 'aurora', name: 'Aurora Spindle', kind: 'ringed rose world',
    x: 1086, y: 502, radius: 28, color: '#e88bb0', dark: '#96486e',
    data: 95, cache: 0, belt: false,
    discovery: 'Aurora Spindle: the rings are braided wreckage and ice, woven — deliberately — into a warning knot.',
  },
];

export const INTRO_LOG_LINES = [
  'Kestrel away. Seven sites on the chart, one tank of fuel, no rescue coming.',
  'Burn smart: every thrust costs fuel. Drift is free.',
  'Asteroid belts chew hull. The richest sites hide inside them.',
];
