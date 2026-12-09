/**
 * The Cosmic Probe world: constants, the shape of the game state and the
 * function that builds a fresh mission. Units are "world units"; the camera
 * decides how many screen pixels one unit takes.
 */
import { projects } from '../data/projects';
import { FRAGMENTS_REQUIRED, bugNames, fragments } from '../data/mission';

export const WORLD = {
  sunR: 64,
  /** Fly this close to the Sun's centre to dock once the objectives are done. */
  dockR: 150,
  /** Soft edge of the playable system. */
  boundR: 1500,
  beltR: 965,
  beltW: 60,
  probeR: 11,
  /** Distance from a planet's surface where scanning works. */
  scanRange: 150,
  /** Seconds of scanning needed per planet. */
  scanTime: 1.5,
} as const;

export const PHYSICS = {
  accel: 980,
  dragThrust: 1.25,
  dragCoast: 1.9,
  maxSpeed: 560,
  /** Integrity lost per bug hit (4 hits → reboot). */
  bugDamage: 25,
} as const;

export type Phase = 'docked' | 'launching' | 'flying' | 'docking' | 'rebooting' | 'complete';
export type PlanetStyle = 'ring' | 'bands' | 'craters';

export interface PlanetDef {
  index: number;
  number: string;
  short: string;
  color: string;
  orbit: number;
  r: number;
  /** Radians per second. */
  speed: number;
  a0: number;
  style: PlanetStyle;
}

export const planetDefs: PlanetDef[] = projects.map((p, i) => ({
  index: i,
  number: p.id,
  short: p.short,
  color: p.color,
  orbit: [470, 760, 1190][i],
  r: [40, 48, 42][i],
  speed: [0.05, 0.034, 0.024][i],
  a0: [-2.3, 0.55, 2.45][i],
  style: (['ring', 'bands', 'craters'] as const)[i],
}));

export interface ProbeState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  integrity: number;
  /** Seconds of protection left after a hit. */
  invuln: number;
  /** Seconds of weakened controls left after a hit. */
  stun: number;
  /** 0–1, smoothed engine output (drives the flame). */
  thrust: number;
  /** Visual scale (shrinks while docking). */
  scale: number;
}

export interface PlanetState {
  a: number;
  scan: number;
  scanned: boolean;
}

export interface FragmentState {
  x: number;
  y: number;
  collected: boolean;
  /** Index into data/mission fragments. */
  data: number;
  seed: number;
}

export interface AsteroidState {
  name: string;
  r: number;
  /** Radius multiplier for each vertex of the rock outline. */
  verts: number[];
  rot: number;
  spin: number;
  mode: 'belt' | 'wander';
  orbit: number;
  a: number;
  w: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds until respawn after being hit; 0 while alive. */
  dead: number;
}

export interface MissionState {
  phase: Phase;
  phaseT: number;
  time: number;
  /** Seconds since the first launch (mission timer). */
  flightTime: number;
  probe: ProbeState;
  planets: PlanetState[];
  frags: FragmentState[];
  collected: number[];
  asteroids: AsteroidState[];
  bugsHit: number;
  reboots: number;
  /** All objectives met — head back to the Sun. */
  returning: boolean;
  dockFrom: { x: number; y: number };
}

/** Small deterministic random generator, so the layout is the same each visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Polar positions of the data fragments, spread across the system. */
const FRAGMENT_SPOTS: [number, number][] = [
  [250, -0.55],
  [305, 2.2],
  [350, 4.05],
  [600, -1.25],
  [610, 1.35],
  [640, 3.3],
  [575, 5.2],
  [905, 0.3],
  [985, 2.85],
  [880, 4.6],
  [1300, -0.95],
  [1320, 1.9],
  [1240, 3.75],
  [1345, 5.35],
];

/** Mixes the fragment kinds across the map instead of grouping them. */
const FRAGMENT_ORDER = [0, 4, 8, 11, 1, 5, 9, 12, 2, 6, 10, 13, 3, 7];

/** Fragments that fit on the map (up to 14), and how many the mission needs. */
export const fragmentCount = FRAGMENT_ORDER.filter((d) => d < fragments.length).length;
export const fragmentsRequired = Math.min(FRAGMENTS_REQUIRED, fragmentCount);

export function makeVerts(rand: () => number, n = 9) {
  return Array.from({ length: n }, () => 0.74 + rand() * 0.36);
}

export function createMission(): MissionState {
  const rand = rng(1101);
  const sunTop = -Math.PI / 2;

  const asteroids: AsteroidState[] = [];
  const beltCount = 11;
  for (let i = 0; i < beltCount; i++) {
    const a = (i / beltCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const orbit = WORLD.beltR + (rand() - 0.5) * WORLD.beltW * 2;
    asteroids.push({
      name: bugNames[i % bugNames.length],
      r: 15 + rand() * 11,
      verts: makeVerts(rand),
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 1.2,
      mode: 'belt',
      orbit,
      a,
      w: (0.03 + rand() * 0.035) * (i % 3 === 0 ? -1 : 1),
      x: Math.cos(a) * orbit,
      y: Math.sin(a) * orbit,
      vx: 0,
      vy: 0,
      dead: 0,
    });
  }
  for (let i = 0; i < 4; i++) {
    const a = rand() * Math.PI * 2;
    const d = 380 + rand() * 900;
    const va = rand() * Math.PI * 2;
    const sp = 38 + rand() * 34;
    asteroids.push({
      name: bugNames[(beltCount + i) % bugNames.length],
      r: 14 + rand() * 8,
      verts: makeVerts(rand),
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 1.6,
      mode: 'wander',
      orbit: 0,
      a: 0,
      w: 0,
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      vx: Math.cos(va) * sp,
      vy: Math.sin(va) * sp,
      dead: 0,
    });
  }

  return {
    phase: 'docked',
    phaseT: 0,
    time: 0,
    flightTime: 0,
    probe: {
      x: Math.cos(sunTop) * (WORLD.sunR + 20),
      y: Math.sin(sunTop) * (WORLD.sunR + 20),
      vx: 0,
      vy: 0,
      angle: sunTop,
      integrity: 100,
      invuln: 0,
      stun: 0,
      thrust: 0,
      scale: 1,
    },
    planets: planetDefs.map((p) => ({ a: p.a0, scan: 0, scanned: false })),
    // Up to 14 fragments have a spot on the map; extra entries are ignored.
    frags: FRAGMENT_ORDER.filter((d) => d < fragments.length).map((data, i) => {
      const [d, a] = FRAGMENT_SPOTS[i];
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, collected: false, data, seed: rand() * Math.PI * 2 };
    }),
    collected: [],
    asteroids,
    bugsHit: 0,
    reboots: 0,
    returning: false,
    dockFrom: { x: 0, y: 0 },
  };
}

export const planetPos = (def: PlanetDef, st: PlanetState) => ({
  x: Math.cos(st.a) * def.orbit,
  y: Math.sin(st.a) * def.orbit,
});
