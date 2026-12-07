import { useState, type CSSProperties } from 'react';
import { stackLayers } from '../../data/about';

/**
 * "Behind the scenes" as a stack of glass layers, from the software people
 * see down to the infrastructure underneath. A data packet travels through
 * the stack; selecting a layer lifts it and explains it.
 */
export function StackLayers() {
  const [active, setActive] = useState(0);
  return (
    <div className="layers">
      <div className="layers-stack" aria-hidden="true">
        {stackLayers.map((l, i) => (
          <div
            key={l.name}
            className={`layer${active === i ? ' is-active' : ''}`}
            style={{ '--i': i } as CSSProperties}
            onPointerEnter={() => setActive(i)}
          >
            <span>{l.name}</span>
          </div>
        ))}
        <span className="layers-packet" />
      </div>
      <ul className="layers-list" role="list">
        {stackLayers.map((l, i) => (
          <li key={l.name}>
            <button type="button" className={active === i ? 'is-active' : undefined} aria-pressed={active === i} onClick={() => setActive(i)} onFocus={() => setActive(i)} onPointerEnter={() => setActive(i)}>
              <b>{l.name}</b>
              <span>{l.note}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
