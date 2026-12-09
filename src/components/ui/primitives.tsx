import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { useMagnetic } from '../../lib/hooks';
import { useNav } from '../../lib/navigation';
import { hrefFor, type Route } from '../../lib/router';

/** Corner crosshairs on the frame lines. */
export function Crosses({ top = false, bottom = true }: { top?: boolean; bottom?: boolean }) {
  return (
    <>
      {top && <span className="x tl" aria-hidden="true" />}
      {top && <span className="x tr" aria-hidden="true" />}
      {bottom && <span className="x bl" aria-hidden="true" />}
      {bottom && <span className="x br" aria-hidden="true" />}
    </>
  );
}

/** Small pill used above headings — the video's "Scale" chip. */
export function Badge({ icon, children, live = false }: { icon?: IconName; children: ReactNode; live?: boolean }) {
  return (
    <span className="badge">
      {live ? <span className="live-dot" aria-hidden="true" /> : icon ? <Icon name={icon} size={15} /> : null}
      <span>{children}</span>
    </span>
  );
}

type Variant = 'primary' | 'glass' | 'ghost';

interface RouteButtonProps {
  route: Route;
  children: ReactNode;
  variant?: Variant;
  icon?: IconName;
  /** Use the cinematic warp transition from the click point. */
  warp?: boolean;
  color?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A link to another page of the site. It is a real <a href> (so it works
 * with middle-click and keyboard) that runs the animated transition.
 */
export function RouteLink({ route, children, variant = 'ghost', icon = 'chevronRight', warp = false, color, className = '', style }: RouteButtonProps) {
  const { navigate } = useNav();
  const ref = useMagnetic<HTMLAnchorElement>(variant === 'ghost' ? 0.18 : 0.3);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    const origin = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    navigate(route, warp ? { origin, color } : undefined);
  };
  return (
    <a
      ref={ref}
      href={hrefFor(route)}
      onClick={onClick}
      className={`btn btn-${variant} ${className}`}
      // The button glows in the colour of the page it leads to.
      style={color ? ({ '--btn-tint': color, ...style } as CSSProperties) : style}
    >
      <span className="btn-label">{children}</span>
      {icon && <Icon name={icon} size={variant === 'ghost' ? 15 : 17} className="btn-icon" />}
    </a>
  );
}

/** External or mailto link styled as a button. */
export function ExternalButton({
  href,
  children,
  variant = 'glass',
  icon = 'arrowUpRight',
  className = '',
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  icon?: IconName;
  className?: string;
}) {
  const ref = useMagnetic<HTMLAnchorElement>(0.25);
  const external = href.startsWith('http');
  return (
    <a
      ref={ref}
      href={href}
      className={`btn btn-${variant} ${className}`}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <span className="btn-label">{children}</span>
      {icon && <Icon name={icon} size={16} className="btn-icon" />}
    </a>
  );
}

/** macOS-style window chrome for terminal / code mock-ups. */
export function WindowFrame({
  title,
  titleId,
  actions,
  children,
  className = '',
}: {
  title?: string;
  titleId?: string;
  /** Buttons shown at the right end of the title bar (e.g. Close). */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`window ${className}`}>
      <div className="window-bar">
        <span className="dot r" />
        <span className="dot y" />
        <span className="dot g" />
        {title && (
          <span className="window-title" id={titleId}>
            {title}
          </span>
        )}
        {actions && <span className="window-actions">{actions}</span>}
      </div>
      <div className="window-body">{children}</div>
    </div>
  );
}

/** Caption under a feature panel: icon + small kicker + sentence. */
export function Caption({ icon, kicker, children }: { icon: IconName; kicker: string; children: ReactNode }) {
  return (
    <div className="caption" data-reveal>
      <span className="caption-kicker">
        <Icon name={icon} />
        {kicker}
      </span>
      <p>{children}</p>
    </div>
  );
}

export function Chips({ items }: { items: string[] }) {
  return (
    <ul className="chips" role="list">
      {items.map((t) => (
        <li key={t} className="chip">
          {t}
        </li>
      ))}
    </ul>
  );
}
