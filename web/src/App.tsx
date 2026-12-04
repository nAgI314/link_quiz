import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

interface NavigateOptions {
  replace?: boolean;
  returnScreen?: Screen;
  difficulty?: Difficulty;
}

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function parseDifficulty(value: string | null): Difficulty | null {
  if (value === "2") {
    return 2;
  }
  if (value === "3") {
    return 3;
  }
  if (value === "1") {
    return 1;
  }
  return null;
}

function readInitialRoute(): {
  screen: Screen;
  difficulty: Difficulty;
} {
  const fallback = loadDifficulty();
  const path = normalizePath(window.location.pathname);

  if (path === "/rank") {
    const difficulty = parseDifficulty(
      new URLSearchParams(window.location.search).get("difficulty"),
    );
    return { screen: "ranking", difficulty: difficulty ?? fallback };
  }
  if (path === "/how-to") {
    return { screen: "howto", difficulty: fallback };
  }
  return { screen: "title", difficulty: fallback };
}

export default function App() {
  const [initialRoute] = useState(readInitialRoute);
  const [screen, setScreen] = useState<Screen>(initialRoute.screen);
  const [nickname, setNickname] = useState(loadNickname);
  const [difficulty, setDifficulty] = useState<Difficulty>(loadDifficulty);
  const [rankingDifficulty, setRankingDifficulty] = useState<Difficulty>(
    initialRoute.difficulty,
  );
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [result, setResult] = useState<FinishResponse | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [rankingReturn, setRankingReturn] = useState<Screen>("title");
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const screenRef = useRef<Screen>(screen);
  const resultRef = useRef<FinishResponse | null>(result);
  screenRef.current = screen;
  resultRef.current = result;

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

  useEffect(() => {
    const path = normalizePath(window.location.pathname);
    const query = new URLSearchParams(window.location.search);
    const initialDifficulty =
      parseDifficulty(query.get("difficulty")) ?? initialRoute.difficulty;

    if (path === "/rank") {
      window.history.replaceState(
        { screen: "ranking", direct: true },
        "",
        `/rank?difficulty=${initialDifficulty}`,
      );
    } else if (path === "/how-to") {
      window.history.replaceState(
        { screen: "howto", direct: true },
        "",
        "/how-to",
      );
    } else {
      window.history.replaceState(
        { screen: "title", direct: true },
        "",
        "/",
      );
    }

    const handlePopState = (event: PopStateEvent): void => {
      const nextPath = normalizePath(window.location.pathname);
      const state = event.state as {
        screen?: Screen;
        returnScreen?: Screen;
      } | null;

      if (nextPath === "/rank") {
        const nextDifficulty = parseDifficulty(
          new URLSearchParams(window.location.search).get("difficulty"),
        );
        if (nextDifficulty !== null) {
          setRankingDifficulty(nextDifficulty);
        }
        if (state?.returnScreen) {
          setRankingReturn(state.returnScreen);
        }
        setScreen("ranking");
        return;
      }

      if (nextPath === "/how-to") {
        setScreen("howto");
        return;
      }

      if (nextPath === "/result" && resultRef.current) {
        setScreen("result");
        return;
      }

      if (nextPath === "/play" && screenRef.current === "game") {
        return;
      }

      window.history.replaceState({ screen: "title" }, "", "/");
      setScreen("title");
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [initialRoute.difficulty]);

  const navigateTo = useCallback(
    (next: Screen, options: NavigateOptions = {}): void => {
      let path = "/";
      if (next === "howto") {
        path = "/how-to";
      } else if (next === "game") {
        path = "/play";
      } else if (next === "result") {
        path = "/result";
      } else if (next === "ranking") {
        path = `/rank?difficulty=${options.difficulty ?? rankingDifficulty}`;
      }

      const state: Record<string, unknown> = { screen: next };
      if (next === "ranking" && options.returnScreen) {
        state.returnScreen = options.returnScreen;
      }

      if (options.replace) {
        window.history.replaceState(state, "", path);
      } else {
        window.history.pushState(state, "", path);
      }
      setScreen(next);
    },
    [rankingDifficulty],
  );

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
    navigateTo("game");
    audio.unlock();
    audio.start();
    trackEvent("start_game", { difficulty });
  }, [difficulty, navigateTo, nickname]);

  const handleFinish = useCallback(
    (finished: FinishResponse) => {
      setResult(finished);
      navigateTo("result", { replace: true });
    },
    [navigateTo],
  );

  const goTitle = useCallback(() => {
    setResult(null);
    navigateTo("title");
  }, [navigateTo]);

  const exitToTitle = useCallback(() => {
    setResult(null);
    navigateTo("title", { replace: true });
  }, [navigateTo]);

  const openHowTo = useCallback(() => {
    navigateTo("howto");
  }, [navigateTo]);

  const openRanking = useCallback(
    (from: Screen, targetDifficulty: Difficulty) => {
      const returnTo =
        from === "ranking" || from === "game" ? "title" : from;
      setRankingReturn(returnTo);
      setRankingDifficulty(targetDifficulty);
      navigateTo("ranking", {
        returnScreen: returnTo,
        difficulty: targetDifficulty,
      });
    },
    [navigateTo],
  );

  const openRankingFromHeader = useCallback(() => {
    if (screen === "ranking" || screen === "game") {
      return;
    }
    const targetDifficulty =
      screen === "result" && result ? result.difficulty : difficulty;
    openRanking(screen, targetDifficulty);
  }, [difficulty, openRanking, result, screen]);

  const changeRankingDifficulty = useCallback((next: Difficulty) => {
    setRankingDifficulty(next);
    const current = window.history.state as Record<string, unknown> | null;
    window.history.replaceState(
      { ...(current ?? {}), screen: "ranking" },
      "",
      `/rank?difficulty=${next}`,
    );
  }, []);

  const backFromRanking = useCallback(() => {
    const state = window.history.state as {
      returnScreen?: Screen;
    } | null;
    if (state?.returnScreen) {
      window.history.back();
      return;
    }
    navigateTo(rankingReturn, {
      replace: true,
      difficulty: rankingDifficulty,
    });
  }, [navigateTo, rankingDifficulty, rankingReturn]);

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
          onHowTo={openHowTo}
          onRanking={openRankingFromHeader}
          onSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      <main
        className={
          screen === "game" ? "app-main game-main-wrapper" : "app-main"
        }
      >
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
            onHowTo={openHowTo}
            onRanking={() => openRanking("title", difficulty)}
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
            onExit={exitToTitle}
          />
        ) : null}

        {screen === "result" && result ? (
          <ResultScreen
            result={result}
            onRetry={startGame}
            onRanking={() => openRanking("result", result.difficulty)}
            onTitle={goTitle}
          />
        ) : null}

        {screen === "ranking" ? (
          <RankingScreen
            playerId={playerId}
            initialDifficulty={rankingDifficulty}
            onDifficultyChange={changeRankingDifficulty}
            onBack={backFromRanking}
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
