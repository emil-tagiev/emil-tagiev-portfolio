import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cloudTech } from '../../data/career';
import { isTouchDevice, prefersReducedMotion } from '../../lib/hooks';
import { Icon } from '../ui/Icon';

/**
 * Career Goals as an infrastructure map. A glowing cloud sits at the centre;
 * eight technologies float around it at different depths, linked by
 * connections that carry flowing data. Hover shows what each one is; a
 * click opens why it interests Emil. Depth layers drift with the cursor.
 */
export function CloudInfra() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 1000, h: 640 });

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
    };
  }, []);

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

  return (
    <div className="infra">
      <div ref={stageRef} className="infra-stage" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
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
              type="button"
              className={`infra-node${on ? ' on' : ''}${open === n.id ? ' is-open' : ''}`}
              style={{ left: `${n.px}%`, top: `${n.py}%`, '--z': n.z, '--i': i } as CSSProperties}
              onPointerEnter={() => setHover(n.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover(null)}
              onClick={() => setOpen(open === n.id ? null : n.id)}
              aria-expanded={open === n.id}
              aria-controls="infra-panel"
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
      </div>

      <div id="infra-panel" className="infra-panel" aria-live="polite">
        <AnimatePresence mode="wait">
          {sel ? (
            <motion.div
              key={sel.id}
              className="infra-card"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="infra-card-head">
                <span className="infra-card-group">{sel.group}</span>
                <button type="button" className="icon-btn" onClick={() => setOpen(null)} aria-label="Close">
                  <Icon name="close" size={16} />
                </button>
              </div>
              <h3>{sel.name}</h3>
              <p className="muted">{sel.what}</p>
              <p className="infra-why">
                <b>Why it interests me.</b> {sel.why}
              </p>
            </motion.div>
          ) : (
            <motion.p key="hint" className="infra-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Icon name="target" size={16} /> Select a technology to see why it interests me. These are things I’m learning, not skills I claim.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
