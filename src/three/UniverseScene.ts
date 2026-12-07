import * as THREE from 'three';
import gsap from 'gsap';
import {
  Stage,
  type StageOptions,
  edgeLines,
  fresnelMaterial,
  glowSprite,
  paletteColor,
  pointsMaterial,
  rng,
} from './common';
import type { OrbitKind } from '../data/sections';

export interface UniverseItem {
  title: string;
  color: string;
  kind: OrbitKind;
}

export interface UniverseCallbacks {
  onHover: (index: number | null) => void;
  onSelect: (index: number, origin: { x: number; y: number }) => void;
}

type HoverSource = 'pointer' | 'focus' | 'auto' | 'touch';

interface Orbiter {
  item: UniverseItem;
  pivot: THREE.Group;
  group: THREE.Group;
  body: THREE.Group;
  glow: THREE.Sprite;
  mats: THREE.ShaderMaterial[];
  lineMats: THREE.Material[];
  orbitLine: THREE.LineLoop;
  radius: number;
  speed: number;
  angle: number;
  size: number;
  hover: number;
  frozen: boolean;
  screen: { x: number; y: number; r: number; behind: boolean };
  animate?: (t: number, hover: number) => void;
}

const FAR = new THREE.Vector2(9, 9);

const ORBITS = [
  { r: 3.25, tiltX: 0.2, tiltZ: -0.12, speed: 0.105, phase: 0.55 },
  { r: 4.2, tiltX: -0.14, tiltZ: 0.18, speed: 0.082, phase: 2.35 },
  { r: 5.1, tiltX: 0.28, tiltZ: 0.05, speed: 0.066, phase: 3.85 },
  { r: 5.95, tiltX: -0.08, tiltZ: -0.2, speed: 0.054, phase: 5.35 },
  { r: 6.75, tiltX: 0.12, tiltZ: 0.12, speed: 0.045, phase: 1.35 },
];

const coreVert = /* glsl */ `
  uniform float uTime;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vPos;
  void main() {
    vec3 p = position;
    float wob = sin(p.y * 5.0 + uTime * 1.3) * sin(p.x * 4.0 - uTime * 0.9) * 0.018;
    p += normal * wob;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vPos = position;
    gl_Position = projectionMatrix * mv;
  }
`;

const coreFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uA;
  uniform vec3 uB;
  uniform vec3 uLight;
  uniform float uDim;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vPos;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(vV);
    float f = pow(1.0 - max(dot(N, V), 0.0), 2.1);
    float h = vPos.y * 0.45 + 0.5;
    vec3 rim = mix(uA, uB, smoothstep(0.1, 0.95, h));
    // slow energy bands drifting across the surface
    float band = sin(vPos.y * 7.0 + uTime * 0.9 + sin(vPos.x * 3.0 + uTime * 0.6) * 1.8);
    float band2 = sin((vPos.x + vPos.z) * 6.0 - uTime * 0.7);
    float energy = smoothstep(0.82, 1.0, band) * 0.32 + smoothstep(0.9, 1.0, band2) * 0.18;
    float spec = pow(max(dot(N, normalize(uLight)), 0.0), 18.0) * 0.55;
    float diff = pow(max(dot(N, normalize(uLight)), 0.0), 2.0) * 0.08;
    vec3 col = vec3(0.012, 0.02, 0.05) + rim * (f * 1.55 + energy) + vec3(0.75, 0.85, 1.0) * (spec + diff);
    gl_FragColor = vec4(col * (1.0 - uDim * 0.7), 1.0);
  }
