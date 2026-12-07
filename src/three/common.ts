import * as THREE from 'three';

let glowTex: THREE.Texture | null = null;
/** Soft round light used for glows and halos (one shared texture). */
export function glowTexture(): THREE.Texture {
  if (glowTex) return glowTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

export function glowSprite(color: THREE.ColorRepresentation, scale: number, opacity = 0.6) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(scale);
  return s;
}

const fresnelVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vPos;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vPos = position;
    gl_Position = projectionMatrix * mv;
  }
`;

const fresnelFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uBase;
  uniform float uIntensity;
  uniform float uPower;
  uniform float uOpacity;
  uniform float uDim;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), uPower);
    vec3 col = uBase + uColor * f * uIntensity;
    float a = mix(uOpacity, 1.0, f);
    gl_FragColor = vec4(col * (1.0 - uDim * 0.75), a * (1.0 - uDim * 0.6));
  }
`;

/** Glassy rim-lit material: dark body, glowing edges. */
export function fresnelMaterial(opts: {
  color: THREE.ColorRepresentation;
  base?: THREE.ColorRepresentation;
  intensity?: number;
  power?: number;
  opacity?: number;
  transparent?: boolean;
}) {
  return new THREE.ShaderMaterial({
    vertexShader: fresnelVert,
    fragmentShader: fresnelFrag,
    transparent: opts.transparent ?? true,
    depthWrite: !(opts.transparent ?? true),
    uniforms: {
      uColor: { value: new THREE.Color(opts.color) },
      uBase: { value: new THREE.Color(opts.base ?? '#05070f') },
      uIntensity: { value: opts.intensity ?? 1.4 },
      uPower: { value: opts.power ?? 2.2 },
      uOpacity: { value: opts.opacity ?? 0.85 },
      uDim: { value: 0 },
    },
  });
}

export function edgeLines(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, opacity = 0.7, threshold = 1) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, threshold),
    new THREE.LineBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}

/** Twinkling, additive point cloud shader shared by the universe and galaxy. */
export const pointsShader = {
  vertex: /* glsl */ `
    attribute float aScale;
    attribute float aSeed;
    attribute vec3 aColor;
    uniform float uTime;
    uniform float uPixelRatio;
    uniform float uSize;
    uniform float uWarp;
    uniform float uSpin;
    uniform vec2 uMouse;
    uniform float uAspect;
    varying float vAlpha;
    varying vec3 vColor;
    void main() {
      vec3 p = position;
      // differential rotation around Y: inner particles orbit faster
      float r = length(p.xz);
      float ang = uTime * uSpin / (0.6 + r * 0.18);
      float c = cos(ang), s = sin(ang);
      p.xz = mat2(c, -s, s, c) * p.xz;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vec4 clip = projectionMatrix * mv;
      vec2 ndc = clip.xy / clip.w;
      // part around the cursor
      vec2 d = ndc - uMouse;
      d.x *= uAspect;
      float dist = length(d);
      float push = smoothstep(0.32, 0.0, dist) * 0.07;
      vec2 dir = normalize(d + vec2(1e-5));
      ndc += dir * push * vec2(1.0 / uAspect, 1.0);
      // warp jump: everything streams outward
      ndc += normalize(ndc + vec2(1e-5)) * uWarp * (0.15 + aSeed * 0.9);
      clip.xy = ndc * clip.w;
      gl_Position = clip;
      float tw = 0.55 + 0.45 * sin(uTime * (1.2 + aSeed * 1.8) + aSeed * 60.0);
      gl_PointSize = uSize * aScale * uPixelRatio * (10.0 / max(-mv.z, 0.5)) * (1.0 + uWarp * 2.5);
      vAlpha = tw * smoothstep(48.0, 4.0, -mv.z);
      vColor = aColor;
    }
  `,
  fragment: /* glsl */ `
    uniform float uOpacity;
    varying float vAlpha;
    varying vec3 vColor;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.0, d);
      a *= a;
      gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
    }
  `,
};

export function pointsMaterial(pixelRatio: number, size = 1) {
  return new THREE.ShaderMaterial({
    vertexShader: pointsShader.vertex,
    fragmentShader: pointsShader.fragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSize: { value: size },
      uWarp: { value: 0 },
      uSpin: { value: 0.05 },
      uMouse: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uOpacity: { value: 1 },
    },
  });
}

