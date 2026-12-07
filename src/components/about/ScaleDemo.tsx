import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const SERVER_CAPACITY = 4;
const INSTANCE_CAPACITY = 4;
/** Autoscaling adds an instance before any one passes this share of its capacity. */
const TARGET = 0.7;

/**
 * Why cloud? Drag the traffic slider: one physical server overloads, while
 * cloud infrastructure adds instances to share the load. A simplified model
 * of the idea that drew Emil to cloud engineering.
 */
export function ScaleDemo() {
  const [traffic, setTraffic] = useState(3);
  const id = useId();
  const serverLoad = Math.min(1, traffic / SERVER_CAPACITY);
  const overloaded = traffic > SERVER_CAPACITY;
  const instances = Math.max(1, Math.ceil(traffic / (INSTANCE_CAPACITY * TARGET)));
  const perInstance = traffic / instances / INSTANCE_CAPACITY;

  return (
    <div className="scale">
      <label className="scale-slider" htmlFor={id}>
        <span>
          Visitors: <b>{traffic * 250}</b> per minute
        </span>
        <input id={id} type="range" min={1} max={12} value={traffic} onChange={(e) => setTraffic(Number(e.target.value))} />
      </label>
      <div className="scale-cols">
        <div className={`scale-col${overloaded ? ' is-bad' : ''}`}>
          <h4>One physical server</h4>
          <div className="scale-boxes">
            <div className="scale-box">
              <span className="scale-bar" style={{ width: `${serverLoad * 100}%` }} />
            </div>
          </div>
          <p>{overloaded ? 'Overloaded — requests start to fail.' : `${Math.round(serverLoad * 100)}% busy`}</p>
        </div>
        <div className="scale-col is-cloud">
          <h4>Cloud infrastructure</h4>
          <div className="scale-boxes">
            <AnimatePresence initial={false}>
              {Array.from({ length: instances }, (_, i) => (
                <motion.div
                  key={i}
                  className="scale-box"
                  initial={{ opacity: 0, scale: 0.6, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="scale-bar" style={{ width: `${perInstance * 100}%` }} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <p>
            {instances} {instances === 1 ? 'instance' : 'instances'}, {Math.round(perInstance * 100)}% busy each
          </p>
        </div>
      </div>
      <p className="scale-note faint">Simplified illustration.</p>
    </div>
  );
}
