import { useCallback, useEffect, useState } from "react";
import { readPendingSwipe, request, saveSwipe } from "./api.js";
import Icon from "./components/Icon.jsx";
import MatchCelebration from "./components/MatchCelebration.jsx";
import { EmptyState, Matches } from "./components/Matches.jsx";
import ProfileCard from "./components/ProfileCard.jsx";

function Brand() {
  return (
    <span className="wordmark" aria-label="Coy">
      coy<span>.</span>
    </span>
  );
}

export default function App() {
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

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const pending = readPendingSwipe();
      if (pending) {
        const result = await saveSwipe(pending.targetId, pending.decision);
        if (result.matched) setCelebration(result.profile);
      }
      const [feed, savedMatches] = await Promise.all([
        request("/feed"),
        request("/matches"),
      ]);
      setProfiles(feed.profiles);
      setMatches(savedMatches.matches);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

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
    setProfiles((current) =>
      current.filter((person) => person.id !== profile.id),
    );
    setAnnouncement(
      `${decision === "like" ? "Liked" : "Passed on"} ${profile.name}.`,
    );
    if (result.matched) {
      setMatches((current) =>
        current.some((person) => person.id === profile.id)
          ? current
          : [...current, result.profile],
      );
      setCelebration(result.profile);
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
              Home
            </button>
            <button
              className={navigation === "discover" ? "active" : ""}
              aria-current={navigation === "discover" ? "page" : undefined}
              disabled={busy}
              onClick={() => setNavigation("discover")}
            >
              Discover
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
            <section className="discovery-heading" aria-labelledby="page-title">
              <span className="eyebrow">
                <span className="tiny-spark" aria-hidden="true">
                  ✳
                </span>{" "}
                A little curiosity.
              </span>
              <h1 id="page-title">
                Discover
                <br />
                <span className="pink-word">
                  someone new.
                  <svg
                    viewBox="0 0 320 16"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M3 12Q150-6 317 8M9 15Q150 5 300 13" />
                  </svg>
                </span>
              </h1>
              <p className="intro-copy">
                Take your time. See who makes you curious.
              </p>
              <div className="little-note" aria-hidden="true">
                <svg viewBox="0 0 85 65">
                  <path d="M4 7c38-8 13 43 54 36m-13-9 16 9-15 12" />
                </svg>
                <span>go on, say hello.</span>
                <Icon name="heart" size={19} />
              </div>
              <div className="desktop-note">
                <span className="note-spark">✳</span>
                <p>
                  A good connection starts
                  <br />
                  with a little curiosity.
                </p>
              </div>
            </section>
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
                  <Icon name="spark" size={17} /> Discover
                </button>
                <button
                  className={view === "matches" ? "selected" : ""}
                  aria-pressed={view === "matches"}
                  disabled={busy}
                  onClick={() => setView("matches")}
                >
                  <Icon name="heart" size={17} /> Matches
                  <span className="match-count">{matches.length}</span>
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
      {celebration && (
        <MatchCelebration
          profile={celebration}
          onClose={() => setCelebration(null)}
        />
      )}
    </div>
  );
}
