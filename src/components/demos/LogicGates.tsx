import { useState } from 'react';

type Gate = 'NOT' | 'AND' | 'OR';
const evaluate = (g: Gate, a: number, b: number) => (g === 'NOT' ? 1 - a : g === 'AND' ? a & b : a | b);

function GateSymbol({ gate, on }: { gate: Gate; on: boolean }) {
  const stroke = on ? 'var(--cyan)' : 'var(--line-3)';
  return (
    <svg viewBox="0 0 120 60" className="gate-svg" aria-hidden="true">
      {gate === 'NOT' && (
        <>
          <path d="M0 30h30" stroke={stroke} />
          <path d="M30 12v36l38-18z" fill="rgba(255,255,255,.03)" stroke={stroke} />
          <circle cx="73" cy="30" r="5" fill="none" stroke={stroke} />
          <path d="M78 30h42" stroke={stroke} />
        </>
      )}
      {gate === 'AND' && (
        <>
          <path d="M0 20h32M0 40h32" stroke={stroke} />
          <path d="M32 10h22a20 20 0 0 1 0 40H32z" fill="rgba(255,255,255,.03)" stroke={stroke} />
          <path d="M74 30h46" stroke={stroke} />
        </>
      )}
      {gate === 'OR' && (
        <>
          <path d="M0 20h36M0 40h36" stroke={stroke} />
          <path d="M28 10c14 0 34 4 46 20-12 16-32 20-46 20 8-12 8-28 0-40z" fill="rgba(255,255,255,.03)" stroke={stroke} />
          <path d="M74 30h46" stroke={stroke} />
        </>
      )}
    </svg>
  );
}

/**
 * Interactive version of Project 01: flip inputs A and B and watch the
 * NOT, AND and OR outputs respond — what the breadboard circuits did with
 * pushbuttons and LEDs.
 */
export function LogicGates({ compact = false }: { compact?: boolean }) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  const gates: Gate[] = ['NOT', 'AND', 'OR'];

  return (
    <div className={`gates${compact ? ' gates-compact' : ''}`}>
      <div className="gates-inputs" role="group" aria-label="Inputs">
        {[
          ['A', a, setA] as const,
          ['B', b, setB] as const,
        ].map(([name, val, set]) => (
          <button
            key={name}
            type="button"
            className={`switch${val ? ' on' : ''}`}
            role="switch"
            aria-checked={val === 1}
            aria-label={`Input ${name}`}
            onClick={() => set(val ? 0 : 1)}
          >
            <span className="switch-name">{name}</span>
            <span className="switch-track">
              <span className="switch-knob" />
            </span>
            <span className="switch-val">{val}</span>
          </button>
        ))}
      </div>
      <ul className="gates-list" role="list">
        {gates.map((g) => {
          const out = evaluate(g, a, b);
          return (
            <li key={g} className={`gate-row${out ? ' on' : ''}`}>
              <span className="gate-name">{g}</span>
              <span className="gate-expr">{g === 'NOT' ? 'NOT A' : `A ${g} B`}</span>
              <GateSymbol gate={g} on={out === 1} />
              <span className="led" aria-hidden="true" />
              <span className="sr-only">
                {g} output is {out}
              </span>
              <span className="gate-out" aria-hidden="true">
                {out}
              </span>
            </li>
          );
        })}
      </ul>
      {!compact && (
        <table className="truth">
          <caption className="sr-only">Truth table</caption>
          <thead>
            <tr>
              <th>A</th>
              <th>B</th>
              <th>NOT A</th>
              <th>A AND B</th>
              <th>A OR B</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1].flatMap((x) =>
              [0, 1].map((y) => (
                <tr key={`${x}${y}`} className={x === a && y === b ? 'is-current' : undefined}>
                  <td>{x}</td>
                  <td>{y}</td>
                  <td>{1 - x}</td>
                  <td>{x & y}</td>
                  <td>{x | y}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
