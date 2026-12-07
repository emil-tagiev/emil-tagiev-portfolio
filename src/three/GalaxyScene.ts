import * as THREE from 'three';
import gsap from 'gsap';
import { Stage, type StageOptions, edgeLines, fresnelMaterial, glowSprite, pointsMaterial, rng } from './common';

export interface GalaxyItem {
  id: '01' | '02' | '03';
  color: string;
}

export interface GalaxyCallbacks {
  onHover: (index: number | null) => void;
  onSelect: (index: number, origin: { x: number; y: number }) => void;
}

interface Node {
  item: GalaxyItem;
  group: THREE.Group;
  body: THREE.Group;
  glow: THREE.Sprite;
  mats: THREE.ShaderMaterial[];
  hover: number;
  frozen: boolean;
  home: THREE.Vector3;
  screen: { x: number; y: number; r: number };
  animate: (t: number, h: number) => void;
}

const FAR = new THREE.Vector2(9, 9);

const LAYOUT_WIDE = [new THREE.Vector3(-3.6, 0.35, 0.5), new THREE.Vector3(0.1, 0.7, -1.6), new THREE.Vector3(3.6, 0.3, 0.8)];
const LAYOUT_TALL = [new THREE.Vector3(-1.0, 0.4, -4.4), new THREE.Vector3(1.15, 0.5, -0.2), new THREE.Vector3(-0.8, 0.3, 4.0)];

export class GalaxyScene extends Stage {
  private cb: GalaxyCallbacks;
  private items: GalaxyItem[];
  private world = new THREE.Group();
  private pMat!: THREE.ShaderMaterial;
  private nodes: Node[] = [];
  private labels: (HTMLElement | null)[] = [];
  private hoverIndex: number | null = null;
  private selecting = false;
  private camBase = new THREE.Vector3(0, 4.4, 10.5);
  private dim = { value: 0 };
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();

  constructor(container: HTMLElement, items: GalaxyItem[], cb: GalaxyCallbacks, opts: StageOptions) {
    super(container, opts);
    this.items = items;
    this.cb = cb;
    this.scene.add(this.world);
    this.buildGalaxy();
    this.items.forEach((it) => this.buildNode(it));
    this.start();
  }

  setLabels(labels: (HTMLElement | null)[]) {
    this.labels = labels;
  }

  private buildGalaxy() {
    const n = this.opts.isTouch ? 2600 : 6200;
    const rand = rng(5);
    const pos = new Float32Array(n * 3);
    const scale = new Float32Array(n);
    const seed = new Float32Array(n);
    const col = new Float32Array(n * 3);
    const inner = new THREE.Color('#f1ecff');
    const mid = new THREE.Color('#5d9dff');
    const outer = new THREE.Color('#8a74ff');
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const arm = i % 3;
      const r = 0.25 + Math.pow(rand(), 1.5) * 9.5;
      const spin = r * 0.62;
      const spread = Math.pow(rand(), 2.2) * (rand() < 0.5 ? 1 : -1) * (0.25 + r * 0.12);
      const a = (arm / 3) * Math.PI * 2 + spin;
      const x = Math.cos(a) * r + spread * Math.cos(a + 1.57);
      const z = Math.sin(a) * r + spread * Math.sin(a + 1.57);
      const y = (rand() + rand() + rand() - 1.5) * 0.22 * (1.2 - r / 11);
      pos.set([x, y, z], i * 3);
      scale[i] = rand() < 0.03 ? 1.8 + rand() * 1.2 : 0.3 + rand() * 0.75;
      seed[i] = rand();
      const k = r / 9.5;
      c.copy(inner).lerp(mid, Math.min(1, k * 1.8));
      if (k > 0.55) c.lerp(outer, (k - 0.55) * 2);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.pMat = pointsMaterial(this.pixelRatio, 2.6);
    this.pMat.uniforms.uSpin.value = 0.07;
    const pts = new THREE.Points(g, this.pMat);
    pts.frustumCulled = false;
    this.world.add(pts);
    this.world.add(glowSprite('#c9c2ff', 3.4, 0.75));
    this.world.add(glowSprite('#3d6dff', 9, 0.35));
  }

