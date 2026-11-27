import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { readPendingSwipe, request, saveSwipe } from "./api.js";
import Icon from "./components/Icon.jsx";
import MatchCelebration from "./components/MatchCelebration.jsx";
import { EmptyState, Matches } from "./components/Matches.jsx";
import ProfileCard from "./components/ProfileCard.jsx";
import DiscoveryHeading from "./components/DiscoveryHeading.jsx";

function Brand() {
  const reducedMotion = useReducedMotion();
  return (
    <span className="wordmark" aria-label="Coy">
      coy
      <motion.span
        initial={reducedMotion ? false : { scale: 0, y: -8 }}
        animate={{ scale: 1, y: 0 }}
        transition={{
          type: "spring",
          stiffness: 480,
          damping: 14,
          delay: reducedMotion ? 0 : 0.15,
        }}
      >
        .
      </motion.span>
    </span>
  );
}

export default function App() {
  const reducedMotion = useReducedMotion();
  const tabTransition = reducedMotion
    ? { duration: 0 }
    : { type: "spring", stiffness: 450, damping: 32 };
  const [navigation, setNavigation] = useState("discover");
  const [view, setView] = useState("discover");
  const [profiles, setProfiles] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [focusDecision, setFocusDecision] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 1500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const refreshLists = useCallback(async () => {
    const [feed, savedMatches] = await Promise.all([
      request("/feed"),
      request("/matches"),
    ]);
    setProfiles(feed.profiles);
    setMatches(savedMatches.matches);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const pending = readPendingSwipe();
      if (pending) {
        const result = await saveSwipe(pending.targetId, pending.decision);
        if (result.matched) setCelebration(result.profile);
        if (result.alreadyDecided) {
          setAnnouncement(
            "That profile was already decided in another tab. Your feed is up to date.",
          );
        }
      }
      await refreshLists();
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [refreshLists]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (profiles[1]) {
      const image = new Image();
      image.src = profiles[1].photo;
    }
  }, [profiles]);

  async function decide(profile, decision, restoreFocus) {
    const result = await saveSwipe(profile.id, decision);
    setFocusDecision(restoreFocus ? decision : null);
    if (result.alreadyDecided) {
      setFeedback(null);
      setLoading(true);
      setLoadError(false);
      try {
        await refreshLists();
        setAnnouncement(
          "That profile was already decided in another tab. Your feed is up to date.",
        );
      } catch {
        // The conflicting action is resolved. Retry loading, not that swipe.
        setLoadError(true);
      } finally {
        setLoading(false);
      }
      return;
    }
    setProfiles((current) =>
      current.filter((person) => person.id !== profile.id),
    );
    setAnnouncement(
      `${decision === "like" ? "Liked" : "Passed on"} ${profile.name}.`,
    );
    if (result.matched) {
      setFeedback(null);
      setMatches((current) =>
        current.some((person) => person.id === profile.id)
          ? current
          : [...current, result.profile],
      );
      setCelebration(result.profile);
    } else {
      setFeedback({ id: profile.id, name: profile.name, decision });
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <nav className="main-nav" aria-label="Main navigation">
            <button
              className={navigation === "home" ? "active" : ""}
              aria-current={navigation === "home" ? "page" : undefined}
              disabled={busy}
              onClick={() => setNavigation("home")}
            >
              {navigation === "home" && (
                <motion.span
                  className="main-nav-indicator"
                  layoutId="main-navigation"
                  transition={tabTransition}
                  aria-hidden="true"
                />
              )}
              <span className="tab-label">Home</span>
            </button>
            <button
              className={navigation === "discover" ? "active" : ""}
              aria-current={navigation === "discover" ? "page" : undefined}
              disabled={busy}
              onClick={() => setNavigation("discover")}
            >
              {navigation === "discover" && (
                <motion.span
                  className="main-nav-indicator"
                  layoutId="main-navigation"
                  transition={tabTransition}
                  aria-hidden="true"
                />
              )}
              <span className="tab-label">Discover</span>
            </button>
          </nav>
          <span className="demo-badge">
            A little demo <span aria-hidden="true">✳</span>
          </span>
        </div>
      </header>
      <main id="main" tabIndex="-1">
        {navigation === "discover" && (
          <div className="discover-layout">
            <DiscoveryHeading />
            <section
              className={`discover-content ${view === "matches" ? "showing-matches" : ""}`}
              aria-label="Discover people"
            >
              <div
                className="view-switch"
                role="group"
                aria-label="Discover view"
              >
                <button
                  className={view === "discover" ? "selected" : ""}
                  aria-pressed={view === "discover"}
                  disabled={busy}
                  onClick={() => setView("discover")}
                >
                  {view === "discover" && (
                    <motion.span
                      className="view-indicator"
                      layoutId="discover-view"
                      transition={tabTransition}
                      aria-hidden="true"
                    />
                  )}
                  <span className="tab-label">
                    <Icon name="spark" size={17} /> Discover
                  </span>
                </button>
                <button
                  className={view === "matches" ? "selected" : ""}
                  aria-pressed={view === "matches"}
                  disabled={busy}
                  onClick={() => setView("matches")}
                >
                  {view === "matches" && (
                    <motion.span
                      className="view-indicator"
                      layoutId="discover-view"
                      transition={tabTransition}
                      aria-hidden="true"
                    />
                  )}
                  <span className="tab-label">
                    <Icon name="heart" size={17} /> Matches
                  </span>
                  <motion.span
                    className="match-count"
                    key={matches.length}
                    initial={reducedMotion ? false : { scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={tabTransition}
                  >
                    {matches.length}
                  </motion.span>
                </button>
              </div>
              {loading ? (
                <div className="loading-state" role="status">
                  <span className="loading-flower" aria-hidden="true">
                    ✳
                  </span>
                  <p>A little hello is on its way…</p>
                </div>
              ) : loadError ? (
                <div className="empty-state" role="alert">
                  <div className="empty-art">
                    <Icon name="spark" size={36} />
                  </div>
                  <h2>Let’s reconnect.</h2>
                  <p>
                    We couldn’t reach Coy. Check your connection and try again.
                    Any pending decision will be retried safely.
                  </p>
                  <button className="pill-button like-button" onClick={load}>
                    Try again
                  </button>
                </div>
              ) : view === "matches" ? (
                <Matches
                  matches={matches}
                  onDiscover={() => setView("discover")}
                />
              ) : profiles.length ? (
                <ProfileCard
                  key={profiles[0].id}
                  profile={profiles[0]}
                  onDecision={decide}
                  onBusy={setBusy}
                  focusDecision={focusDecision}
                />
              ) : (
                <>
                  <EmptyState type="exhausted" />
                  <button
                    className="pill-button like-button exhausted-matches"
                    onClick={() => setView("matches")}
                  >
                    View matches <Icon name="heart" size={18} />
                  </button>
                </>
              )}
            </section>
          </div>
        )}
      </main>
      {navigation === "discover" && (
        <footer className="site-footer">
          <span>Less overthinking. More butterflies.</span>
          <Icon name="heart" size={14} />
          <span>
            A Coy Discover demo · Fictional profiles, real possibilities.
          </span>
        </footer>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
      <AnimatePresence>
        {navigation === "discover" && feedback && (
          <motion.div
            className={`decision-feedback ${feedback.decision}`}
            key={feedback.id}
            aria-hidden="true"
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -10, scale: 0.96 }
            }
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
          >
            <Icon
              name={feedback.decision === "like" ? "heart" : "check"}
              size={18}
            />
            {feedback.decision === "like"
              ? `A little like for ${feedback.name}.`
              : "On to your next hello."}
          </motion.div>
        )}
      </AnimatePresence>
      {celebration && (
        <MatchCelebration
          profile={celebration}
          onClose={() => setCelebration(null)}
        />
      )}
    </div>
  );
}
