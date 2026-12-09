/**
 * Cosmic Probe — the game engine.
 *
 * Plain TypeScript + the Canvas 2D API, no game framework:
 *  - a fixed-step simulation (120 updates per second, independent of the
 *    screen's refresh rate) moves the probe, planets, fragments and bugs;
 *  - a renderer draws the frame from the current state;
 *  - React only receives events (scan done, fragment collected, bug hit…),
 *    so the HUD re-renders a few times per mission, not 60 times a second.
 */
import { fragmentKinds, fragments } from '../data/mission';
import {
  PHYSICS,
  WORLD,
  createMission,
  fragmentsRequired,
  planetDefs,
  planetPos,
  rng,
  type AsteroidState,
  type MissionState,
  type Phase,
  type PlanetDef,
  type PlanetState,
} from './world';
import { glow, makeStarLayers, mix, rgba, type StarLayer } from './sprites';

const STEP = 1 / 120;
const TAU = Math.PI * 2;
/** The probe's muted violet accent. */
const VIOLET = '#9a8cff';
const BUG = '#e0707e';
const SUN = '#3a6dff';
const FONT = '"Inter Tight Variable", "Inter Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';

export interface MissionEvents {
  phase: (phase: Phase) => void;
  scan: (planet: number) => void;
  fragment: (fragment: number) => void;
  bug: (name: string, integrity: number) => void;
  reboot: () => void;
  /** All objectives met: return to the Sun. */
  ready: () => void;
  complete: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  drag: number;
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
}

const DIRS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

const NEBULAE = [
  { x: -900, y: -520, r: 1150, c: '#2c4fc0', a: 0.15 },
  { x: 1050, y: 650, r: 1250, c: '#5b40c4', a: 0.11 },
  { x: 250, y: -1150, r: 950, c: '#137d93', a: 0.11 },
  { x: -760, y: 920, r: 1000, c: '#1b3d99', a: 0.1 },
];

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export const isMoveKey = (code: string) => code in DIRS;

