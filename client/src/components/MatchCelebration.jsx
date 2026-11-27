import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import Icon from "./Icon.jsx";

// Fixed paths keep the one-shot burst predictable and easy to tune.
const confettiPaths = [
  [-162, -170, -28],
  [138, -178, 36],
  [-112, -224, 48],
  [86, -232, -40],
  [-185, -88, 65],
  [178, -103, -55],
  [-148, 30, -32],
  [157, 18, 52],
  [-77, -195, -60],
  [43, -204, 42],
  [-181, -15, 25],
  [191, -27, -30],
  [-105, 73, 55],
  [110, 67, -45],
];
const confettiColors = ["var(--yellow)", "var(--mint)", "var(--white)"];

export default function MatchCelebration({ profile, onClose }) {
  const dialog = useRef(null);
  const continueButton = useRef(null);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    if (!element.open) element.showModal();
    continueButton.current.focus({ preventScroll: true });
    return () => {
      element.close();
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      className="match-dialog"
      ref={dialog}
      aria-labelledby="match-title"
      aria-describedby="match-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <motion.div
        className="celebration-panel"
        initial={
          reducedMotion ? false : { scale: 0.86, rotate: -7, y: 24, opacity: 0 }
        }
        animate={{ scale: 1, rotate: -2, y: 0, opacity: 1 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 300, damping: 22 }
        }
      >
        {!reducedMotion && (
          <div className="match-confetti" aria-hidden="true">
            {confettiPaths.map(([x, y, rotation], index) => (
              <motion.span
                key={index}
                className="match-confetti-piece"
                style={{ color: confettiColors[index % confettiColors.length] }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                animate={{
                  x: [0, x * 0.7, x],
                  y: [0, y, y + 35],
                  scale: [0, 1, 0.65],
                  opacity: [0, 1, 0],
                  rotate: [0, rotation],
                }}
                transition={{
                  duration: 0.95,
                  delay: 0.25 + (index % 3) * 0.045,
                  ease: "easeOut",
                }}
              >
                <Icon
                  name={index % 3 === 0 ? "heart" : "spark"}
                  size={index % 2 ? 17 : 22}
                />
              </motion.span>
            ))}
          </div>
        )}
        <span className="match-eyebrow">Okay, we see the chemistry.</span>
        <h2 id="match-title">
          <motion.span
            className="match-title-line"
            initial={reducedMotion ? false : { y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: reducedMotion ? 0 : 0.3,
              delay: reducedMotion ? 0 : 0.08,
            }}
          >
            It’s a
          </motion.span>
          <br />
          <motion.span
            className="match-title-line"
            initial={reducedMotion ? false : { y: 18, scale: 0.9, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { delay: 0.16, type: "spring", stiffness: 350, damping: 20 }
            }
          >
            match!
          </motion.span>
        </h2>
        <div className="match-avatars">
          <motion.div
            className="demo-avatar"
            initial={
              reducedMotion ? false : { x: -44, rotate: -19, scale: 0.88 }
            }
            animate={{ x: 0, rotate: -9, scale: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { delay: 0.12, type: "spring", stiffness: 260, damping: 19 }
            }
          >
            <svg
              viewBox="0 0 120 120"
              role="img"
              aria-label="You, the demo user"
            >
              <rect width="120" height="120" fill="#C7EBDD" />
              <path d="M18 120c0-38 84-38 84 0" fill="#6C65AB" />
              <path d="M36 54c-4-39 51-39 48 0v24H36" fill="#17141F" />
              <ellipse cx="60" cy="57" rx="22" ry="28" fill="#F3BC90" />
              <path
                d="M36 47c0-27 46-33 48 1-18-2-23-15-23-15s-7 13-25 14"
                fill="#17141F"
              />
              <path
                d="M53 69q7 8 14 0"
                fill="none"
                stroke="#17141F"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="51" cy="55" r="2" />
              <circle cx="69" cy="55" r="2" />
            </svg>
            <span>You</span>
          </motion.div>
          <motion.img
            src={profile.photo}
            alt={profile.name}
            initial={reducedMotion ? false : { x: 44, rotate: 17, scale: 0.88 }}
            animate={{ x: 0, rotate: 7, scale: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { delay: 0.12, type: "spring", stiffness: 260, damping: 19 }
            }
          />
          <span className="match-heart-position">
            <motion.span
              className="match-heart"
              initial={reducedMotion ? false : { scale: 0, rotate: -25 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { delay: 0.3, type: "spring", stiffness: 450, damping: 13 }
              }
            >
              <Icon name="heart" size={27} />
            </motion.span>
          </span>
        </div>
        <p id="match-description">
          You and <strong>{profile.name}</strong> liked each other.
          <br />
          Some things just click.
        </p>
        <button
          ref={continueButton}
          className="pill-button celebrate-button"
          onClick={onClose}
        >
          Keep discovering
        </button>
        <span className="match-footnote">Find them anytime in Matches.</span>
      </motion.div>
    </dialog>
  );
}
