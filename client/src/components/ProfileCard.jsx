import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import Icon from "./Icon.jsx";

export default function ProfileCard({
  profile,
  onDecision,
  onBusy,
  focusDecision,
}) {
  const x = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const rotate = useTransform(x, [-250, 0, 250], [-12, 0, 12]);
  const likeOpacity = useTransform(x, [20, 110], [0, 1]);
  const passOpacity = useTransform(x, [-110, -20], [1, 0]);
  // The stack opens up with the swipe, then settles as the next card arrives.
  const stackScale = useTransform(x, [-180, 0, 180], [1.015, 0.985, 1.015]);
  const stackRotate = useTransform(x, [-180, 0, 180], [-2, 2.5, 6]);
  const farRotate = useTransform(x, [-180, 0, 180], [2, -3, -6]);
  const [busy, setBusy] = useState(false);
  const [failedDecision, setFailedDecision] = useState(null);
  const lock = useRef(false);
  const actionRefs = useRef({});

  useEffect(() => {
    if (focusDecision)
      actionRefs.current[focusDecision]?.focus({ preventScroll: true });
  }, [focusDecision]);

  async function decide(decision) {
    // The ref closes the same-frame gap before React renders disabled buttons.
    if (lock.current) return;
    const restoreFocus = Object.values(actionRefs.current).includes(
      document.activeElement,
    );
    lock.current = true;
    setBusy(true);
    setFailedDecision(null);
    onBusy(true);
    const direction = decision === "like" ? 1 : -1;
    try {
      await animate(x, direction * Math.max(window.innerWidth, 700), {
        duration: reducedMotion ? 0 : 0.3,
        ease: [0.32, 0, 0.67, 0],
      });
      await onDecision(profile, decision, restoreFocus);
      onBusy(false);
    } catch {
      x.set(0);
      setFailedDecision(decision);
      lock.current = false;
      setBusy(false);
    }
  }

  function finishDrag(_, info) {
    if (lock.current) return;
    const distance = info.offset.x;
    const deliberateFlick =
      Math.abs(distance) > 45 && Math.abs(info.velocity.x) > 650;
    if (Math.abs(distance) > 105 || deliberateFlick) {
      decide(distance > 0 ? "like" : "pass");
    } else {
      if (reducedMotion) x.set(0);
      else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
    }
  }

  return (
    <div className="card-and-actions">
      <div className="card-stage">
        <motion.div
          className="card-back card-back-far"
          style={
            reducedMotion ? undefined : { scale: stackScale, rotate: farRotate }
          }
          aria-hidden="true"
        />
        <motion.div
          className="card-back"
          style={
            reducedMotion
              ? undefined
              : { scale: stackScale, rotate: stackRotate }
          }
          aria-hidden="true"
        />
        <motion.article
          className="profile-card"
          aria-label={`${profile.name}, ${profile.age}`}
          style={{ x, rotate: reducedMotion ? 0 : rotate }}
          initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 270, damping: 25 }}
          drag={busy || failedDecision ? false : "x"}
          dragMomentum={false}
          onDragEnd={finishDrag}
        >
          <div className="portrait-wrap">
            <img
              className="portrait"
              src={profile.photo}
              alt={`Portrait of ${profile.name}`}
              draggable="false"
              fetchPriority="high"
            />
            <motion.span
              className="portrait-sticker"
              initial={
                reducedMotion ? false : { opacity: 0, scale: 0.8, rotate: -12 }
              }
              animate={{ opacity: 1, scale: 1, rotate: -4 }}
              transition={{
                type: "spring",
                stiffness: 350,
                damping: 19,
                delay: reducedMotion ? 0 : 0.16,
              }}
            >
              <Icon name="spark" size={14} /> A little hello?
            </motion.span>
            <motion.span
              className="swipe-stamp like-stamp"
              style={{ opacity: likeOpacity }}
              aria-hidden="true"
            >
              LIKE
            </motion.span>
            <motion.span
              className="swipe-stamp pass-stamp"
              style={{ opacity: passOpacity }}
              aria-hidden="true"
            >
              PASS
            </motion.span>
            <motion.div
              className="portrait-name"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.3,
                delay: reducedMotion ? 0 : 0.08,
              }}
            >
              <h2>
                {profile.name}
                <span>, {profile.age}</span>
              </h2>
              <p>
                <Icon name="location" size={16} />
                {profile.location}
              </p>
            </motion.div>
          </div>
          <div className="profile-details">
            <p className="bio">{profile.bio}</p>
            <ul className="interest-list" aria-label="Interests">
              {profile.interests.map((interest, index) => (
                <motion.li
                  key={interest}
                  initial={
                    reducedMotion ? false : { opacity: 0, y: 6, scale: 0.94 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.25,
                    delay: reducedMotion ? 0 : 0.12 + index * 0.045,
                  }}
                >
                  {interest}
                </motion.li>
              ))}
            </ul>
          </div>
        </motion.article>
      </div>
      <div className="decision-actions" aria-label="Profile actions">
        <button
          ref={(element) => {
            actionRefs.current.pass = element;
          }}
          className="pill-button pass-button"
          aria-label={`Pass on ${profile.name}`}
          disabled={busy || !!failedDecision}
          onClick={() => decide("pass")}
        >
          <span className="action-symbol">
            <Icon name="close" size={22} />
          </span>{" "}
          Pass
        </button>
        <button
          ref={(element) => {
            actionRefs.current.like = element;
          }}
          className="pill-button like-button"
          aria-label={`Like ${profile.name}`}
          disabled={busy || !!failedDecision}
          onClick={() => decide("like")}
        >
          <span className="action-symbol">
            <Icon name="heart" size={22} />
          </span>{" "}
          Like
        </button>
      </div>
      {failedDecision ? (
        <div className="save-error" role="alert">
          <p>
            We couldn’t confirm your {failedDecision}. Let’s try that again.
          </p>
          <button
            className="text-button"
            onClick={() => decide(failedDecision)}
          >
            Retry saving {failedDecision}
          </button>
        </div>
      ) : (
        <p className="swipe-hint">
          <Icon name="hand" size={17} />
          <span>
            {busy
              ? "Saving your decision…"
              : "Swipe left to pass. Right to like."}
          </span>
        </p>
      )}
    </div>
  );
}
