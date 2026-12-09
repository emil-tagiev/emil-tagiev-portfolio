import type { CSSProperties } from 'react';
import { activities } from '../../data/about';
import { Icon } from '../ui/Icon';
import { RouteLink } from '../ui/primitives';

/**
 * What Emil has done, as a vertical timeline. The cards are joined by the
 * site's dashed, slowly moving connector (the same motif that links the
 * project windows on the home page and the cloud terminal to its node).
 */
export function ActivityTimeline() {
  return (
    <ol className="acts" role="list">
      {activities.map((a, i) => (
        <li key={a.id} className="act" style={{ '--i': i } as CSSProperties}>
          <span className="act-orb" aria-hidden="true">
            <Icon name={a.icon} size={16} />
          </span>
          <div className="act-card">
            <span className="act-where">{a.where}</span>
            <h4 className="act-title">{a.title}</h4>
            <p className="act-text">{a.text}</p>
            <RouteLink route={a.route} variant="ghost" warp icon="arrowRight" className="act-link">
              {a.link}
            </RouteLink>
          </div>
        </li>
      ))}
    </ol>
  );
}
