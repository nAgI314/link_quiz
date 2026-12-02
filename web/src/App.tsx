import { useCallback, useEffect, useMemo, useState } from "react";
import { initAnalytics, trackEvent, trackPage } from "./analytics/ga";
import type { Difficulty, FinishResponse } from "./api/types";
import { audio } from "./audio/AudioEngine";
import { AppHeader } from "./components/AppHeader";
import { SettingsDialog } from "./components/SettingsDialog";
import { GameScreen } from "./screens/GameScreen";
import { HowToScreen } from "./screens/HowToScreen";
import { RankingScreen } from "./screens/RankingScreen";
import { ResultScreen } from "./screens/ResultScreen";
import { TitleScreen } from "./screens/TitleScreen";
import {
  getOrCreatePlayerId,
  loadDifficulty,
  loadNickname,
  loadSettings,
  saveDifficulty,
  saveNickname,
  saveSettings,
  type Settings,
} from "./storage";

type Screen = "title" | "howto" | "game" | "result" | "ranking";

export default function App() {
  const [screen, setScreen] = useState<Screen>("title");
  const [nickname, setNickname] = useState(loadNickname);
  const [difficulty, setDifficulty] = useState<Difficulty>(loadDifficulty);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [result, setResult] = useState<FinishResponse | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [rankingReturn, setRankingReturn] = useState<Screen>("title");
  const playerId = useMemo(() => getOrCreatePlayerId(), []);

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    saveSettings(settings);
    audio.configure(settings);
  }, [settings]);

  useEffect(() => {
    trackPage(screen);
    window.scrollTo(0, 0);
  }, [screen]);

  const handleSettingsChange = useCallback((next: Settings) => {
    setSettings(next);
    audio.configure(next);
    if (next.bgm || next.soundEffects) {
      audio.unlock();
    }
  }, []);

  const startGame = useCallback(() => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      return;
    }
    saveNickname(trimmed);
    saveDifficulty(difficulty);
    setNickname(trimmed);
    setResult(null);
    setGameKey((value) => value + 1);
    setScreen("game");
    audio.unlock();
    audio.start();
    trackEvent("start_game", { difficulty });
  }, [difficulty, nickname]);

  const handleFinish = useCallback((finished: FinishResponse) => {
    setResult(finished);
    setScreen("result");
  }, []);

  const goTitle = useCallback(() => {
    setResult(null);
    setScreen("title");
  }, []);

  const openRanking = useCallback(
    (from: Screen) => {
      setRankingReturn(from === "ranking" || from === "game" ? "title" : from);
      setScreen("ranking");
    },
    [],
  );

  const showHeader = screen !== "title" && screen !== "game";

  return (
    <div className="app">
      <div className="app-background" aria-hidden="true">
        <div className="bg-grid" />
        <div className="bg-glow bg-glow-a" />
        <div className="bg-glow bg-glow-b" />
      </div>

      {showHeader ? (
        <AppHeader
          current={screen}
          onTitle={goTitle}
          onHowTo={() => setScreen("howto")}
          onRanking={() => openRanking(screen)}
          onSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      <main className={screen === "game" ? "app-main game-main-wrapper" : "app-main"}>
        {screen === "title" ? (
          <TitleScreen
            nickname={nickname}
            difficulty={difficulty}
            onNicknameChange={setNickname}
            onDifficultyChange={(next) => {
              setDifficulty(next);
              audio.click();
            }}
            onStart={startGame}
            onHowTo={() => setScreen("howto")}
            onRanking={() => openRanking("title")}
            onSettings={() => setSettingsOpen(true)}
          />
        ) : null}

        {screen === "howto" ? (
          <HowToScreen onBack={goTitle} />
        ) : null}

        {screen === "game" ? (
          <GameScreen
            key={gameKey}
            nickname={nickname}
            difficulty={difficulty}
            playerId={playerId}
            onFinish={handleFinish}
            onExit={goTitle}
          />
        ) : null}

        {screen === "result" && result ? (
          <ResultScreen
            result={result}
            onRetry={startGame}
            onRanking={() => openRanking("result")}
            onTitle={goTitle}
          />
        ) : null}

        {screen === "ranking" ? (
          <RankingScreen
            playerId={playerId}
            initialDifficulty={
              rankingReturn === "result" && result
                ? result.difficulty
                : difficulty
            }
            onBack={() => setScreen(rankingReturn)}
          />
        ) : null}
      </main>

      {settingsOpen ? (
        <SettingsDialog
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
    </div>
  );
}