export class ProbeMission {
  readonly state: MissionState;
  readonly required: number;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly reduced: boolean;
  private radarCanvas: HTMLCanvasElement | null = null;
  private radarCtx: CanvasRenderingContext2D | null = null;
  private radarSize = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private paused = false;
  private active = true;
  private destroyed = false;
  private keys = new Set<string>();
  private drag: { id: number; ox: number; oy: number; x: number; y: number; t: number } | null = null;
  private cam = { x: 0, y: 0, zoom: 0.3 };
  private camReady = false;
  private shake = 0;
  private glitch = 0;
  private flash = 0;
  private emitAcc = 0;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private scanning: boolean[] = planetDefs.map(() => false);
  private stars: StarLayer[] = [];
  private starDpr = 0;
  private vignette: CanvasGradient | null = null;
  private ro: ResizeObserver | null = null;
  private frameNo = 0;
  private looks = planetDefs.map((d) => ({
    light: mix(d.color, '#ffffff', 0.55),
    mid: d.color,
    dark: mix(d.color, '#06070d', 0.8),
  }));
  /** Screen offset (px) of the Sun in the overview, to leave room for UI cards. */
  focus = { x: 0, y: 0 };
  hoverSun = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly events: MissionEvents,
    opts: { reducedMotion: boolean; state?: MissionState },
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.reduced = opts.reducedMotion;
    this.state = opts.state ?? createMission();
    this.required = fragmentsRequired;
    if ('ResizeObserver' in window) {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    }
    this.resize();
    this.kick();
  }

  /* ───────────── lifecycle ───────────── */

  setRadar(canvas: HTMLCanvasElement | null) {
    this.radarCanvas = canvas;
    this.radarCtx = canvas ? canvas.getContext('2d') : null;
    this.resize();
  }

  /** Pause/resume the loop when the game scrolls out of view. */
  setActive(active: boolean) {
    this.active = active;
    if (active) this.kick();
    else this.halt();
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    this.clearInput();
    if (paused) {
      this.halt();
      this.render();
    } else this.kick();
  }

  isPaused() {
    return this.paused;
  }

  destroy() {
    this.destroyed = true;
    this.halt();
    this.ro?.disconnect();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(r.width));
    this.h = Math.max(1, Math.round(r.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    if (this.starDpr !== this.dpr) {
      this.stars = makeStarLayers(this.dpr, rng(7));
      this.starDpr = this.dpr;
    }
    const { w, h } = this;
    this.vignette = this.ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.78);
    this.vignette.addColorStop(0, 'rgba(3,4,8,0)');
    this.vignette.addColorStop(1, 'rgba(3,4,8,0.62)');
    if (this.radarCanvas) {
      const s = Math.max(1, Math.round(this.radarCanvas.getBoundingClientRect().width));
      this.radarSize = s;
      this.radarCanvas.width = Math.round(s * this.dpr);
      this.radarCanvas.height = Math.round(s * this.dpr);
    }
    if (!this.raf) {
      this.updateCamera(1);
      this.render();
    }
  }

  private kick() {
    if (this.raf || this.destroyed || this.paused || !this.active) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private halt() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.destroyed || this.paused || !this.active) return;
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < 24) {
      this.update(STEP);
      this.acc -= STEP;
      steps++;
    }
    if (steps >= 24) this.acc = 0;
    this.updateCamera(dt);
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  /* ───────────── commands ───────────── */

  launch() {
    const s = this.state;
    if (s.phase !== 'docked') return;
    s.probe.vx = 0;
    s.probe.vy = -640;
    this.burst(s.probe.x, s.probe.y, 26, ['#ffffff', '#bcd2ff', VIOLET], 260);
    this.setPhase('launching');
  }

  reset() {
    Object.assign(this.state, createMission());
    this.particles = [];
    this.floaters = [];
    this.clearInput();
    this.events.phase('docked');
    this.kick();
  }

  key(code: string, down: boolean): boolean {
    if (!(code in DIRS)) return false;
    if (down) this.keys.add(code);
    else this.keys.delete(code);
    return true;
  }

  clearInput() {
    this.keys.clear();
    this.drag = null;
  }

  /** Returns 'sun' when the click launched the probe, 'steer' when a drag started. */
  pointerDown(cx: number, cy: number, id: number): 'sun' | 'steer' | null {
    const s = this.state;
    if (s.phase === 'docked') {
      if (this.overSun(cx, cy)) {
        this.launch();
        return 'sun';
      }
      return null;
    }
    if (s.phase === 'flying' || s.phase === 'launching') {
      const r = this.canvas.getBoundingClientRect();
      const x = cx - r.left;
      const y = cy - r.top;
      this.drag = { id, ox: x, oy: y, x, y, t: performance.now() };
      return 'steer';
    }
    return null;
  }

  pointerMove(cx: number, cy: number, id: number) {
    if (!this.drag || this.drag.id !== id) {
      this.hoverSun = this.state.phase === 'docked' && this.overSun(cx, cy);
      return;
    }
    const r = this.canvas.getBoundingClientRect();
    this.drag.x = cx - r.left;
    this.drag.y = cy - r.top;
  }

  pointerUp(id: number) {
    const d = this.drag;
    if (!d || d.id !== id) return;
    // A quick swipe gives the probe a small push in that direction.
    const dx = d.x - d.ox;
    const dy = d.y - d.oy;
    const len = Math.hypot(dx, dy);
    if (performance.now() - d.t < 260 && len > 34 && this.state.phase === 'flying') {
      const p = this.state.probe;
      p.vx += (dx / len) * 300;
      p.vy += (dy / len) * 300;
    }
    this.drag = null;
  }

  overSun(cx: number, cy: number) {
    const r = this.canvas.getBoundingClientRect();
    const wx = (cx - r.left - this.w / 2) / this.cam.zoom + this.cam.x;
    const wy = (cy - r.top - this.h / 2) / this.cam.zoom + this.cam.y;
    return Math.hypot(wx, wy) < WORLD.sunR * 1.6 + 14 / this.cam.zoom;
  }

  /* ───────────── simulation ───────────── */

  private setPhase(phase: Phase) {
    this.state.phase = phase;
    this.state.phaseT = 0;
    this.events.phase(phase);
  }

  private update(dt: number) {
    const s = this.state;
    const p = s.probe;
    s.time += dt;
    s.phaseT += dt;
    if (s.phase !== 'docked' && s.phase !== 'complete') s.flightTime += dt;

    planetDefs.forEach((d, i) => (s.planets[i].a += d.speed * dt));
    this.updateAsteroids(dt);
    for (const f of s.frags) if (!f.collected) f.seed += dt * 0.0001;

    switch (s.phase) {
      case 'docked': {
        const a = -Math.PI / 2;
        const r = WORLD.sunR + 20 + Math.sin(s.time * 2) * 3;
        p.x = Math.cos(a) * r;
        p.y = Math.sin(a) * r;
        p.angle = a;
        p.thrust = 0;
        p.scale = 1;
        break;
      }
      case 'launching':
        this.integrate(dt, 0.9);
        p.thrust = 1;
        this.engineParticles(dt, 1);
        if (s.phaseT > 0.75) this.setPhase('flying');
        break;
      case 'flying':
        this.fly(dt);
        break;
      case 'docking':
        this.dock();
        this.engineParticles(dt, 0.6);
        break;
      case 'rebooting':
        if (s.phaseT > 1.5) this.respawn();
        break;
      case 'complete':
        break;
    }

    for (const pt of this.particles) {
      pt.life -= dt;
      const f = Math.exp(-pt.drag * dt);
      pt.vx *= f;
      pt.vy *= f;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    if (this.frameNo % 30 === 0) this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const fl of this.floaters) fl.t += dt;
    if (this.floaters.length && this.floaters[0].t > 2.4) this.floaters.shift();

    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.glitch = Math.max(0, this.glitch - dt);
    this.flash = Math.max(0, this.flash - dt * 0.8);
  }

  private readInput(): [number, number] {
    let x = 0;
    let y = 0;
    for (const k of this.keys) {
      x += DIRS[k][0];
      y += DIRS[k][1];
    }
    const d = this.drag;
    if (d) {
      const dx = d.x - d.ox;
      const dy = d.y - d.oy;
      const len = Math.hypot(dx, dy);
      if (len > 8) {
        const m = Math.min(1, (len - 8) / 52);
        x += (dx / len) * m;
        y += (dy / len) * m;
      }
    }
    const l = Math.hypot(x, y);
    return l > 1 ? [x / l, y / l] : [x, y];
  }

  private integrate(dt: number, drag: number) {
    const p = this.state.probe;
    const f = Math.exp(-drag * dt);
    p.vx *= f;
    p.vy *= f;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > PHYSICS.maxSpeed && this.state.phase !== 'launching') {
      p.vx *= PHYSICS.maxSpeed / sp;
      p.vy *= PHYSICS.maxSpeed / sp;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  private fly(dt: number) {
    const s = this.state;
    const p = s.probe;
    const [ix, iy] = this.readInput();
    const power = p.stun > 0 ? 0.3 : 1;
    const thrusting = ix !== 0 || iy !== 0;
    p.vx += ix * PHYSICS.accel * power * dt;
    p.vy += iy * PHYSICS.accel * power * dt;
    this.integrate(dt, thrusting ? PHYSICS.dragThrust : PHYSICS.dragCoast);
    p.thrust += ((thrusting ? Math.hypot(ix, iy) : 0) - p.thrust) * (1 - Math.exp(-10 * dt));

    const sp = Math.hypot(p.vx, p.vy);
    let target = p.angle;
    if (thrusting) target = Math.atan2(iy, ix);
    else if (sp > 30) target = Math.atan2(p.vy, p.vx);
    p.angle += wrapAngle(target - p.angle) * (1 - Math.exp(-9 * dt));

    this.engineParticles(dt, p.thrust);
    p.invuln = Math.max(0, p.invuln - dt);
    p.stun = Math.max(0, p.stun - dt);

    this.collideWorld(dt);
    this.scanPlanets(dt);
    this.collectFragments(dt);
    this.hitBugs();

    if (s.returning && Math.hypot(p.x, p.y) < WORLD.dockR) {
      s.dockFrom = { x: p.x, y: p.y };
      this.clearInput();
      this.setPhase('docking');
    }
  }

  private collideWorld(dt: number) {
    const s = this.state;
    const p = s.probe;
    const d = Math.hypot(p.x, p.y) || 1;
    const nx = p.x / d;
    const ny = p.y / d;

    // Soft edge of the system: a gentle pull back inside.
    const edge = WORLD.boundR - 80;
    if (d > edge) {
      const over = d - edge;
      p.vx -= nx * over * 9 * dt;
      p.vy -= ny * over * 9 * dt;
      if (d > WORLD.boundR + 60) {
        p.x = nx * (WORLD.boundR + 60);
        p.y = ny * (WORLD.boundR + 60);
      }
    }

    // The Sun is home, not a hazard: the probe just bounces off its corona.
    const sunMin = WORLD.sunR + WORLD.probeR + 6;
    if (d < sunMin) {
      p.x = nx * sunMin;
      p.y = ny * sunMin;
      const vr = p.vx * nx + p.vy * ny;
      if (vr < 0) {
        p.vx -= 1.6 * vr * nx;
        p.vy -= 1.6 * vr * ny;
      }
    }

    planetDefs.forEach((def, i) => {
      const pp = planetPos(def, s.planets[i]);
      const dx = p.x - pp.x;
      const dy = p.y - pp.y;
      const dist = Math.hypot(dx, dy) || 1;
      const min = def.r + WORLD.probeR;
      if (dist < min) {
        const ux = dx / dist;
        const uy = dy / dist;
        p.x = pp.x + ux * min;
        p.y = pp.y + uy * min;
        const vr = p.vx * ux + p.vy * uy;
        if (vr < 0) {
          p.vx -= 1.5 * vr * ux;
          p.vy -= 1.5 * vr * uy;
        }
      }
    });
  }

  private scanPlanets(dt: number) {
    const s = this.state;
    const p = s.probe;
    planetDefs.forEach((def, i) => {
      const st = s.planets[i];
      this.scanning[i] = false;
      if (st.scanned) return;
      const pp = planetPos(def, st);
      const dist = Math.hypot(p.x - pp.x, p.y - pp.y);
      if (dist < def.r + WORLD.scanRange) {
        this.scanning[i] = true;
        st.scan = Math.min(1, st.scan + dt / WORLD.scanTime);
        if (st.scan >= 1) {
          st.scanned = true;
          this.ring(pp.x, pp.y, def.color, def.r);
          this.floaters.push({ x: pp.x, y: pp.y - def.r - 30, text: 'SCAN COMPLETE', color: def.color, t: 0 });
          this.events.scan(i);
          this.checkObjectives();
        }
      } else st.scan = Math.max(0, st.scan - dt * 0.3);
    });
  }

  private collectFragments(dt: number) {
    const s = this.state;
    const p = s.probe;
    for (const f of s.frags) {
      if (f.collected) continue;
      const dx = p.x - f.x;
      const dy = p.y - f.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 120) {
        // Fragments drift toward a nearby probe, so near misses still count.
        const pull = (1 - d / 120) * 230 * dt;
        f.x += (dx / d) * pull;
        f.y += (dy / d) * pull;
      }
      if (d < 30 + WORLD.probeR) {
        f.collected = true;
        s.collected.push(f.data);
        const kind = fragmentKinds[fragments[f.data].kind];
        this.burst(f.x, f.y, 18, [kind.color, '#ffffff'], 170);
        this.floaters.push({ x: f.x, y: f.y - 26, text: `+ ${kind.label.toUpperCase()}`, color: kind.color, t: 0 });
        this.events.fragment(f.data);
        this.checkObjectives();
      }
    }
  }

  private hitBugs() {
    const s = this.state;
    const p = s.probe;
    if (p.invuln > 0) return;
    for (const a of s.asteroids) {
      if (a.dead > 0) continue;
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < a.r * 0.85 + WORLD.probeR) {
        s.bugsHit++;
        p.integrity = Math.max(0, p.integrity - PHYSICS.bugDamage);
        p.vx = (dx / d) * 380 + a.vx * 0.4;
        p.vy = (dy / d) * 380 + a.vy * 0.4;
        p.invuln = 1.4;
        p.stun = 0.55;
        a.dead = 6.5;
        this.burst(a.x, a.y, this.reduced ? 8 : 18, [BUG, '#8a7f95', '#f3b0b8'], 220);
        this.floaters.push({ x: a.x, y: a.y - a.r - 18, text: `bug: ${a.name}`, color: BUG, t: 0 });
        this.shake = 1;
        this.glitch = 0.42;
        this.events.bug(a.name, p.integrity);
        if (p.integrity <= 0) {
          this.burst(p.x, p.y, 40, [VIOLET, '#ffffff', BUG], 300);
          s.reboots++;
          this.clearInput();
          this.setPhase('rebooting');
          this.events.reboot();
        }
        return;
      }
    }
  }

  private respawn() {
    const p = this.state.probe;
    const a = -Math.PI / 2;
    p.x = Math.cos(a) * (WORLD.sunR + 24);
    p.y = Math.sin(a) * (WORLD.sunR + 24);
    p.vx = 0;
    p.vy = -480;
    p.angle = a;
    p.integrity = 100;
    p.invuln = 2;
    p.stun = 0;
    this.burst(p.x, p.y, 20, ['#ffffff', VIOLET], 220);
    this.setPhase('launching');
  }

  private dock() {
    const s = this.state;
    const p = s.probe;
    const t = Math.min(1, s.phaseT / 1.7);
    const e = t * t * (3 - 2 * t);
    const a0 = Math.atan2(s.dockFrom.y, s.dockFrom.x);
    const r0 = Math.hypot(s.dockFrom.x, s.dockFrom.y);
    const ang = a0 + e * 2.2;
    const r = r0 * (1 - e);
    p.x = Math.cos(ang) * r;
    p.y = Math.sin(ang) * r;
    p.angle = ang + Math.PI * 0.72;
    p.scale = 1 - e * 0.85;
    p.thrust = 0.6;
    if (t >= 1) {
      p.scale = 0;
      this.flash = this.reduced ? 0.45 : 1;
      this.burst(0, 0, this.reduced ? 20 : 70, ['#ffffff', '#bcd2ff', VIOLET, '#3cc6ff'], 420);
      this.setPhase('complete');
      this.events.complete();
    }
  }

  private checkObjectives() {
    const s = this.state;
    if (s.returning) return;
    if (s.planets.every((p) => p.scanned) && s.collected.length >= this.required) {
      s.returning = true;
      this.floaters.push({ x: s.probe.x, y: s.probe.y - 40, text: 'RETURN TO THE SUN', color: '#bcd2ff', t: 0 });
      this.events.ready();
    }
  }

  private updateAsteroids(dt: number) {
    const s = this.state;
    for (const a of s.asteroids) {
      a.rot += a.spin * dt;
      if (a.dead > 0) {
        a.dead -= dt;
        if (a.dead <= 0) this.respawnAsteroid(a);
        continue;
      }
      if (a.mode === 'belt') {
        a.a += a.w * dt;
        a.x = Math.cos(a.a) * a.orbit;
        a.y = Math.sin(a.a) * a.orbit;
        a.vx = -Math.sin(a.a) * a.orbit * a.w;
        a.vy = Math.cos(a.a) * a.orbit * a.w;
      } else {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        const d = Math.hypot(a.x, a.y) || 1;
        const nx = a.x / d;
        const ny = a.y / d;
        const vr = a.vx * nx + a.vy * ny;
        // Wanderers stay inside the system and out of the Sun.
        if ((d > WORLD.boundR * 0.9 && vr > 0) || (d < 280 && vr < 0)) {
          a.vx -= 2 * vr * nx;
          a.vy -= 2 * vr * ny;
        }
      }
    }
  }

  private respawnAsteroid(a: AsteroidState) {
    const p = this.state.probe;
    a.dead = 0;
    for (let i = 0; i < 12; i++) {
      if (a.mode === 'belt') {
        a.a = Math.random() * TAU;
        a.x = Math.cos(a.a) * a.orbit;
        a.y = Math.sin(a.a) * a.orbit;
      } else {
        const ang = Math.random() * TAU;
        a.x = Math.cos(ang) * WORLD.boundR * 0.85;
        a.y = Math.sin(ang) * WORLD.boundR * 0.85;
        const to = Math.random() * TAU;
        const tx = Math.cos(to) * 500 - a.x;
        const ty = Math.sin(to) * 500 - a.y;
        const l = Math.hypot(tx, ty) || 1;
        const sp = 40 + Math.random() * 30;
        a.vx = (tx / l) * sp;
        a.vy = (ty / l) * sp;
      }
      if (Math.hypot(a.x - p.x, a.y - p.y) > 650) break;
    }
  }

  /* ───────────── particles ───────────── */

  private spawn(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, drag = 2.2) {
    const cap = this.reduced ? 160 : 460;
    if (this.particles.length >= cap) {
      const i = this.particles.findIndex((pt) => pt.life <= 0);
      if (i < 0) return;
      this.particles[i] = { x, y, vx, vy, life, max: life, size, color, drag };
      return;
    }
    this.particles.push({ x, y, vx, vy, life, max: life, size, color, drag });
  }

  private burst(x: number, y: number, n: number, colors: string[], speed: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const sp = speed * (0.3 + Math.random() * 0.7);
      this.spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.5 + Math.random() * 0.7, 4 + Math.random() * 6, colors[i % colors.length]);
    }
  }

  private ring(x: number, y: number, color: string, r: number) {
    const n = this.reduced ? 16 : 36;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      this.spawn(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a) * 160, Math.sin(a) * 160, 0.9, 6, color, 3);
    }
  }

  private engineParticles(dt: number, amount: number) {
    if (amount < 0.15) return;
    const p = this.state.probe;
    this.emitAcc += (this.reduced ? 22 : 70) * amount * dt;
    while (this.emitAcc >= 1) {
      this.emitAcc -= 1;
      const c = Math.cos(p.angle);
      const sn = Math.sin(p.angle);
      const back = 12 * p.scale;
      const sp = 120 + Math.random() * 90;
      const j = (Math.random() - 0.5) * 50;
      this.spawn(
        p.x - c * back,
        p.y - sn * back,
        p.vx * 0.3 - c * sp - sn * j,
        p.vy * 0.3 - sn * sp + c * j,
        0.4 + Math.random() * 0.3,
        (5 + Math.random() * 4) * Math.max(0.3, p.scale),
        Math.random() < 0.3 ? '#d9d3ff' : VIOLET,
        3,
      );
    }
  }

  /* ───────────── camera ───────────── */

  private overviewZoom() {
    const R = planetDefs[planetDefs.length - 1].orbit + 110;
    return Math.max(0.05, Math.min(this.w - Math.abs(this.focus.x) * 2, this.h - Math.abs(this.focus.y) * 2) / (2 * R));
  }

  private playZoom() {
    return Math.min(1.1, Math.max(0.6, Math.min(this.w, this.h) / 760));
  }

  private updateCamera(dt: number) {
    const s = this.state;
    const p = s.probe;
    const overview = s.phase === 'docked' || s.phase === 'complete';
    const z = overview ? this.overviewZoom() : this.playZoom();
    const tx = overview ? -this.focus.x / z : p.x + p.vx * 0.2;
    const ty = overview ? -this.focus.y / z : p.y + p.vy * 0.2;
    if (!this.camReady) {
      this.cam = { x: tx, y: ty, zoom: z };
      this.camReady = true;
      return;
    }
    const k = 1 - Math.exp(-(overview ? 2.4 : 4.2) * dt);
    const kz = 1 - Math.exp(-2.4 * dt);
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;
    this.cam.zoom = Math.exp(Math.log(this.cam.zoom) + (Math.log(z) - Math.log(this.cam.zoom)) * kz);
  }

  /* ───────────── rendering ───────────── */

  private glowAt(x: number, y: number, r: number, color: string, alpha: number) {
    if (alpha <= 0 || r <= 0) return;
    const c = this.ctx;
    c.globalAlpha = Math.min(1, alpha);
    c.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
  }

  private toScreen(x: number, y: number) {
    return { x: this.w / 2 + (x - this.cam.x) * this.cam.zoom, y: this.h / 2 + (y - this.cam.y) * this.cam.zoom };
  }

  private render() {
    this.frameNo++;
    const c = this.ctx;
    const { w, h, dpr, cam } = this;
    const s = this.state;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = '#05060c';
    c.fillRect(0, 0, w, h);

    this.drawBackdrop();

    let sx = 0;
    let sy = 0;
    if (this.shake > 0 && !this.reduced) {
      const m = this.shake * this.shake * 10;
      sx = (Math.random() - 0.5) * m;
      sy = (Math.random() - 0.5) * m;
    }
    c.save();
    c.translate(w / 2 + sx, h / 2 + sy);
    c.scale(cam.zoom, cam.zoom);
    c.translate(-cam.x, -cam.y);
    this.drawOrbits();
    this.drawSun();
    planetDefs.forEach((def, i) => this.drawPlanet(def, s.planets[i], i));
    this.drawFragments();
    this.drawAsteroids();
    this.drawParticles();
    this.drawProbe();
    c.restore();

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    this.drawLabels();
    this.drawIndicators();
    this.drawJoystick();
    c.globalAlpha = 1;
    if (this.vignette) {
      c.fillStyle = this.vignette;
      c.fillRect(0, 0, w, h);
    }
    this.drawEffects();
    if (this.radarCtx && (this.frameNo % 2 === 0 || !this.raf)) this.drawRadar();
  }

  private drawBackdrop() {
    const c = this.ctx;
    const { w, h, cam } = this;
    c.globalCompositeOperation = 'lighter';
    for (const n of NEBULAE) {
      const k = 0.45;
      const x = w / 2 + (n.x - cam.x) * cam.zoom * k;
      const y = h / 2 + (n.y - cam.y) * cam.zoom * k;
      const r = n.r * Math.max(0.42, cam.zoom) * 0.9;
      this.glowAt(x, y, r, n.c, n.a);
    }
    c.globalCompositeOperation = 'source-over';
    for (const layer of this.stars) {
      const S = layer.size;
      const ox = ((-(cam.x * cam.zoom * layer.parallax) % S) + S) % S;
      const oy = ((-(cam.y * cam.zoom * layer.parallax) % S) + S) % S;
      c.globalAlpha = 1;
      for (let x = ox - S; x < w; x += S) for (let y = oy - S; y < h; y += S) c.drawImage(layer.tile, x, y, S, S);
    }
  }

  private drawOrbits() {
    const c = this.ctx;
    const s = this.state;
    const z = this.cam.zoom;
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.lineWidth = 1 / z;
    planetDefs.forEach((d, i) => {
      c.strokeStyle = s.planets[i].scanned ? rgba(d.color, 0.22) : 'rgba(150,165,210,0.1)';
      c.beginPath();
      c.arc(0, 0, d.orbit, 0, TAU);
      c.stroke();
    });
    // the bug belt
    c.strokeStyle = 'rgba(224,112,126,0.04)';
    c.lineWidth = WORLD.beltW * 2.4;
    c.beginPath();
    c.arc(0, 0, WORLD.beltR, 0, TAU);
    c.stroke();
    c.lineWidth = 1 / z;
    c.setLineDash([3 / z, 9 / z]);
    c.strokeStyle = 'rgba(224,112,126,0.14)';
    for (const r of [WORLD.beltR - WORLD.beltW * 1.2, WORLD.beltR + WORLD.beltW * 1.2]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    }
    c.setLineDash([10 / z, 16 / z]);
    c.strokeStyle = 'rgba(150,165,210,0.13)';
    c.beginPath();
    c.arc(0, 0, WORLD.boundR, 0, TAU);
    c.stroke();
    c.setLineDash([]);
  }

  private drawSun() {
    const c = this.ctx;
    const s = this.state;
    const z = this.cam.zoom;
    const t = s.time;
    const R = WORLD.sunR;
    const motion = this.reduced ? 0 : 1;
    const pulse = 1 + Math.sin(t * 1.3) * 0.035 * motion;
    const call = s.returning && s.phase === 'flying' ? 0.5 + 0.5 * Math.sin(t * 3.2) : 0;

    c.globalCompositeOperation = 'lighter';
    this.glowAt(0, 0, R * 7.5 * pulse, SUN, 0.42 + call * 0.18);
    this.glowAt(0, 0, R * 3.2, '#7fb6ff', 0.5 + call * 0.15);

    c.save();
    c.rotate(t * 0.05 * motion);
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(170,205,255,0.13)';
    c.lineWidth = 1.3 / z;
    c.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      const len = R * (1.16 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.7 * motion + i * 2.3)));
      c.moveTo(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03);
      c.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    }
    c.stroke();
    c.restore();

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.38, '#e6efff');
    g.addColorStop(0.78, '#8fb4ff');
    g.addColorStop(1, '#4a7dff');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, R, 0, TAU);
    c.fill();
    c.globalCompositeOperation = 'lighter';
    this.glowAt(0, 0, R * 1.3, '#ffffff', 0.3);

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    if (s.phase === 'docked') {
      // "Launch here" ring, brighter when hovered
      c.strokeStyle = this.hoverSun ? 'rgba(188,210,255,0.85)' : 'rgba(188,210,255,0.35)';
      c.lineWidth = 1.5 / z;
      c.setLineDash([6 / z, 8 / z]);
      c.lineDashOffset = -t * 14 * motion;
      c.beginPath();
      c.arc(0, 0, R + 30, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    if (s.returning && (s.phase === 'flying' || s.phase === 'docking')) {
      c.strokeStyle = `rgba(120,200,255,${0.35 + call * 0.4})`;
      c.lineWidth = 2 / z;
      c.setLineDash([10 / z, 10 / z]);
      c.lineDashOffset = t * 30 * motion;
      c.beginPath();
      c.arc(0, 0, WORLD.dockR, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      if (motion) {
        const k = (t * 0.7) % 1;
        c.strokeStyle = `rgba(160,210,255,${0.5 * (1 - k)})`;
        c.lineWidth = 1.5 / z;
        c.beginPath();
        c.arc(0, 0, R + k * (WORLD.dockR * 2.2), 0, TAU);
        c.stroke();
      }
    }
  }

  private drawPlanet(def: PlanetDef, st: PlanetState, i: number) {
    const c = this.ctx;
    const s = this.state;
    const z = this.cam.zoom;
    const { x, y } = planetPos(def, st);
    const r = def.r;
    const look = this.looks[i];
    const len = Math.hypot(x, y) || 1;
    const lx = -x / len;
    const ly = -y / len;
    const t = s.time;

    // scan range, shown when the probe is near an unscanned planet
    if (!st.scanned && (s.phase === 'flying' || s.phase === 'launching')) {
      const d = Math.hypot(s.probe.x - x, s.probe.y - y) - r;
      const near = Math.max(0, Math.min(1, 1 - (d - WORLD.scanRange) / 420));
      if (near > 0) {
        c.globalAlpha = 1;
        c.strokeStyle = rgba(def.color, 0.08 + near * 0.28);
        c.lineWidth = 1.2 / z;
        c.setLineDash([4 / z, 7 / z]);
        c.lineDashOffset = this.reduced ? 0 : -t * 20;
        c.beginPath();
        c.arc(x, y, r + WORLD.scanRange, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      }
    }

    c.globalCompositeOperation = 'lighter';
    this.glowAt(x, y, r * 2.9, def.color, st.scanned ? 0.5 : 0.3);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;

    if (def.style === 'ring') this.drawRing(x, y, r, def.color, true);

    const g = c.createRadialGradient(x + lx * r * 0.42, y + ly * r * 0.42, r * 0.06, x, y, r * 1.02);
    g.addColorStop(0, look.light);
    g.addColorStop(0.5, look.mid);
    g.addColorStop(1, look.dark);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();

    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.clip();
    if (def.style === 'bands') {
      c.save();
      c.translate(x, y);
      c.rotate(-0.32);
      [-0.62, -0.28, 0.08, 0.42, 0.72].forEach((k, j) => {
        c.fillStyle = j % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(6,7,13,0.16)';
        c.fillRect(-r, k * r, r * 2, r * (0.1 + (j % 3) * 0.05));
      });
      c.restore();
    } else if (def.style === 'craters') {
      for (const [cx, cy, cr] of [
        [-0.34, -0.22, 0.22],
        [0.3, 0.26, 0.16],
        [0.06, -0.52, 0.12],
        [-0.12, 0.48, 0.1],
        [0.5, -0.15, 0.08],
      ]) {
        c.fillStyle = 'rgba(6,7,13,0.24)';
        c.beginPath();
        c.arc(x + cx * r, y + cy * r, cr * r, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.08)';
        c.lineWidth = 1 / z;
        c.stroke();
      }
    } else {
      c.fillStyle = 'rgba(255,255,255,0.06)';
      c.fillRect(x - r, y - r * 0.12, r * 2, r * 0.1);
    }
    // night side, facing away from the Sun
    const night = c.createLinearGradient(x + lx * r, y + ly * r, x - lx * r, y - ly * r);
    night.addColorStop(0, 'rgba(4,5,10,0)');
    night.addColorStop(0.52, 'rgba(4,5,10,0.08)');
    night.addColorStop(1, 'rgba(4,5,10,0.84)');
    c.fillStyle = night;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();

    // rim light on the sunny side
    const la = Math.atan2(ly, lx);
    c.strokeStyle = rgba(look.light, 0.55);
    c.lineWidth = 1.4 / z;
    c.beginPath();
    c.arc(x, y, r - 0.6 / z, la - 1.15, la + 1.15);
    c.stroke();

    if (def.style === 'ring') this.drawRing(x, y, r, def.color, false);

    if (st.scanned) {
      c.strokeStyle = rgba(def.color, 0.55);
      c.lineWidth = 1.3 / z;
      c.beginPath();
      c.arc(x, y, r + 12, 0, TAU);
      c.stroke();
    } else if (st.scan > 0) {
      c.strokeStyle = 'rgba(255,255,255,0.1)';
      c.lineWidth = 3 / z;
      c.beginPath();
      c.arc(x, y, r + 14, 0, TAU);
      c.stroke();
      c.strokeStyle = def.color;
      c.beginPath();
      c.arc(x, y, r + 14, -Math.PI / 2, -Math.PI / 2 + st.scan * TAU);
      c.stroke();
    }

    if (this.scanning[i]) {
      // scan beam from the probe
      const p = s.probe;
      const dx = x - p.x;
      const dy = y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const ex = x - (dx / d) * r;
      const ey = y - (dy / d) * r;
      const beam = c.createLinearGradient(p.x, p.y, ex, ey);
      beam.addColorStop(0, rgba(def.color, 0.05));
      beam.addColorStop(1, rgba(def.color, 0.75));
      c.strokeStyle = beam;
      c.lineWidth = 2 / z;
      c.setLineDash([5 / z, 5 / z]);
      c.lineDashOffset = this.reduced ? 0 : -t * 60;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(ex, ey);
      c.stroke();
      c.setLineDash([]);
    }
  }

  private drawRing(x: number, y: number, r: number, color: string, back: boolean) {
    const c = this.ctx;
    const z = this.cam.zoom;
    const tilt = -0.38;
    const [a0, a1] = back ? [Math.PI, TAU] : [0, Math.PI];
    c.strokeStyle = rgba(color, 0.55);
    c.lineWidth = r * 0.13;
    c.beginPath();
    c.ellipse(x, y, r * 1.85, r * 0.5, tilt, a0, a1);
    c.stroke();
    c.strokeStyle = rgba(color, 0.3);
    c.lineWidth = 1.2 / z;
    c.beginPath();
    c.ellipse(x, y, r * 2.15, r * 0.6, tilt, a0, a1);
    c.stroke();
  }

  private drawFragments() {
    const c = this.ctx;
    const s = this.state;
    const z = this.cam.zoom;
    const t = s.time;
    const motion = this.reduced ? 0.3 : 1;
    for (const f of s.frags) {
      if (f.collected) continue;
      const color = fragmentKinds[fragments[f.data].kind].color;
      const bob = Math.sin(t * 2 + f.seed) * 5 * motion;
      const size = Math.max(7, 4.5 / z);
      c.globalCompositeOperation = 'lighter';
      this.glowAt(f.x, f.y + bob, size * 4.4, color, 0.5 + 0.2 * Math.sin(t * 3 + f.seed));
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.save();
      c.translate(f.x, f.y + bob);
      c.rotate(t * 0.9 * motion + f.seed);
      c.beginPath();
      c.moveTo(0, -size);
      c.lineTo(size * 0.68, 0);
      c.lineTo(0, size);
      c.lineTo(-size * 0.68, 0);
      c.closePath();
      c.fillStyle = rgba(color, 0.9);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.75)';
      c.lineWidth = 1 / z;
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(0, 0, size * 0.18, 0, TAU);
      c.fill();
      c.restore();
    }
  }

  private drawAsteroids() {
    const c = this.ctx;
    const s = this.state;
    const z = this.cam.zoom;
    for (const a of s.asteroids) {
      if (a.dead > 0) continue;
      const r = a.r;
      c.globalCompositeOperation = 'lighter';
      this.glowAt(a.x, a.y, r * 2.5, BUG, 0.17);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.save();
      c.translate(a.x, a.y);
      c.rotate(a.rot);
      // six little legs make it a bug
      c.strokeStyle = 'rgba(224,112,126,0.6)';
      c.lineWidth = 1.5 / z;
      c.lineCap = 'round';
      c.beginPath();
      for (const i of [-1, 0, 1]) {
        for (const side of [-1, 1]) {
          const bx = i * r * 0.42;
          const by = side * r * 0.74;
          c.moveTo(bx, by);
          c.lineTo(bx + r * 0.12, by + side * r * 0.36);
          c.lineTo(bx + r * 0.34, by + side * r * 0.44);
        }
      }
      c.moveTo(r * 0.8, -r * 0.18);
      c.lineTo(r * 1.25, -r * 0.5);
      c.moveTo(r * 0.8, r * 0.18);
      c.lineTo(r * 1.25, r * 0.5);
      c.stroke();
      // rocky body
      c.beginPath();
      a.verts.forEach((m, j) => {
        const ang = (j / a.verts.length) * TAU;
        const px = Math.cos(ang) * r * m;
        const py = Math.sin(ang) * r * m;
        if (j === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      });
      c.closePath();
      const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#2e2836');
      g.addColorStop(1, '#131118');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(224,112,126,0.62)';
      c.lineWidth = 1.2 / z;
      c.stroke();
      c.fillStyle = 'rgba(240,150,160,0.95)';
      for (const ey of [-0.2, 0.2]) {
        c.beginPath();
        c.arc(r * 0.55, ey * r, Math.max(1.2 / z, r * 0.07), 0, TAU);
        c.fill();
      }
      c.restore();
    }
  }

  private drawParticles() {
    const c = this.ctx;
    c.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      const k = p.life / p.max;
      this.glowAt(p.x, p.y, p.size * (0.6 + k), p.color, k * 0.9);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  private drawProbe() {
    const s = this.state;
    if (s.phase === 'rebooting' || s.phase === 'complete') return;
    const c = this.ctx;
    const p = s.probe;
    const z = this.cam.zoom;
    if (p.scale <= 0.01) return;
    let alpha = 1;
    if (p.invuln > 0 && s.phase === 'flying') alpha = this.reduced ? 0.6 : Math.sin(s.time * 34) > 0 ? 1 : 0.35;
    // Never let the probe get smaller than ~13px on screen.
    const scale = p.scale * Math.max(1, 13 / (24 * z));

    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.angle);
    c.scale(scale, scale);
    if (p.thrust > 0.05) {
      c.globalCompositeOperation = 'lighter';
      const fl = p.thrust * (0.85 + Math.random() * 0.15 * (this.reduced ? 0 : 1));
      this.glowAt(-14 - 6 * fl, 0, 16 * fl, VIOLET, 0.75 * alpha);
      this.glowAt(-12, 0, 6, '#ffffff', 0.6 * fl * alpha);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = alpha;
    c.lineJoin = 'round';
    // solar panels
    for (const side of [-1, 1]) {
      c.fillStyle = '#161b2b';
      c.strokeStyle = rgba(VIOLET, 0.8);
      c.lineWidth = 1;
      c.beginPath();
      c.rect(-6, side > 0 ? 5.5 : -13.5, 9, 8);
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(154,140,255,0.35)';
      c.beginPath();
      c.moveTo(-1.5, side > 0 ? 5.5 : -13.5);
      c.lineTo(-1.5, side > 0 ? 13.5 : -5.5);
      c.stroke();
    }
    // body
    const g = c.createLinearGradient(0, -5, 0, 5);
    g.addColorStop(0, '#f2f4fa');
    g.addColorStop(1, '#9aa1b6');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(12, 0);
    c.lineTo(5, -5);
    c.lineTo(-8, -5);
    c.lineTo(-10.5, -2.5);
    c.lineTo(-10.5, 2.5);
    c.lineTo(-8, 5);
    c.lineTo(5, 5);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(6,7,13,0.5)';
    c.lineWidth = 0.8;
    c.stroke();
    // violet accent stripe + sensor
    c.strokeStyle = VIOLET;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-7, 0);
    c.lineTo(3.5, 0);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(7.4, 0, 1.5, 0, TAU);
    c.fill();
    c.globalCompositeOperation = 'lighter';
    this.glowAt(7.4, 0, 7, VIOLET, 0.7 * alpha);
    c.restore();
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  private drawLabels() {
    const c = this.ctx;
    const s = this.state;
    const z = this.cam.zoom;
    c.textAlign = 'center';
    c.textBaseline = 'top';
    planetDefs.forEach((def, i) => {
      const st = s.planets[i];
      const pos = planetPos(def, st);
      const sp = this.toScreen(pos.x, pos.y);
      const top = sp.y + (def.r + (def.style === 'ring' ? 18 : 10)) * z + 10;
      if (sp.x < -200 || sp.x > this.w + 200 || sp.y < -200 || sp.y > this.h + 200) return;
      c.globalAlpha = 1;
      if (z < 0.2) {
        c.font = `600 11px ${MONO}`;
        c.fillStyle = st.scanned ? def.color : 'rgba(200,206,224,0.8)';
        c.fillText(def.number, sp.x, top + 2);
        return;
      }
      c.font = `600 13px ${FONT}`;
      c.fillStyle = 'rgba(233,235,243,0.92)';
      c.fillText(`${def.number} · ${def.short}`, sp.x, top);
      c.font = `500 10px ${MONO}`;
      const status = st.scanned ? 'SCANNED ✓' : this.scanning[i] ? `SCANNING ${Math.round(st.scan * 100)}%` : 'UNSCANNED SIGNAL';
      c.fillStyle = st.scanned || this.scanning[i] ? def.color : 'rgba(165,171,190,0.75)';
      c.fillText(status, sp.x, top + 18);
    });

    // bug labels near the probe
    if (s.phase === 'flying') {
      c.font = `500 10px ${MONO}`;
      for (const a of s.asteroids) {
        if (a.dead > 0) continue;
        const d = Math.hypot(a.x - s.probe.x, a.y - s.probe.y);
        if (d > 460) continue;
        const sp = this.toScreen(a.x, a.y);
        c.globalAlpha = Math.min(1, (460 - d) / 160) * 0.85;
        c.fillStyle = BUG;
        c.fillText(a.name, sp.x, sp.y + (a.r + 14) * z);
      }
    }

    // floating text
    c.font = `600 11px ${MONO}`;
    for (const f of this.floaters) {
      const sp = this.toScreen(f.x, f.y);
      c.globalAlpha = Math.max(0, 1 - f.t / 2.4);
      c.fillStyle = f.color;
      c.fillText(f.text, sp.x, sp.y - f.t * (this.reduced ? 0 : 26));
    }

    // edge of the system
    const p = s.probe;
    if (s.phase === 'flying' && Math.hypot(p.x, p.y) > WORLD.boundR - 80) {
      c.globalAlpha = 0.85;
      c.font = `600 11px ${MONO}`;
      c.fillStyle = '#bcd2ff';
      c.fillText('EDGE OF THE SYSTEM · TURN BACK', this.w / 2, 18);
    }
    c.globalAlpha = 1;
  }

  /** Arrows at the screen edge pointing to off-screen targets. */
  private drawIndicators() {
    const s = this.state;
    if (s.phase !== 'flying' && s.phase !== 'launching') return;
    const targets: { x: number; y: number; r: number; color: string; label: string }[] = [];
    if (s.returning) targets.push({ x: 0, y: 0, r: WORLD.sunR, color: '#bcd2ff', label: 'SUN' });
    else
      planetDefs.forEach((def, i) => {
        if (s.planets[i].scanned) return;
        const pp = planetPos(def, s.planets[i]);
        targets.push({ x: pp.x, y: pp.y, r: def.r, color: def.color, label: def.number });
      });
    const c = this.ctx;
    const { w, h } = this;
    const m = 30;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 10px ${MONO}`;
    for (const t of targets) {
      const sp = this.toScreen(t.x, t.y);
      // Only for targets that are fully off-screen.
      const rr = t.r * this.cam.zoom;
      if (sp.x > -rr && sp.x < w + rr && sp.y > -rr && sp.y < h + rr) continue;
      const dx = sp.x - w / 2;
      const dy = sp.y - h / 2;
      const k = Math.min((w / 2 - m) / Math.abs(dx || 1e-6), (h / 2 - m) / Math.abs(dy || 1e-6));
      const x = w / 2 + dx * k;
      const y = h / 2 + dy * k;
      const ang = Math.atan2(dy, dx);
      c.save();
      c.translate(x, y);
      c.globalAlpha = 0.95;
      c.fillStyle = 'rgba(9,11,20,0.72)';
      c.strokeStyle = rgba(t.color, 0.7);
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, 14, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = t.color;
      c.fillText(t.label, 0, 0.5);
      c.rotate(ang);
      c.beginPath();
      c.moveTo(22, 0);
      c.lineTo(16, -4.5);
      c.lineTo(16, 4.5);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;
  }

  private drawJoystick() {
    const d = this.drag;
    if (!d) return;
    const c = this.ctx;
    const dx = d.x - d.ox;
    const dy = d.y - d.oy;
    const len = Math.hypot(dx, dy);
    const k = len > 60 ? 60 / len : 1;
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(233,235,243,0.2)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(d.ox, d.oy, 60, 0, TAU);
    c.stroke();
    c.fillStyle = 'rgba(154,140,255,0.35)';
    c.strokeStyle = 'rgba(200,192,255,0.7)';
    c.beginPath();
    c.arc(d.ox + dx * k, d.oy + dy * k, 20, 0, TAU);
    c.fill();
    c.stroke();
  }

  private drawEffects() {
    const c = this.ctx;
    const { w, h, dpr } = this;
    if (this.glitch > 0) {
      const k = this.glitch / 0.42;
      if (!this.reduced) {
        // Bug glitch: shift a few horizontal slices of the frame sideways.
        const W = this.canvas.width;
        const H = this.canvas.height;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        for (let i = 0; i < 6; i++) {
          const y = Math.floor(Math.random() * H);
          const hh = Math.floor((4 + Math.random() * 26) * dpr);
          const dx = Math.round((Math.random() - 0.5) * 34 * dpr * k);
          c.drawImage(this.canvas, 0, y, W, hh, dx, y, W, hh);
        }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      c.globalAlpha = 0.14 * k;
      c.fillStyle = BUG;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.7 * k;
      c.strokeStyle = BUG;
      c.lineWidth = 3;
      c.strokeRect(1.5, 1.5, w - 3, h - 3);
    }
    if (this.flash > 0) {
      c.globalAlpha = Math.min(1, this.flash);
      c.fillStyle = '#dfe9ff';
      c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = 1;
  }

  private drawRadar() {
    const g = this.radarCtx!;
    const S = this.radarSize;
    // The radar can be hidden for a moment (page transition, small screens): nothing to draw
    if (S < 12) return;
    const s = this.state;
    const R = S / 2 - 3;
    const k = R / (WORLD.boundR + 40);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    g.save();
    g.translate(S / 2, S / 2);
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.clip();

    if (!this.reduced && 'createConicGradient' in g) {
      const a = (s.time * 1.2) % TAU;
      const cg = g.createConicGradient(a, 0, 0);
      cg.addColorStop(0, 'rgba(120,170,255,0.22)');
      cg.addColorStop(0.12, 'rgba(120,170,255,0)');
      cg.addColorStop(1, 'rgba(120,170,255,0)');
      g.fillStyle = cg;
      g.fillRect(-R, -R, R * 2, R * 2);
    }

    g.lineWidth = 1;
    for (const d of planetDefs) {
      g.strokeStyle = 'rgba(150,165,210,0.16)';
      g.beginPath();
      g.arc(0, 0, d.orbit * k, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = 'rgba(224,112,126,0.14)';
    g.lineWidth = Math.max(2, WORLD.beltW * 2 * k);
    g.beginPath();
    g.arc(0, 0, WORLD.beltR * k, 0, TAU);
    g.stroke();

    // camera view
    const cw = (this.w / this.cam.zoom) * k;
    const ch = (this.h / this.cam.zoom) * k;
    g.strokeStyle = 'rgba(233,235,243,0.18)';
    g.lineWidth = 1;
    g.strokeRect(this.cam.x * k - cw / 2, this.cam.y * k - ch / 2, cw, ch);

    for (const f of s.frags) {
      if (f.collected) continue;
      g.fillStyle = fragmentKinds[fragments[f.data].kind].color;
      g.fillRect(f.x * k - 1.25, f.y * k - 1.25, 2.5, 2.5);
    }
    g.fillStyle = 'rgba(224,112,126,0.7)';
    for (const a of s.asteroids) if (a.dead <= 0) g.fillRect(a.x * k - 0.9, a.y * k - 0.9, 1.8, 1.8);

    g.globalCompositeOperation = 'lighter';
    g.drawImage(glow(SUN), -12, -12, 24, 24);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#e6efff';
    g.beginPath();
    g.arc(0, 0, 3.2, 0, TAU);
    g.fill();

    planetDefs.forEach((d, i) => {
      const pp = planetPos(d, s.planets[i]);
      g.beginPath();
      g.arc(pp.x * k, pp.y * k, 3.6, 0, TAU);
      if (s.planets[i].scanned) {
        g.fillStyle = d.color;
        g.fill();
      } else {
        g.strokeStyle = d.color;
        g.lineWidth = 1.4;
        g.stroke();
      }
    });

    if (s.phase !== 'rebooting' && s.phase !== 'complete') {
      const p = s.probe;
      g.save();
      g.translate(p.x * k, p.y * k);
      g.rotate(p.angle);
      g.fillStyle = '#d9d3ff';
      g.beginPath();
      g.moveTo(5, 0);
      g.lineTo(-3.5, -3.2);
      g.lineTo(-2, 0);
      g.lineTo(-3.5, 3.2);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();
  }
}
