import Icon from "./Icon.jsx";

export function EmptyState({ type, onDiscover }) {
  const exhausted = type === "exhausted";
  return (
    <div className="empty-state">
      <div className={`empty-art ${exhausted ? "mint" : ""}`}>
        <Icon name={exhausted ? "check" : "heart"} size={42} />
      </div>
      <span className="eyebrow">
        {exhausted ? "A little pause" : "Good things take two"}
      </span>
      <h2>
        {exhausted ? "You’re all caught up." : "Your next hello is out there."}
      </h2>
      <p>
        {exhausted
          ? "You’ve met everyone in this demo. Your mutual likes are waiting in Matches."
          : "When you like each other, they’ll show up here. A little curiosity goes a long way."}
      </p>
      {!exhausted && (
        <button className="pill-button like-button" onClick={onDiscover}>
          Keep discovering
        </button>
      )}
    </div>
  );
}

export function Matches({ matches, onDiscover }) {
  if (!matches.length)
    return <EmptyState type="matches" onDiscover={onDiscover} />;
  return (
    <div className="matches-grid">
      {matches.map((profile) => (
        <article className="match-card" key={profile.id}>
          <img src={profile.photo} alt={`Portrait of ${profile.name}`} />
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
        </article>
      ))}
    </div>
  );
}
