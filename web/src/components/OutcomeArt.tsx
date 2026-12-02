interface OutcomeArtProps {
  pattern: string;
}

function Artwork({ pattern }: { pattern: string }) {
  if (pattern === "hacked") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <rect x="18" y="30" width="84" height="58" rx="8" />
        <path d="M28 44h30M28 56h44M28 68h22" />
        <path d="M78 40l16 16M94 40L78 56" />
        <path d="M12 97h96" />
      </svg>
    );
  }
  if (pattern === "acquitted") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M48 52l-8 8a16 16 0 0022 23l12-12" />
        <path d="M72 68l8-8a16 16 0 00-22-23l-12 12" />
        <path d="M33 30l-8 9M87 30l8 9M36 88l-9 9M84 88l9 9" />
      </svg>
    );
  }
  if (pattern === "neurotic") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M60 18L105 96H15z" />
        <path d="M60 44v24" />
        <circle cx="60" cy="79" r="3" />
      </svg>
    );
  }
  if (pattern === "timeout") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="62" r="36" />
        <path d="M60 42v22l14 10" />
        <path d="M48 18h24M60 18v8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="40" />
      <path d="M60 36v32" />
      <circle cx="60" cy="82" r="3" />
    </svg>
  );
}

export function OutcomeArt({ pattern }: OutcomeArtProps) {
  const modifier =
    pattern === "hacked" ||
    pattern === "neurotic" ||
    pattern === "acquitted" ||
    pattern === "timeout"
      ? pattern
      : "default";

  return (
    <div className={`outcome-art outcome-art-${modifier}`} aria-hidden="true">
      <div className="art-orbit" />
      <div className="art-icon">
        <Artwork pattern={pattern} />
      </div>
      <div className="art-scanlines" />
      <div className="art-grid" />
    </div>
  );
}
