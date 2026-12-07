import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { neuralNodes } from '../../data/about';

interface P {
  x: number;
  y: number;
}

/** Layers of the drawing. Labelled nodes come from data; small ones are hidden units. */
const LAYERS: (string | null)[][] = [
  ['education', 'technology', 'reading'],
  [null, null, null, null],
  ['programming', 'languages'],
  ['ai', 'ml'],
];

/**
 * About Me as a neural network: every node is part of Emil's background.
 * Selecting a node lights up its connections and reveals its story.
 */
export function NeuralNetwork() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [vertical, setVertical] = useState(false);
  const [active, setActive] = useState('education');

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setVertical(e.contentRect.width < 620));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { nodes, edges } = useMemo(() => {
    const pos: { key: string; id: string | null; layer: number; p: P }[] = [];
    LAYERS.forEach((layer, li) => {
      layer.forEach((id, ni) => {
        const along = (li + 0.5) / LAYERS.length;
        const across = (ni + 1) / (layer.length + 1);
        const p = vertical ? { x: across * 100, y: 6 + along * 88 } : { x: 4 + along * 92, y: across * 100 };
        pos.push({ key: `${li}-${ni}`, id, layer: li, p });
      });
    });
    const e: { a: (typeof pos)[number]; b: (typeof pos)[number]; seed: number }[] = [];
    let s = 1;
    for (let li = 0; li < LAYERS.length - 1; li++) {
      const from = pos.filter((n) => n.layer === li);
      const to = pos.filter((n) => n.layer === li + 1);
      from.forEach((a) => to.forEach((b) => e.push({ a, b, seed: (s = (s * 9301 + 49297) % 233280) / 233280 })));
    }
    return { nodes: pos, edges: e };
  }, [vertical]);

  // Which nodes are "reachable" from the active one (for highlighting a path through the net)
  const lit = useMemo(() => {
    const start = nodes.find((n) => n.id === active);
    if (!start) return new Set<string>();
    const set = new Set<string>([start.key]);
    edges.forEach(({ a, b }) => {
      if (a.key === start.key) set.add(b.key);
      if (b.key === start.key) set.add(a.key);
    });
    return set;
  }, [active, nodes, edges]);

  const info = neuralNodes.find((n) => n.id === active)!;
  const connected = nodes
    .filter((n) => n.id && n.id !== active)
    .filter((n) => {
      const start = nodes.find((x) => x.id === active)!;
      return Math.abs(n.layer - start.layer) <= 2 && n.layer !== start.layer;
    })
    .map((n) => neuralNodes.find((x) => x.id === n.id)!.label);

  return (
    <div className={`nn${vertical ? ' nn-v' : ''}`}>
      <div ref={wrapRef} className="nn-stage">
        <svg className="nn-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map(({ a, b, seed }, i) => {
            const on = lit.has(a.key) && lit.has(b.key) && (a.id === active || b.id === active);
            return (
              <g key={i}>
                <line x1={a.p.x} y1={a.p.y} x2={b.p.x} y2={b.p.y} className={`nn-edge${on ? ' on' : ''}`} vectorEffect="non-scaling-stroke" />
                <line
                  x1={a.p.x}
                  y1={a.p.y}
                  x2={b.p.x}
                  y2={b.p.y}
                  className={`nn-pulse${on ? ' on' : ''}`}
                  vectorEffect="non-scaling-stroke"
                  pathLength={100}
                  style={{ animationDelay: `${-seed * 6}s`, animationDuration: `${on ? 1.6 : 3.5 + seed * 3}s` } as CSSProperties}
                />
              </g>
            );
          })}
        </svg>
        {nodes.map((n) => {
          const style = { left: `${n.p.x}%`, top: `${n.p.y}%` } as CSSProperties;
          if (!n.id) return <span key={n.key} className={`nn-hidden${lit.has(n.key) ? ' on' : ''}`} style={style} aria-hidden="true" />;
          const data = neuralNodes.find((x) => x.id === n.id)!;
          const isActive = n.id === active;
          return (
            <button
              key={n.key}
              type="button"
              className={`nn-node${isActive ? ' is-active' : ''}${lit.has(n.key) ? ' on' : ''}`}
              style={style}
              aria-pressed={isActive}
              onClick={() => setActive(n.id!)}
              onMouseEnter={() => setActive(n.id!)}
            >
              <span className="nn-dot" aria-hidden="true" />
              <span className="nn-label">{data.label}</span>
            </button>
          );
        })}
      </div>

      <div className="nn-info" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="nn-info-kicker">Node selected</span>
            <h3>{info.label}</h3>
            <p>{info.text}</p>
            {connected.length > 0 && (
              <p className="nn-links">
                Connected to: <span>{connected.join(', ')}</span>
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
