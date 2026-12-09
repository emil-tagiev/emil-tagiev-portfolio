import { useEffect, useRef, useState } from 'react';

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
/** Show the video anyway if the player never reports that it is playing. */
const FALLBACK_MS = 3000;

type PlayerMessage = { event?: string; info?: unknown };

function parse(data: unknown): PlayerMessage | null {
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }
  return data && typeof data === 'object' ? (data as PlayerMessage) : null;
}

/**
 * A muted, chrome-less YouTube preview, like the ones YouTube plays when you
 * hover a video. It exists only while `active`, so nothing loads until the
 * visitor shows interest, and leaving stops it. Through YouTube's postMessage
 * interface (the one its official IFrame API uses) it learns when the video
 * is really playing, so the poster photo stays until then, and how far it has
 * got, for the progress line.
 */
export function VideoPreview({ id, title, start = 0, active }: { id: string; title: string; start?: number; active: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const heard = useRef(false);
  const timers = useRef<{ hello?: number; fallback?: number }>({});
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    heard.current = false;
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const msg = parse(e.data);
      if (!msg) return;
      heard.current = true;
      window.clearInterval(timers.current.hello);
      const info = msg.info as { playerState?: number; currentTime?: number; duration?: number } | number | undefined;
      const state = typeof info === 'number' && msg.event === 'onStateChange' ? info : typeof info === 'object' ? info?.playerState : undefined;
      if (state === 1) setPlaying(true);
      if (typeof info === 'object' && info && typeof info.currentTime === 'number' && typeof info.duration === 'number' && info.duration > 0) {
        setProgress(Math.min(1, info.currentTime / info.duration));
      }
    };
    window.addEventListener('message', onMessage);
    const t = timers.current;
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(t.hello);
      window.clearTimeout(t.fallback);
      setPlaying(false);
      setProgress(null);
    };
  }, [active]);

  // Ask the player to report its state, as the IFrame API does, until it answers.
  const onLoad = () => {
    let tries = 0;
    const hello = () => {
      if (heard.current || tries++ > 16) return window.clearInterval(timers.current.hello);
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id, channel: 'widget' }), PLAYER_ORIGIN);
    };
    hello();
    timers.current.hello = window.setInterval(hello, 250);
    timers.current.fallback = window.setTimeout(() => setPlaying(true), FALLBACK_MS);
  };

  if (!active) return null;

  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    controls: '0',
    playsinline: '1',
    loop: '1',
    playlist: id,
    rel: '0',
    modestbranding: '1',
    iv_load_policy: '3',
    disablekb: '1',
    fs: '0',
    enablejsapi: '1',
    origin: window.location.origin,
    start: String(start),
  });

  return (
    <span className={`vprev${playing ? ' is-playing' : ''}`} aria-hidden="true">
      <iframe
        ref={frame}
        src={`${PLAYER_ORIGIN}/embed/${id}?${params}`}
        title={`Preview: ${title}`}
        tabIndex={-1}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={onLoad}
      />
      <span className="vprev-badge">
        <span className="vprev-dot" />
        Preview
      </span>
      {progress !== null && <span className="vprev-bar" style={{ transform: `scaleX(${progress})` }} />}
    </span>
  );
}