`;

export class UniverseScene extends Stage {
  private cb: UniverseCallbacks;
  private items: UniverseItem[];
  private world = new THREE.Group();
  private tilt = new THREE.Group();
  private core = new THREE.Group();
  private coreMat!: THREE.ShaderMaterial;
  private ring = new THREE.Group();
  private ringMats: THREE.MeshBasicMaterial[] = [];
  private shell!: THREE.LineSegments;
  private coreShell!: THREE.Points;
  private particles!: THREE.Points;
  private pMat!: THREE.ShaderMaterial;
  private shellMat!: THREE.ShaderMaterial;
  private coreGlow!: THREE.Sprite;
  private mouseLight!: THREE.Sprite;
  private orbiters: Orbiter[] = [];
  private labels: (HTMLElement | null)[] = [];
  private hoverIndex: number | null = null;
  private hoverSource: HoverSource | null = null;
  private selecting = false;
  private fx = 1;
  private camBase = new THREE.Vector3(0, 2.4, 13);
  private dim = { value: 0 };
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();

  constructor(container: HTMLElement, items: UniverseItem[], cb: UniverseCallbacks, opts: StageOptions) {
    super(container, opts);
    this.items = items;
    this.cb = cb;
    this.scene.add(this.world);
    this.world.add(this.tilt);
    this.buildCore();
    this.buildParticles();
    this.items.forEach((item, i) => this.buildOrbiter(item, i));
    this.mouseLight = glowSprite('#9fc3ff', 3.2, 0);
    this.scene.add(this.mouseLight);
    this.start();
  }

  setLabels(labels: (HTMLElement | null)[]) {
    this.labels = labels;
  }

  // ───────────────────────────── build ─────────────────────────────

  private buildCore() {
    this.tilt.add(this.core);
    this.coreMat = new THREE.ShaderMaterial({
      vertexShader: coreVert,
      fragmentShader: coreFrag,
      uniforms: {
        uTime: { value: 0 },
        uA: { value: new THREE.Color('#3d8bff') },
        uB: { value: new THREE.Color('#8f7dff') },
        uLight: { value: new THREE.Vector3(0.4, 0.5, 1) },
        uDim: { value: 0 },
      },
    });
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 6), this.coreMat);
    this.core.add(sphere);

    this.shell = edgeLines(new THREE.IcosahedronGeometry(1.52, 1), '#a9bcff', 0.22);
    this.core.add(this.shell);

    // Fibonacci point shell
    const n = this.opts.isTouch ? 320 : 560;
    const pos = new Float32Array(n * 3);
    const scale = new Float32Array(n);
    const seed = new Float32Array(n);
    const col = new Float32Array(n * 3);
    const rand = rng(3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      const R = 1.86 + (rand() - 0.5) * 0.06;
      pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
      scale[i] = 0.35 + rand() * 0.5;
      seed[i] = rand();
      const c = paletteColor(rand(), [0.5, 0.35, 0.15, 0]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.shellMat = pointsMaterial(this.pixelRatio, 1.5);
    this.shellMat.uniforms.uSpin.value = 0;
    this.coreShell = new THREE.Points(g, this.shellMat);
    this.core.add(this.coreShell);

    // Holographic name ring
    const tex = this.makeRingTexture();
    const ringGeo = new THREE.CylinderGeometry(2.3, 2.3, 0.34, 160, 1, true);
    const front = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.95,
    });
    const back = front.clone();
    back.side = THREE.BackSide;
    back.opacity = 0.18;
    this.ringMats = [front, back];
    this.ring.add(new THREE.Mesh(ringGeo, back), new THREE.Mesh(ringGeo, front));
    this.ring.rotation.set(0.2, 0, -0.14);
    this.tilt.add(this.ring);

    // Thin guide rings above and below the text band
    const guide = (y: number) => {
      const pts = new THREE.EllipseCurve(0, 0, 2.3, 2.3, 0, Math.PI * 2).getPoints(160).map((p) => new THREE.Vector3(p.x, y, p.y));
      const l = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: '#7fa6ff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      return l;
    };
    this.ring.add(guide(0.25), guide(-0.25));

    this.coreGlow = glowSprite('#3a6dff', 10, 0.5);
    this.core.add(this.coreGlow);
    const inner = glowSprite('#8a7bff', 4.6, 0.32);
    this.core.add(inner);
  }

  private makeRingTexture() {
    const c = document.createElement('canvas');
    c.width = 4096;
    c.height = 112;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const draw = () => {
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, c.width, c.height);
      const words = ['EMIL TAGIEV', 'INFORMATION TECHNOLOGY', 'EMIL TAGIEV', 'ADA UNIVERSITY'];
      g.font = '600 62px "Inter Tight Variable", "Inter Variable", system-ui, sans-serif';
      try {
        (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '14px';
      } catch {
        /* older browsers */
      }
      const gap = 120;
      const widths = words.map((w) => g.measureText(w).width);
      const total = widths.reduce((a, b) => a + b, 0) + gap * words.length;
      const scale = c.width / total;
      g.save();
      g.scale(scale, 1);
      let x = gap / 2;
      const grad = g.createLinearGradient(0, 0, c.width / scale, 0);
      grad.addColorStop(0, '#e9eeff');
      grad.addColorStop(0.25, '#8fc0ff');
      grad.addColorStop(0.5, '#e9eeff');
      grad.addColorStop(0.75, '#b5a8ff');
      grad.addColorStop(1, '#e9eeff');
      g.textBaseline = 'middle';
      words.forEach((w, i) => {
        g.fillStyle = grad;
        g.globalAlpha = i % 2 === 0 ? 1 : 0.6;
        g.fillText(w, x, c.height / 2 + 3);
        x += widths[i];
        // diamond separator
        g.globalAlpha = 0.8;
        g.fillStyle = '#7fb0ff';
        const cx = x + gap / 2;
        g.beginPath();
        g.moveTo(cx, c.height / 2 - 9);
        g.lineTo(cx + 9, c.height / 2);
        g.lineTo(cx, c.height / 2 + 9);
        g.lineTo(cx - 9, c.height / 2);
        g.closePath();
        g.fill();
        x += gap;
      });
      g.restore();
      tex.needsUpdate = true;
    };
    draw();
    document.fonts?.load('600 62px "Inter Tight Variable"').then(draw).catch(() => {});
    return tex;
  }

  private buildParticles() {
    const n = this.opts.isTouch ? 1100 : 2400;
    const rand = rng(11);
    const pos = new Float32Array(n * 3);
    const scale = new Float32Array(n);
    const seed = new Float32Array(n);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let x: number, y: number, z: number;
      if (rand() < 0.76) {
        const r = 2.5 + Math.pow(rand(), 0.8) * 11;
        const a = rand() * Math.PI * 2;
        const spread = (rand() + rand() + rand() - 1.5) * (0.35 + r * 0.07);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = spread;
      } else {
        const r = 4 + rand() * 14;
        const u = rand() * 2 - 1;
        const th = rand() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        x = Math.cos(th) * s * r;
        y = u * r * 0.7;
        z = Math.sin(th) * s * r;
      }
      pos.set([x, y, z], i * 3);
      scale[i] = rand() < 0.035 ? 2.6 + rand() * 1.6 : 0.45 + rand() * 1.1;
      seed[i] = rand();
      const c = paletteColor(rand());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.pMat = pointsMaterial(this.pixelRatio, 1.75);
    this.pMat.uniforms.uSpin.value = 0.06;
    this.particles = new THREE.Points(g, this.pMat);
    this.particles.frustumCulled = false;
    this.world.add(this.particles);
  }

  private buildOrbiter(item: UniverseItem, i: number) {
    const cfg = ORBITS[i % ORBITS.length];
    const pivot = new THREE.Group();
    pivot.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    this.world.add(pivot);

    const orbitPts = new THREE.EllipseCurve(0, 0, 1, 1, 0, Math.PI * 2).getPoints(220).map((p) => new THREE.Vector3(p.x, 0, p.y));
    const orbitLine = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({ color: item.color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    orbitLine.scale.set(cfg.r, 1, cfg.r);
    pivot.add(orbitLine);

    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    pivot.add(group);

    const glow = glowSprite(item.color, 2.6, 0.3);
    group.add(glow);

    const mats: THREE.ShaderMaterial[] = [];
    const lineMats: THREE.Material[] = [];
    let animate: Orbiter['animate'];
    const color = new THREE.Color(item.color);

    switch (item.kind) {
      case 'sphere': {
        const m = fresnelMaterial({ color, intensity: 1.7, opacity: 0.18, power: 2.4 });
        mats.push(m);
        body.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), m));
        const nucleus = glowSprite('#ffffff', 0.55, 0.9);
        body.add(nucleus);
        const eq = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, 0.66, 0.66, 0, Math.PI * 2).getPoints(96).map((p) => new THREE.Vector3(p.x, 0, p.y))),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        eq.rotation.x = 1.15;
        lineMats.push(eq.material as THREE.Material);
        body.add(eq);
        animate = (t) => {
          eq.rotation.z = t * 0.6;
          nucleus.scale.setScalar(0.5 + Math.sin(t * 2.2) * 0.06);
        };
        break;
      }
      case 'crystal': {
        const geo = new THREE.OctahedronGeometry(0.52, 0);
        const m = fresnelMaterial({ color, intensity: 1.5, opacity: 0.5, power: 1.6 });
        mats.push(m);
        body.add(new THREE.Mesh(geo, m));
        const e = edgeLines(geo, '#cfe2ff', 0.85);
        lineMats.push(e.material as THREE.Material);
        body.add(e);
        const innerGeo = new THREE.OctahedronGeometry(0.24, 0);
        const inner = edgeLines(innerGeo, color, 0.9);
        lineMats.push(inner.material as THREE.Material);
        body.add(inner);
        animate = (t) => {
          body.rotation.y = t * 0.5;
          inner.rotation.y = -t * 1.3;
          inner.rotation.x = t * 0.7;
        };
        break;
      }
      case 'constellation': {
        const rand = rng(21);
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k < 8; k++) {
          const v = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(0.22 + rand() * 0.28);
          pts.push(v);
          const star = new THREE.Mesh(new THREE.SphereGeometry(k === 0 ? 0.075 : 0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#efeaff' }));
          star.position.copy(v);
          body.add(star);
        }
        const seg: THREE.Vector3[] = [];
        pts.forEach((p, a) => {
          const sorted = pts.map((q, b) => ({ b, d: p.distanceTo(q) })).filter((x) => x.b !== a).sort((x, y) => x.d - y.d);
          sorted.slice(0, 2).forEach(({ b }) => {
            if (a < b) seg.push(p, pts[b]);
          });
        });
        const links = new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(seg),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        lineMats.push(links.material as THREE.Material);
        body.add(links);
        const m = fresnelMaterial({ color, intensity: 1.2, opacity: 0.05, power: 3 });
        mats.push(m);
        body.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 40, 24), m));
        animate = (t) => {
          body.rotation.y = t * 0.35;
          body.rotation.x = Math.sin(t * 0.4) * 0.3;
        };
        break;
      }
      case 'stack': {
        const layers: THREE.Group[] = [];
        for (let k = 0; k < 3; k++) {
          const layer = new THREE.Group();
          const geo = new THREE.CylinderGeometry(0.42 - k * 0.06, 0.42 - k * 0.06, 0.08, 48);
          const m = fresnelMaterial({ color, intensity: 1.4, opacity: 0.45, power: 1.8 });
          mats.push(m);
          layer.add(new THREE.Mesh(geo, m));
          const e = edgeLines(geo, '#d6f6ff', 0.7, 20);
          lineMats.push(e.material as THREE.Material);
          layer.add(e);
          layer.position.y = (k - 1) * 0.2;
          layers.push(layer);
          body.add(layer);
        }
        animate = (t, h) => {
          layers.forEach((l, k) => {
            l.rotation.y = t * (0.3 + k * 0.25) * (k % 2 ? -1 : 1);
            l.position.y = (k - 1) * (0.2 + h * 0.08);
          });
          body.rotation.z = 0.25;
        };
        break;
      }
      case 'ring': {
        const geo = new THREE.TorusGeometry(0.4, 0.06, 20, 80);
        const m = fresnelMaterial({ color, intensity: 1.5, opacity: 0.55, power: 1.6 });
        mats.push(m);
        const torus = new THREE.Mesh(geo, m);
        body.add(torus);
        const pulseMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const pulse = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.45, 64), pulseMat);
        lineMats.push(pulseMat);
        body.add(pulse);
        const dot = glowSprite('#ffffff', 0.4, 0.9);
        body.add(dot);
        animate = (t) => {
          body.rotation.x = 0.9 + Math.sin(t * 0.5) * 0.2;
          body.rotation.y = t * 0.4;
          const k = (t * 0.55) % 1;
          pulse.scale.setScalar(1 + k * 1.3);
          pulseMat.opacity = (1 - k) * 0.55;
        };
        break;
      }
    }

    const size = 1;
    this.orbiters.push({
      item,
      pivot,
      group,
      body,
      glow,
      mats,
      lineMats,
      orbitLine,
      radius: cfg.r,
      speed: cfg.speed,
      angle: cfg.phase,
      size,
      hover: 0,
      frozen: false,
      screen: { x: -999, y: -999, r: 0, behind: false },
      animate,
    });
  }

  // ───────────────────────────── layout ─────────────────────────────

  protected onResize() {
    const aspect = this.width / this.height;
    const portrait = aspect < 1;
    this.fx = THREE.MathUtils.clamp(aspect / 1.65, 0.5, 1);
    this.camera.fov = portrait ? 50 : aspect < 1.35 ? 42 : 36;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const rMax = ORBITS[ORBITS.length - 1].r * this.fx * 1.16;
    const dist = Math.max(portrait ? 10 : 11.5, rMax / (half * aspect)) * (portrait ? 0.92 : 1);
    const elev = portrait ? 0.85 : 0.19;
    this.camBase.set(0, dist * elev, dist);
    if (!this.selecting) this.camera.position.copy(this.camBase);
    this.camera.lookAt(0, 0, 0);
    this.pMat.uniforms.uAspect.value = aspect;
    this.shellMat.uniforms.uAspect.value = aspect;
  }

  // ───────────────────────────── interaction ─────────────────────────────

  private hitTest(x: number, y: number): number | null {
    let best: number | null = null;
    let bestD = Infinity;
    this.orbiters.forEach((o, i) => {
      const d = Math.hypot(o.screen.x - x, o.screen.y - y);
      const r = Math.max(o.screen.r * 1.25, 26);
      if (d < r && d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  protected onHoverAt(x: number, y: number) {
    if (this.selecting) return;
    const hit = this.hitTest(x, y);
    this.renderer.domElement.style.cursor = hit !== null ? 'pointer' : '';
    if (hit !== null) this.setHover(hit, 'pointer');
    else if (this.hoverSource === 'pointer') this.setHover(null, 'pointer');
  }

  protected onTapAt(x: number, y: number, touch: boolean) {
    if (this.selecting) return;
    const hit = this.hitTest(x, y);
    if (hit === null) {
      if (touch) this.setHover(null, 'touch');
      return;
    }
    if (!touch || (this.hoverIndex === hit && this.hoverSource !== 'auto')) this.select(hit);
    else this.setHover(hit, 'touch');
  }

  getHover() {
    return { index: this.hoverIndex, source: this.hoverSource };
  }

  setHover(index: number | null, source: HoverSource) {
    if (this.selecting) return;
    // Automatic tour never overrides a visitor's own hover.
    if (source === 'auto' && this.hoverSource && this.hoverSource !== 'auto' && this.hoverIndex !== null) return;
    if (index === this.hoverIndex && source === this.hoverSource) return;
    this.hoverIndex = index;
    this.hoverSource = index === null ? null : source;
    this.labels.forEach((l, i) => {
      if (!l) return;
      l.dataset.active = String(i === index);
      l.dataset.source = i === index ? (source ?? '') : '';
    });
    this.cb.onHover(index);
  }

  /** Cinematic fly-in: the object comes to the centre, the camera approaches, space streams past. */
  select(index: number) {
    if (this.selecting) return;
    const o = this.orbiters[index];
    if (!o) return;
    this.setHover(index, 'pointer');
    this.selecting = true;
    this.labels.forEach((l) => l && (l.dataset.leaving = 'true'));

    const emit = () => {
      o.group.getWorldPosition(this.tmp);
      const s = this.toScreen(this.tmp, this.tmp2);
      this.cb.onSelect(index, this.toViewport(s.x, s.y));
    };

    if (this.opts.reducedMotion) {
      emit();
      return;
    }

    o.frozen = true;
    this.scene.attach(o.group);
    const target = new THREE.Vector3(0, this.camBase.y * 0.18, this.camBase.z * 0.42);
    const tl = gsap.timeline();
    tl.to(o.group.position, { x: target.x, y: target.y, z: target.z, duration: 1.1, ease: 'power3.inOut' }, 0);
    tl.to(o.group.scale, { x: 2.1, y: 2.1, z: 2.1, duration: 1.1, ease: 'power3.inOut' }, 0);
    tl.to(this.camBase, { z: this.camBase.z * 0.62, y: this.camBase.y * 0.55, duration: 1.3, ease: 'power3.inOut' }, 0.05);
    tl.to(this.pMat.uniforms.uWarp, { value: 1.2, duration: 1.2, ease: 'power2.in' }, 0.2);
    tl.to(this.dim, { value: 1, duration: 0.9, ease: 'power2.out' }, 0);
    tl.call(emit, [], 0.62);
  }

  // ───────────────────────────── frame ─────────────────────────────

  protected update(dt: number, t: number) {
    const ps = this.pointerSmooth;
    const motion = this.opts.reducedMotion ? 0.2 : 1;

    // camera + parallax
    this.camera.position.set(this.camBase.x + ps.x * 0.7, this.camBase.y + ps.y * 0.45, this.camBase.z);
    this.camera.lookAt(0, 0, 0);
    this.world.rotation.y = ps.x * 0.1;
    this.tilt.rotation.x = -ps.y * 0.22;
    this.tilt.rotation.z = -ps.x * 0.12;

    // core
    this.core.rotation.y += dt * 0.16 * motion;
    this.shell.rotation.y -= dt * 0.22 * motion;
    this.shell.rotation.x += dt * 0.05 * motion;
    this.coreShell.rotation.y -= dt * 0.08 * motion;
    this.ring.rotation.y -= dt * 0.14 * motion;
    this.coreMat.uniforms.uTime.value = t;
    this.coreMat.uniforms.uLight.value.set(ps.x * 2.2, ps.y * 2.2 + 0.6, 1.4);
    this.coreMat.uniforms.uDim.value = this.dim.value;
    this.coreGlow.material.opacity = (0.46 + Math.sin(t * 0.8) * 0.06) * (1 - this.dim.value * 0.6);
    this.ringMats[0].opacity = 0.95 * (1 - this.dim.value);
    this.ringMats[1].opacity = 0.18 * (1 - this.dim.value);

    // particles
    const mouse = this.pointerInside ? this.pointer : FAR;
    this.pMat.uniforms.uTime.value = t;
    this.pMat.uniforms.uMouse.value.copy(mouse);
    this.shellMat.uniforms.uTime.value = t;
    this.shellMat.uniforms.uMouse.value.copy(mouse);

    // cursor light: a soft glow that floats over the scene under the pointer
    if (this.pointerInside && !this.opts.isTouch) {
      this.tmp.set(this.pointer.x, this.pointer.y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
      const dist = (3 - this.camera.position.z) / this.tmp.z;
      this.mouseLight.position.copy(this.camera.position).addScaledVector(this.tmp, dist);
      this.mouseLight.material.opacity += (0.22 - this.mouseLight.material.opacity) * 0.08;
    } else {
      this.mouseLight.material.opacity *= 0.92;
    }

    // orbiters
    const coreS = this.toScreen(this.tmp2.set(0, 0, 0), this.tmp2);
    const coreX = coreS.x;
    const coreY = coreS.y;
    const focal = this.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.orbiters.forEach((o, i) => {
      const target = this.hoverIndex === i ? 1 : 0;
      o.hover += (target - o.hover) * Math.min(1, dt * 7);
      const h = o.hover;
      if (!o.frozen) {
        o.angle += dt * o.speed * (1 - 0.8 * h) * motion;
        o.group.position.set(Math.cos(o.angle) * o.radius * this.fx, h * 0.28, Math.sin(o.angle) * o.radius);
        o.group.scale.setScalar(o.size * (1 + 0.32 * h));
        o.orbitLine.scale.set(o.radius * this.fx, 1, o.radius);
      }
      (o.orbitLine.material as THREE.LineBasicMaterial).opacity = (0.11 + 0.34 * h) * (1 - this.dim.value * (o.frozen ? 0 : 1));
      o.glow.material.opacity = (0.28 + 0.6 * h) * (o.frozen ? 1 : 1 - this.dim.value);
      o.glow.scale.setScalar(2.6 + h * 1.4);
      o.mats.forEach((m) => {
        m.uniforms.uIntensity.value = 1.4 + h * 1.2;
        m.uniforms.uDim.value = o.frozen ? 0 : this.dim.value;
      });
      o.lineMats.forEach((m) => {
        const base = (m.userData.base ??= m.opacity) as number;
        m.opacity = Math.min(1, base * (0.8 + 0.35 * h)) * (o.frozen ? 1 : 1 - this.dim.value);
      });
      o.animate?.(t * motion + i * 3, h);

      // screen-space bookkeeping for labels and hit testing
      o.group.getWorldPosition(this.tmp);
      const s = this.toScreen(this.tmp, this.tmp2);
      const camDist = this.camera.position.distanceTo(this.tmp);
      const r = ((0.6 * o.group.scale.x) / camDist) * focal;
      const behind = this.tmp.z < -0.4 && Math.hypot(s.x - coreX, s.y - coreY) < focal * (2.3 / this.camera.position.length());
      o.screen = { x: s.x, y: s.y, r, behind };

      const label = this.labels[i];
      if (label) {
        label.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(s.y + r + 8).toFixed(1)}px, 0)`;
        const depthFade = behind ? 0.25 : this.tmp.z < 0 ? 0.7 : 1;
        label.style.opacity = String(this.selecting ? 0 : Math.max(depthFade, h));
        label.style.zIndex = String(Math.round(100 + this.tmp.z * 10 + h * 100));
        const align = s.x < 150 ? 'start' : s.x > this.width - 150 ? 'end' : 'center';
        if (label.dataset.align !== align) label.dataset.align = align;
        const vpos = s.y + r > this.height - 170 ? 'above' : 'below';
        if (label.dataset.vpos !== vpos) label.dataset.vpos = vpos;
      }
    });
  }

  dispose() {
    gsap.killTweensOf([this.camBase, this.dim, this.pMat.uniforms.uWarp]);
    this.orbiters.forEach((o) => {
      gsap.killTweensOf(o.group.position);
      gsap.killTweensOf(o.group.scale);
    });
    super.dispose();
  }
}