const PALETTE = [new THREE.Color('#c9d3f2'), new THREE.Color('#6aa8ff'), new THREE.Color('#9d8cff'), new THREE.Color('#5fd6f0')];
export function paletteColor(seed: number, weights = [0.55, 0.25, 0.12, 0.08]) {
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (seed < acc) return PALETTE[i];
  }
  return PALETTE[0];
}

/** Deterministic pseudo-random generator so scenes look the same on every visit. */
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function disposeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose?.();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose?.();
  });
}

const ZERO2 = new THREE.Vector2(0, 0);

export interface StageOptions {
  reducedMotion: boolean;
  isTouch: boolean;
}

/**
 * Shared plumbing for the 3D scenes: renderer, camera, resize, a render
 * loop that pauses when off screen or in a background tab, and pointer
 * tracking in normalised device coordinates.
 */
export abstract class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private lastFrame = performance.now();
  protected container: HTMLElement;
  protected width = 1;
  protected height = 1;
  protected pixelRatio = 1;
  protected pointer = new THREE.Vector2(9, 9);
  protected pointerSmooth = new THREE.Vector2(0, 0);
  protected pointerInside = false;
  protected active = true;
  protected raf = 0;
  protected time = 0;
  protected opts: StageOptions;
  private ro: ResizeObserver;
  private disposed = false;

  constructor(container: HTMLElement, opts: StageOptions) {
    this.container = container;
    this.opts = opts;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, opts.isTouch ? 1.5 : 1.75);
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.pixelRatio < 2,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    const canvas = this.renderer.domElement;
    canvas.className = 'stage-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    container.prepend(canvas);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
  }

  protected start() {
    this.resize();
    this.loop();
  }

  setActive(active: boolean) {
    this.active = active;
    cancelAnimationFrame(this.raf);
    if (active && !document.hidden && !this.disposed) {
      this.lastFrame = performance.now();
      this.loop();
    }
  }

  private onVisibility = () => this.setActive(this.active);

  private loop = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, 1 / 20);
    this.lastFrame = now;
    this.time += this.opts.reducedMotion ? dt * 0.15 : dt;
    this.pointerSmooth.lerp(this.pointerInside ? this.pointer : ZERO2, 0.06);
    this.update(dt, this.time);
    this.renderer.render(this.scene, this.camera);
    if (this.active && !document.hidden) this.raf = requestAnimationFrame(this.loop);
  };

  resize() {
    const r = this.container.getBoundingClientRect();
    this.width = Math.max(1, r.width);
    this.height = Math.max(1, r.height);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.camera.aspect = this.width / this.height;
    this.onResize();
    this.camera.updateProjectionMatrix();
    if (!this.active || this.opts.reducedMotion) this.renderer.render(this.scene, this.camera);
  }

  /** Screen position (CSS px, relative to the container) of a world point. */
  protected toScreen(v: THREE.Vector3, out = new THREE.Vector3()) {
    out.copy(v).project(this.camera);
    return { x: (out.x * 0.5 + 0.5) * this.width, y: (-out.y * 0.5 + 0.5) * this.height, z: out.z };
  }

  /** Container-relative position → viewport coordinates. */
  protected toViewport(x: number, y: number) {
    const r = this.container.getBoundingClientRect();
    return { x: r.left + x, y: r.top + y };
  }

  private downAt = { x: 0, y: 0, t: 0 };

  private setPointer(e: PointerEvent) {
    const r = this.container.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onPointerMove = (e: PointerEvent) => {
    const p = this.setPointer(e);
    this.pointerInside = true;
    if (e.pointerType === 'mouse') this.onHoverAt(p.x, p.y);
  };

  private onPointerLeave = (e: PointerEvent) => {
    this.pointerInside = false;
    if (e.pointerType === 'mouse') this.onHoverAt(-9999, -9999);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
  };

  private onPointerUp = (e: PointerEvent) => {
    const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y);
    if (moved > 10 || performance.now() - this.downAt.t > 600) return;
    const p = this.setPointer(e);
    this.onTapAt(p.x, p.y, e.pointerType !== 'mouse');
  };

  protected abstract update(dt: number, time: number): void;
  protected abstract onResize(): void;
  protected abstract onHoverAt(x: number, y: number): void;
  protected abstract onTapAt(x: number, y: number, touch: boolean): void;

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('pointerleave', this.onPointerLeave);
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    disposeObject(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }
}
