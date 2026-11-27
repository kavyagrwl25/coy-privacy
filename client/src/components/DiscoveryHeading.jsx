import { motion, useReducedMotion } from "motion/react";
import Icon from "./Icon.jsx";

export default function DiscoveryHeading() {
  const reducedMotion = useReducedMotion();
  const reveal = (delay = 0) => ({
    initial: reducedMotion ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: reducedMotion ? 0 : 0.45,
      delay: reducedMotion ? 0 : delay,
    },
  });

  return (
    <section className="discovery-heading" aria-labelledby="page-title">
      <motion.span className="eyebrow" {...reveal()}>
        <span className="tiny-spark" aria-hidden="true">
          ✳
        </span>{" "}
        A little curiosity.
      </motion.span>
      <h1 id="page-title">
        <motion.span className="heading-line" {...reveal(0.06)}>
          Discover
        </motion.span>
        <motion.span className="pink-word" {...reveal(0.13)}>
          someone new.
          <svg
            viewBox="0 0 320 16"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <motion.path
              d="M3 12Q150-6 317 8M9 15Q150 5 300 13"
              initial={reducedMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: reducedMotion ? 0 : 0.5,
                delay: reducedMotion ? 0 : 0.28,
              }}
            />
          </svg>
        </motion.span>
      </h1>
      <motion.p className="intro-copy" {...reveal(0.2)}>
        Take your time. See who makes you curious.
      </motion.p>
      <motion.div
        className="little-note"
        aria-hidden="true"
        {...reveal(0.3)}
        animate={{ opacity: 1, y: 0, rotate: -8 }}
      >
        <svg viewBox="0 0 85 65">
          <path d="M4 7c38-8 13 43 54 36m-13-9 16 9-15 12" />
        </svg>
        <span>go on, say hello.</span>
        <Icon name="heart" size={19} />
      </motion.div>
      <motion.div className="desktop-note" {...reveal(0.36)}>
        <span className="note-spark" aria-hidden="true">
          ✳
        </span>
        <p>
          A good connection starts
          <br />
          with a little curiosity.
        </p>
      </motion.div>
    </section>
  );
}
