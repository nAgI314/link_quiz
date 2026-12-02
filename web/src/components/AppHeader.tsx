interface AppHeaderProps {
  onTitle: () => void;
  onHowTo: () => void;
  onRanking: () => void;
  onSettings: () => void;
  current: string;
}

export function AppHeader({
  onTitle,
  onHowTo,
  onRanking,
  onSettings,
  current,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <button
        type="button"
        className="brand"
        onClick={onTitle}
        aria-label="タイトルへ戻る"
      >
        <img src="/favicon.svg" alt="" width="30" height="30" />
        <span>リンククイズ</span>
      </button>
      <nav className="header-nav" aria-label="メニュー">
        <button
          type="button"
          className={current === "howto" ? "active" : undefined}
          onClick={onHowTo}
        >
          遊び方
        </button>
        <button
          type="button"
          className={current === "ranking" ? "active" : undefined}
          onClick={onRanking}
        >
          ランキング
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onSettings}
          aria-label="設定を開く"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" />
            <path d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 00-1.88-.34 1.7 1.7 0 00-1.03 1.56V21h-4v-.07A1.7 1.7 0 009 19.37a1.7 1.7 0 00-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 004.63 15a1.7 1.7 0 00-1.56-1.03H3v-4h.07A1.7 1.7 0 004.63 9a1.7 1.7 0 00-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 009 4.63 1.7 1.7 0 0010.03 3H10V3h4v.07A1.7 1.7 0 0015 4.63a1.7 1.7 0 001.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0019.37 9a1.7 1.7 0 001.56 1.03H21v4h-.07A1.7 1.7 0 0019.4 15z" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
