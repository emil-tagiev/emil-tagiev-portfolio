import { AnimatePresence, motion } from 'framer-motion';
import { useNav, WARP_TIMING } from '../../lib/navigation';

/**
 * Cinematic page transition: a disc of light grows from the clicked point
 * until it fills the screen, the page changes underneath, then it dissolves.
 */
export function WarpOverlay() {
  const { warp } = useNav();
  return (
    <AnimatePresence>
      {warp && (
        <motion.div
          key={warp.id}
          className="warp"
          aria-hidden="true"
          initial={{ clipPath: `circle(0px at ${warp.x}px ${warp.y}px)`, opacity: 1 }}
          animate={
            warp.phase === 'in'
              ? { clipPath: `circle(150vmax at ${warp.x}px ${warp.y}px)`, opacity: 1 }
              : { clipPath: `circle(150vmax at ${warp.x}px ${warp.y}px)`, opacity: 0 }
          }
          exit={{ opacity: 0 }}
          transition={{
            clipPath: { duration: WARP_TIMING.in / 1000, ease: [0.7, 0, 0.2, 1] },
            opacity: { duration: WARP_TIMING.out / 1000, ease: [0.4, 0, 0.2, 1] },
          }}
          style={{ ['--warp' as string]: warp.color, ['--wx' as string]: `${warp.x}px`, ['--wy' as string]: `${warp.y}px` }}
        >
          <div className="warp-streaks" />
          <div className="warp-core" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
