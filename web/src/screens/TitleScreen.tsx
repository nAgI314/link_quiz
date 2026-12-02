import type { Difficulty } from "../api/types";

interface TitleScreenProps {
  nickname: string;
  difficulty: Difficulty;
  onNicknameChange: (nickname: string) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onStart: () => void;
  onHowTo: () => void;
  onRanking: () => void;
  onSettings: () => void;
}

const DIFFICULTY_OPTIONS: {
  value: Difficulty;
  label: string;
  time: string;
  description: string;
}[] = [
  {
    value: 1,
    label: "初級",
    time: "10.0秒",
    description: "まずはURLの形に慣れたい人へ",
  },
  {
    value: 2,
    label: "中級",
    time: "8.0秒",
    description: "タイポとサブドメインに注意",
  },
  {
    value: 3,
    label: "上級",
    time: "6.0秒",
    description: "細かい偽装を見抜く上級者向け",
  },
];

export function TitleScreen({
  nickname,
  difficulty,
  onNicknameChange,
  onDifficultyChange,
  onStart,
  onHowTo,
  onRanking,
  onSettings,
}: TitleScreenProps) {
  const trimmed = nickname.trim();
  const length = [...trimmed].length;
  const isValid = length >= 1 && length <= 12;

  return (
    <div className="title-screen">
      <section className="hero">
        <div className="hero-mark" aria-hidden="true">
          <img src="/favicon.svg" alt="" width="76" height="76" />
        </div>
        <p className="eyebrow">URL JUDGEMENT GAME</p>
        <h1 className="hero-title">
          リンククイズ
          <span>そのURL、開いて大丈夫？</span>
        </h1>
        <p className="hero-lead">
          表示されるURLを「開く」か「危ない！」で判定。
          正解するほど制限時間は短くなり、1問間違えたらゲームオーバー。
        </p>
        <div className="hero-chips" aria-label="ゲームの特徴">
          <span>エンドレス</span>
          <span>1問ミスで終了</span>
          <span>スコアでランキング</span>
        </div>
      </section>

      <section className="start-card" aria-labelledby="start-title">
        <div className="start-card-head">
          <div>
            <p className="eyebrow">PLAY</p>
            <h2 id="start-title">ゲームを始める</h2>
          </div>
          <div className="mini-url" aria-hidden="true">
            <span>URL</span>
            https://www.google.com/
          </div>
        </div>

        <form
          className="start-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (isValid) {
              onStart();
            }
          }}
        >
          <div className="field">
            <div className="field-label">
              <label htmlFor="nickname">ニックネーム</label>
              <span className={length > 12 ? "count over" : "count"}>
                {length}/12
              </span>
            </div>
            <input
              id="nickname"
              name="nickname"
              type="text"
              value={nickname}
              onChange={(event) => onNicknameChange(event.target.value)}
              placeholder="例: リンクハンター"
              maxLength={24}
              autoComplete="nickname"
              aria-invalid={!isValid && length > 12}
              aria-describedby="nickname-help"
            />
            <p id="nickname-help" className="field-help">
              1〜12文字。ランキングに表示されます。
              {length > 12 ? (
                <span className="field-error"> 12文字以内にしてください。</span>
              ) : null}
            </p>
          </div>

          <fieldset className="difficulty-field">
            <legend>難易度</legend>
            <div className="difficulty-grid">
              {DIFFICULTY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={
                    difficulty === option.value
                      ? "difficulty-card selected"
                      : "difficulty-card"
                  }
                  onClick={() => onDifficultyChange(option.value)}
                  aria-pressed={difficulty === option.value}
                >
                  <span className="difficulty-top">
                    <strong>{option.label}</strong>
                    <span>{option.time}</span>
                  </span>
                  <small>{option.description}</small>
                </button>
              ))}
            </div>
            <p className="field-help">
              正解するごとに制限時間が短くなります（下限3.0秒）。
            </p>
          </fieldset>

          <button
            type="submit"
            className="button primary start-button"
            disabled={!isValid}
          >
            スタート
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>
      </section>

      <nav className="title-links" aria-label="その他のメニュー">
        <button type="button" onClick={onHowTo}>
          遊び方
        </button>
        <button type="button" onClick={onRanking}>
          ランキング
        </button>
        <button type="button" onClick={onSettings}>
          設定
        </button>
      </nav>

      <p className="title-footnote">
        出題URLは実際のサイトへ移動しません。判定のための表示です。
      </p>
    </div>
  );
}