  private buildNode(item: GalaxyItem) {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    this.world.add(group);
    const color = new THREE.Color(item.color);
    const glow = glowSprite(item.color, 2.4, 0.35);
    group.add(glow);
    const mats: THREE.ShaderMaterial[] = [];
    let animate: Node['animate'] = () => {};

    if (item.id === '01') {
      // A logic chip with three LEDs: NOT, AND, OR
      const geo = new THREE.BoxGeometry(0.95, 0.16, 0.95);
      const m = fresnelMaterial({ color, intensity: 1.3, opacity: 0.6, power: 1.5 });
      mats.push(m);
      body.add(new THREE.Mesh(geo, m));
      body.add(edgeLines(geo, '#cfe2ff', 0.8));
      const pins = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        for (const side of [-1, 1]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: '#8ea6d8' }));
          pin.position.set(-0.33 + k * 0.22, -0.02, side * 0.55);
          pins.add(pin);
        }
      }
      body.add(pins);
      const leds = [0, 1, 2].map((k) => {
        const mat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat);
        led.position.set(-0.26 + k * 0.26, 0.13, 0);
        const halo = glowSprite(item.color, 0.5, 0.8);
        halo.position.copy(led.position);
        body.add(led, halo);
        return { mat, halo };
      });
      animate = (t) => {
        body.rotation.y = t * 0.3;
        body.rotation.x = 0.35;
        // cycle the inputs 00 → 01 → 10 → 11 and show NOT A, A AND B, A OR B
        const step = Math.floor(t * 0.8) % 4;
        const A = step >> 1;
        const B = step & 1;
        const out = [1 - A, A & B, A | B];
        leds.forEach((l, k) => {
          const on = out[k] === 1;
          l.mat.color.set(on ? '#ffffff' : '#1a2340');
          l.halo.material.opacity = on ? 0.85 : 0;
        });
      };
    } else if (item.id === '02') {
      // Thirty students gathered around one bright idea
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 20), fresnelMaterial({ color, intensity: 1.8, opacity: 0.6, power: 1.6 }));
      mats.push(core.material as THREE.ShaderMaterial);
      body.add(core, glowSprite('#ffffff', 0.7, 0.8));
      const n = 30;
      const pos = new Float32Array(n * 3);
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let k = 0; k < n; k++) {
        const y = 1 - (k / (n - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        pos.set([Math.cos(golden * k) * r * 0.62, y * 0.62, Math.sin(golden * k) * r * 0.62], k * 3);
      }
      const students = new THREE.Points(
        new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)),
        new THREE.PointsMaterial({ color: '#efeaff', size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }),
      );
      body.add(students);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 20), fresnelMaterial({ color, intensity: 1.0, opacity: 0.04, power: 3 }));
      mats.push(shell.material as THREE.ShaderMaterial);
      body.add(shell);
      animate = (t, h) => {
        students.rotation.y = t * 0.45;
        students.rotation.x = Math.sin(t * 0.3) * 0.3;
        students.scale.setScalar(1 + h * 0.12 + Math.sin(t * 1.6) * 0.02);
      };
    } else {
      // A line-following robot on its track
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const r = 0.62 + Math.sin(a * 3) * 0.12;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.8));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
      const track = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(200)),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }),
      );
      body.add(track);
      const plate = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), fresnelMaterial({ color, intensity: 0.6, opacity: 0.08, power: 2 }));
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = -0.02;
      mats.push(plate.material as THREE.ShaderMaterial);
      body.add(plate);
      const botGeo = new THREE.BoxGeometry(0.2, 0.12, 0.14);
      const bm = fresnelMaterial({ color: '#ffffff', intensity: 1.3, opacity: 0.7, power: 1.4 });
      mats.push(bm);
      const bot = new THREE.Group();
      bot.add(new THREE.Mesh(botGeo, bm), edgeLines(botGeo, '#e6fffb', 0.9));
      const sensor = glowSprite('#7ffff0', 0.35, 0.9);
      sensor.position.set(0.13, -0.04, 0);
      bot.add(sensor);
      body.add(bot);
      const tan = new THREE.Vector3();
      animate = (t) => {
        body.rotation.x = 0.5;
        body.rotation.y = t * 0.12;
        const u = (t * 0.06) % 1;
        curve.getPointAt(u, bot.position);
        bot.position.y = 0.07;
        curve.getTangentAt(u, tan);
        bot.rotation.y = -Math.atan2(tan.z, tan.x);
      };
    }

    this.nodes.push({
      item,
      group,
      body,
      glow,
      mats,
      hover: 0,
      frozen: false,
      home: new THREE.Vector3(),
      screen: { x: -999, y: -999, r: 0 },
      animate,
    });
  }

  protected onResize() {
    const aspect = this.width / this.height;
    const tall = aspect < 1;
    const layout = tall ? LAYOUT_TALL : LAYOUT_WIDE;
    this.nodes.forEach((n, i) => n.home.copy(layout[i]));
    this.camera.fov = tall ? 50 : 38;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const need = tall ? 2.6 : 5.0;
    const dist = Math.max(tall ? 9.5 : 9, need / (half * aspect));
    this.camBase.set(0, dist * (tall ? 0.95 : 0.42), dist);
    this.camera.lookAt(0, 0, 0);
    this.pMat.uniforms.uAspect.value = aspect;
  }

  private hitTest(x: number, y: number): number | null {
    let best: number | null = null;
    let bestD = Infinity;
    this.nodes.forEach((n, i) => {
      const d = Math.hypot(n.screen.x - x, n.screen.y - y);
      if (d < Math.max(n.screen.r * 1.3, 34) && d < bestD) {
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
    this.setHover(hit);
  }

  protected onTapAt(x: number, y: number, touch: boolean) {
    if (this.selecting) return;
    const hit = this.hitTest(x, y);
    if (hit === null) {
      if (touch) this.setHover(null);
      return;
    }
    if (!touch || this.hoverIndex === hit) this.select(hit);
    else this.setHover(hit);
  }

  getHover() {
    return this.hoverIndex;
  }

  setHover(index: number | null) {
    if (this.selecting || index === this.hoverIndex) return;
    this.hoverIndex = index;
    this.labels.forEach((l, i) => l && (l.dataset.active = String(i === index)));
    this.cb.onHover(index);
  }

  select(index: number) {
    if (this.selecting) return;
    const n = this.nodes[index];
    if (!n) return;
    this.setHover(index);
    this.selecting = true;
    const emit = () => {
      n.group.getWorldPosition(this.tmp);
      const s = this.toScreen(this.tmp, this.tmp2);
      this.cb.onSelect(index, this.toViewport(s.x, s.y));
    };
    if (this.opts.reducedMotion) {
      emit();
      return;
    }
    n.frozen = true;
    this.scene.attach(n.group);
    const target = new THREE.Vector3(0, this.camBase.y * 0.45, this.camBase.z * 0.45);
    const tl = gsap.timeline();
    tl.to(n.group.position, { x: target.x, y: target.y, z: target.z, duration: 1.05, ease: 'power3.inOut' }, 0);
    tl.to(n.group.scale, { x: 2, y: 2, z: 2, duration: 1.05, ease: 'power3.inOut' }, 0);
    tl.to(this.camBase, { z: this.camBase.z * 0.7, y: this.camBase.y * 0.7, duration: 1.2, ease: 'power3.inOut' }, 0.05);
    tl.to(this.pMat.uniforms.uWarp, { value: 1.1, duration: 1.1, ease: 'power2.in' }, 0.2);
    tl.to(this.dim, { value: 1, duration: 0.8 }, 0);
    tl.call(emit, [], 0.6);
  }

  protected update(dt: number, t: number) {
    const ps = this.pointerSmooth;
    const motion = this.opts.reducedMotion ? 0.2 : 1;
    this.camera.position.set(this.camBase.x + ps.x * 0.8, this.camBase.y + ps.y * 0.4, this.camBase.z);
    this.camera.lookAt(0, 0, 0);
    this.world.rotation.y = ps.x * 0.08;
    this.pMat.uniforms.uTime.value = t;
    this.pMat.uniforms.uMouse.value.copy(this.pointerInside ? this.pointer : FAR);
    this.pMat.uniforms.uOpacity.value = 1 - this.dim.value * 0.35;

    const focal = this.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.nodes.forEach((n, i) => {
      const target = this.hoverIndex === i ? 1 : 0;
      n.hover += (target - n.hover) * Math.min(1, dt * 7);
      const h = n.hover;
      if (!n.frozen) {
        n.group.position.copy(n.home);
        n.group.position.y += Math.sin(t * 0.9 * motion + i * 2) * 0.12 + h * 0.3;
        n.group.scale.setScalar(1 + h * 0.3);
      }
      n.glow.material.opacity = 0.3 + h * 0.55;
      n.glow.scale.setScalar(2.4 + h * 1.2);
      n.mats.forEach((m) => {
        m.uniforms.uIntensity.value = 1.3 + h * 1.2;
        m.uniforms.uDim.value = n.frozen ? 0 : this.dim.value;
      });
      n.animate(t * motion + i, h);

      n.group.getWorldPosition(this.tmp);
      const s = this.toScreen(this.tmp, this.tmp2);
      const r = ((0.7 * n.group.scale.x) / this.camera.position.distanceTo(this.tmp)) * focal;
      n.screen = { x: s.x, y: s.y, r };
      const label = this.labels[i];
      if (label) {
        label.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(s.y + r + 10).toFixed(1)}px, 0)`;
        label.style.opacity = this.selecting ? '0' : '1';
        const align = s.x < 150 ? 'start' : s.x > this.width - 150 ? 'end' : 'center';
        if (label.dataset.align !== align) label.dataset.align = align;
        const vpos = s.y + r > this.height - 190 ? 'above' : 'below';
        if (label.dataset.vpos !== vpos) label.dataset.vpos = vpos;
      }
    });
  }

  dispose() {
    gsap.killTweensOf([this.camBase, this.dim, this.pMat.uniforms.uWarp]);
    this.nodes.forEach((n) => {
      gsap.killTweensOf(n.group.position);
      gsap.killTweensOf(n.group.scale);
    });
    super.dispose();
  }
}
