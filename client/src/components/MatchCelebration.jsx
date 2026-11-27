import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import Icon from "./Icon.jsx";

export default function MatchCelebration({ profile, onClose }) {
  const dialog = useRef(null);
  const continueButton = useRef(null);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const previousFocus = document.activeElement;
    dialog.current.showModal();
    continueButton.current.focus();
    return () => {
      if (previousFocus?.isConnected) previousFocus.focus();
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
        initial={reducedMotion ? false : { scale: 0.9, rotate: -6, opacity: 0 }}
        animate={{ scale: 1, rotate: -2, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
      >
        <span className="match-eyebrow">Okay, we see the chemistry.</span>
        <h2 id="match-title">
          It’s a<br />
          match!
        </h2>
        <div className="match-avatars">
          <motion.div
            className="demo-avatar"
            initial={reducedMotion ? false : { x: -35 }}
            animate={{ x: 0 }}
            transition={{ delay: 0.12, type: "spring", damping: 18 }}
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
            initial={reducedMotion ? false : { x: 35 }}
            animate={{ x: 0 }}
            transition={{ delay: 0.12, type: "spring", damping: 18 }}
          />
          <motion.span
            className="match-heart"
            initial={reducedMotion ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              delay: 0.3,
              type: "spring",
              stiffness: 450,
              damping: 13,
            }}
          >
            <Icon name="heart" size={27} />
          </motion.span>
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
