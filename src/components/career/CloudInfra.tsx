import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cloudTech } from '../../data/career';
import { isTouchDevice, prefersReducedMotion } from '../../lib/hooks';
import { Icon } from '../ui/Icon';
import { CloudTerminal } from './CloudTerminal';

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Stage widths below this show the terminal over the map instead of beside the node. */
const WIDE_MIN = 760;
/** Keep the window below the map's title line (the HUD drawn over the stage's top edge). */
const HUD_CLEAR = 56;

/**
 * Career Goals as an infrastructure map. A glowing cloud sits at the centre;
 * eight technologies float around it at different depths, linked by
 * connections that carry flowing data. Hover shows what each one is; a
 * click opens a terminal window — what it is, what it is used for and why
 * Emil wants to learn it — tethered to the node by an animated connector.
 * Depth layers drift with the cursor.
 */
export function CloudInfra() {
  const stageRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const frozen = useRef(false);
  const settle = useRef<() => void>(() => {});
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 1000, h: 640 });
  const [winH, setWinH] = useState(440);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Parallax: nearer nodes move more with the cursor
  useEffect(() => {
    const el = stageRef.current;
    if (!el || isTouchDevice() || prefersReducedMotion()) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const move = (e: PointerEvent) => {
      if (frozen.current) return;
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    settle.current = leave;
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.setProperty('--px', x.toFixed(4));
      el.style.setProperty('--py', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.0005 ? requestAnimationFrame(tick) : 0;
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
      settle.current = () => {};
    };
  }, []);

  // While a terminal is open the map holds still (parallax eases back to rest),
  // so the connector stays attached to its node.
  useEffect(() => {
    frozen.current = open !== null;
    if (open) settle.current();
  }, [open]);

  const openRef = useRef(open);
  openRef.current = open;
  const close = useCallback((refocus: boolean) => {
    const id = openRef.current;
    setOpen(null);
    if (refocus && id) nodeRefs.current[id]?.focus({ preventScroll: true });
  }, []);

  // Esc closes the terminal and returns focus to its node.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  // Node positions on an ellipse around the cloud
  const nodes = useMemo(() => {
    const narrow = size.w < 640;
    const rx = narrow ? 0.36 : 0.39;
    const ry = narrow ? 0.38 : 0.36;
    return cloudTech.map((t, i) => {
      const a = (i / cloudTech.length) * Math.PI * 2 - Math.PI / 2 + 0.2;
      return { ...t, px: 50 + Math.cos(a) * rx * 100, py: 50 + Math.sin(a) * ry * 100 };
    });
  }, [size.w]);

  const cx = size.w / 2;
  const cy = size.h / 2;
  const sel = cloudTech.find((t) => t.id === open);
  const selNode = nodes.find((n) => n.id === open);

  // Where the terminal goes, and the connector between it and the node
  const term = useMemo(() => {
    if (!selNode) return null;
    const x = (selNode.px / 100) * size.w;
    const y = (selNode.py / 100) * size.h;
    const maxH = size.h - 24;
    const h = Math.min(winH, maxH);

    if (size.w >= WIDE_MIN) {
      // Beside the node, on the side that faces the centre of the map
      const dir = x < size.w / 2 ? 1 : -1;
      const w = Math.min(460, size.w - 32);
      const left = clamp(dir > 0 ? x + 104 : x - 104 - w, 16, size.w - w - 16);
      const top = clamp(y - h / 2, HUD_CLEAR, size.h - h - 12);
      const sx = x + dir * 34;
      const ex = dir > 0 ? left : left + w;
      const ey = clamp(y, top + 32, top + h - 32);
      const k = Math.max(28, Math.abs(ex - sx) * 0.5);
      const link = (ex - sx) * dir > 24 ? { d: `M${sx},${y} C${sx + dir * k},${y} ${ex - dir * k},${ey} ${ex},${ey}`, sx, sy: y, ex, ey } : null;
      return { style: { left, top, width: w, maxHeight: maxH }, from: { x: -dir * 18, y: 0 }, link };
    }

    // Narrow screens: full width, on the half of the map away from the node
    const w = size.w - 24;
    const nodeTop = y < size.h / 2;
    const top = nodeTop ? size.h - h - 12 : 12;
    const ex = clamp(x, 36, size.w - 36);
    const sy = nodeTop ? y + 56 : y - 34;
    const ey = nodeTop ? top : top + h;
    const room = nodeTop ? ey - sy : sy - ey;
    const k = room * 0.5;
    const link = room > 28 ? { d: `M${x},${sy} C${x},${sy + (nodeTop ? k : -k)} ${ex},${ey + (nodeTop ? -k : k)} ${ex},${ey}`, sx: x, sy, ex, ey } : null;
    return { style: { left: 12, top, width: w, maxHeight: maxH }, from: { x: 0, y: nodeTop ? 16 : -16 }, link };
  }, [selNode, size.w, size.h, winH]);

  return (
    <div className="infra">
      <div
        ref={stageRef}
        className={`infra-stage${open ? ' has-open' : ''}`}
        onClick={(e) => e.target === e.currentTarget && close(false)}
      >
        <svg className="infra-svg" width={size.w} height={size.h} aria-hidden="true">
          <defs>
            <linearGradient id="infra-link" x1="0" x2="1">
              <stop offset="0" stopColor="#3cc6ff" stopOpacity="0.05" />
              <stop offset="1" stopColor="#8b7cff" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          {nodes.map((n, i) => {
            const x = (n.px / 100) * size.w;
            const y = (n.py / 100) * size.h;
            const mx = (x + cx) / 2 + (y - cy) * 0.18;
            const my = (y + cy) / 2 - (x - cx) * 0.18;
            const d = `M${cx},${cy} Q${mx},${my} ${x},${y}`;
            const on = hover === n.id || open === n.id;
            return (
              <g key={n.id} className={`infra-link${on ? ' on' : ''}`} style={{ '--i': i } as CSSProperties}>
                <path d={d} className="infra-path" pathLength={100} />
                <path d={d} className="infra-flow" pathLength={100} />
              </g>
            );
          })}
          {/* ring links between neighbours */}
          {nodes.map((n, i) => {
            const m = nodes[(i + 1) % nodes.length];
            return (
              <line
                key={`r${n.id}`}
                x1={(n.px / 100) * size.w}
                y1={(n.py / 100) * size.h}
                x2={(m.px / 100) * size.w}
                y2={(m.py / 100) * size.h}
                className="infra-ring"
              />
            );
          })}
        </svg>

        <div className="infra-cloud" aria-hidden="true">
          <svg viewBox="0 0 200 130">
            <defs>
              <linearGradient id="cloud-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#1b2a55" />
                <stop offset="1" stopColor="#0a0f22" />
              </linearGradient>
              <linearGradient id="cloud-stroke" x1="0" x2="1">
                <stop offset="0" stopColor="#45d0ff" />
                <stop offset="1" stopColor="#9d8cff" />
              </linearGradient>
            </defs>
            <path
              d="M52 112h104a34 34 0 0 0 4-67.8A48 48 0 0 0 69 33a38 38 0 0 0-17 79z"
              fill="url(#cloud-fill)"
              stroke="url(#cloud-stroke)"
              strokeWidth="2.2"
            />
            <path d="M70 80h60M70 92h40" stroke="#6fb6ff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
            <circle cx="140" cy="86" r="4" fill="#3ddc97" className="infra-status" />
          </svg>
          <span>Cloud</span>
        </div>

        {nodes.map((n, i) => {
          const on = hover === n.id || open === n.id;
          return (
            <button
              key={n.id}
              ref={(el) => {
                nodeRefs.current[n.id] = el;
              }}
              type="button"
              className={`infra-node${on ? ' on' : ''}${open === n.id ? ' is-open' : ''}`}
              style={{ left: `${n.px}%`, top: `${n.py}%`, '--z': n.z, '--i': i } as CSSProperties}
              onPointerEnter={() => setHover(n.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover(null)}
              onClick={() => setOpen(open === n.id ? null : n.id)}
              aria-expanded={open === n.id}
              aria-controls={open === n.id ? 'infra-terminal' : undefined}
              aria-label={`${n.name}: open in the terminal`}
            >
              <span className="infra-orb" aria-hidden="true">
                <Icon name={n.group === 'Cloud platform' ? 'cloud' : n.group === 'Containers' ? 'box' : n.id === 'cicd' ? 'infinity' : 'code'} size={18} />
              </span>
              <span className="infra-name">{n.name}</span>
              <span className="infra-tip" role="tooltip">
                {n.what}
              </span>
            </button>
          );
        })}

        {/* Animated connector between the selected node and its terminal */}
        <svg className="infra-chain" width={size.w} height={size.h} aria-hidden="true">
          <AnimatePresence>
            {term?.link && (
              <motion.g
                key={`${open}-${Math.round(term.link.ex)}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, delay: reduced ? 0 : 0.18 }}
              >
                <path d={term.link.d} className="infra-chain-glow" />
                <path d={term.link.d} className="infra-chain-path" />
                {!reduced && (
                  <circle r="2.6" className="infra-chain-packet">
                    <animateMotion dur="1.8s" repeatCount="indefinite" path={term.link.d} />
                  </circle>
                )}
                <circle cx={term.link.sx} cy={term.link.sy} r="3.5" className="infra-chain-dot" />
                <circle cx={term.link.ex} cy={term.link.ey} r="4" className="infra-chain-socket" />
              </motion.g>
            )}
          </AnimatePresence>
        </svg>

        <AnimatePresence mode="wait">
          {sel && term && (
            <CloudTerminal
              key={sel.id}
              tech={sel}
              style={term.style}
              from={term.from}
              onHeight={setWinH}
              onClose={() => close(true)}
            />
          )}
        </AnimatePresence>
      </div>

      <div id="infra-panel" className="infra-panel" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={sel ? 'open' : 'hint'}
            className="infra-hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Icon name={sel ? 'terminal' : 'target'} size={16} />
            {sel
              ? `${sel.name} is open in the terminal. Close it with × or Esc to return to the map.`
              : 'Select a technology to open it in a terminal. These are things I’m learning, not skills I claim.'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
