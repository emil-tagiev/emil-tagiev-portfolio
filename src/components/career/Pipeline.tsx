import type { CSSProperties } from 'react';
import { Icon, type IconName } from '../ui/Icon';

const STAGES: { name: string; icon: IconName; note: string }[] = [
  { name: 'Code', icon: 'code', note: 'A change is committed' },
  { name: 'Build', icon: 'box', note: 'Packaged into a container' },
  { name: 'Test', icon: 'check', note: 'Checked automatically' },
  { name: 'Deploy', icon: 'cloud', note: 'Released to the cloud' },
  { name: 'Monitor', icon: 'target', note: 'Watched for problems' },
];

/** The DevOps loop as a continuously running pipeline. */
export function Pipeline() {
  return (
    <div className="pipe" role="img" aria-label="A CI/CD pipeline: code, build, test, deploy, monitor, then back to code.">
      <ol className="pipe-stages" aria-hidden="true">
        {STAGES.map((s, i) => (
          <li key={s.name} className="pipe-stage" style={{ '--i': i } as CSSProperties}>
            <span className="pipe-node">
              <Icon name={s.icon} size={18} />
            </span>
            <b>{s.name}</b>
            <span>{s.note}</span>
          </li>
        ))}
      </ol>
      <div className="pipe-track" aria-hidden="true">
        <span className="pipe-token" />
      </div>
      <div className="pipe-loop" aria-hidden="true">
        <Icon name="infinity" size={16} /> and back to code — on every change
      </div>
    </div>
  );
}
