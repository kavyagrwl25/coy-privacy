import { motion, useReducedMotion } from "motion/react";
import Icon from "./Icon.jsx";

export function EmptyState({ type, onDiscover }) {
  const exhausted = type === "exhausted";
  const reducedMotion = useReducedMotion();
  const reveal = {
    hidden: reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reducedMotion ? 0 : 0.28, ease: "easeOut" },
    },
  };

  return (
    <motion.div
      className="empty-state"
      initial={reducedMotion ? false : "hidden"}
      animate="visible"
      variants={{
        visible: {
          transition: {
            delayChildren: reducedMotion ? 0 : 0.04,
            staggerChildren: reducedMotion ? 0 : 0.06,
          },
        },
      }}
    >
      <motion.div
        className={`empty-art ${exhausted ? "mint" : ""}`}
        variants={{
          hidden: { opacity: 0, scale: 0.7, rotate: -22 },
          visible: {
            opacity: 1,
            scale: 1,
            rotate: -8,
            transition: reducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 300, damping: 18 },
          },
        }}
      >
        <Icon name={exhausted ? "check" : "heart"} size={42} />
      </motion.div>
      <motion.span className="eyebrow" variants={reveal}>
        {exhausted ? "A little pause" : "Good things take two"}
      </motion.span>
      <motion.h2 variants={reveal}>
        {exhausted ? "You’re all caught up." : "Your next hello is out there."}
      </motion.h2>
      <motion.p variants={reveal}>
        {exhausted
          ? "You’ve met everyone in this demo. Your mutual likes are waiting in Matches."
          : "When you like each other, they’ll show up here. A little curiosity goes a long way."}
      </motion.p>
      {!exhausted && (
        <motion.div className="empty-cta" variants={reveal}>
          <button className="pill-button like-button" onClick={onDiscover}>
            Keep discovering
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}

export function Matches({ matches, onDiscover }) {
  const reducedMotion = useReducedMotion();
  if (!matches.length)
    return <EmptyState type="matches" onDiscover={onDiscover} />;
  return (
    <div className="matches-grid">
      {matches.map((profile, index) => (
        <motion.article
          className="match-card"
          key={profile.id}
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.32,
            delay: reducedMotion ? 0 : Math.min(index, 5) * 0.06,
            ease: "easeOut",
          }}
          whileHover={reducedMotion ? undefined : { y: -3 }}
        >
          <img
            className="match-photo"
            src={profile.photo}
            alt={`Portrait of ${profile.name}`}
          />
          <div>
            <span className="mutual-label">
              <Icon name="heart" size={13} /> It’s mutual
            </span>
            <h2>
              {profile.name}
              <span>, {profile.age}</span>
            </h2>
            <p>
              <Icon name="location" size={14} />
              {profile.location}
            </p>
            <ul className="interest-list">
              {profile.interests.slice(0, 2).map((interest) => (
                <li key={interest}>{interest}</li>
              ))}
            </ul>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
