import { useState } from 'react';
import { youTubeId } from '../../data/projects';
import { Icon } from './Icon';

/**
 * Lightweight YouTube embed ("facade"). It shows a designed poster first and
 * loads the real player only when the visitor presses play, which keeps the
 * page fast.
 */
export function YouTube({ video, title, color, placeholderNote }: { video: string; title: string; color: string; placeholderNote?: string }) {
  const id = youTubeId(video);
  const [playing, setPlaying] = useState(false);
  const [thumbOk, setThumbOk] = useState(true);
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;

  const poster = (
    <>
      <span className="yt-art" aria-hidden="true" />
      {thumbOk && (
        <img
          className="yt-thumb"
          src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setThumbOk(false)}
        />
      )}
      <span className="yt-play" aria-hidden="true">
        <Icon name="play" size={26} />
      </span>
      <span className="yt-caption">
        <span>{title}</span>
        <span className="yt-caption-sub">Play video</span>
      </span>
    </>
  );

  return (
    <figure className="yt" style={{ ['--c' as string]: color }}>
      <div className="yt-frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" className="yt-poster" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
            {poster}
          </button>
        )}
      </div>
      <figcaption className="yt-meta">
        <a href={watchUrl} target="_blank" rel="noopener noreferrer" className="yt-link">
          Watch on YouTube <Icon name="external" size={14} />
        </a>
        {placeholderNote && <span className="yt-note">{placeholderNote}</span>}
      </figcaption>
    </figure>
  );
}
