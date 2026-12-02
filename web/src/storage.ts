import type { Difficulty } from "./api/types";

const PLAYER_ID_KEY = "linkquiz.player_id";
const NICKNAME_KEY = "linkquiz.nickname";
const DIFFICULTY_KEY = "linkquiz.difficulty";
const SETTINGS_KEY = "linkquiz.settings";

export interface Settings {
  soundEffects: boolean;
  bgm: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  soundEffects: true,
  bgm: true,
};

function createUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

export function getOrCreatePlayerId(): string {
  try {
    const stored = localStorage.getItem(PLAYER_ID_KEY);
    if (stored && /^[0-9a-f-]{36}$/i.test(stored)) {
      return stored;
    }
    const created = createUuid();
    localStorage.setItem(PLAYER_ID_KEY, created);
    return created;
  } catch {
    return createUuid();
  }
}

export function loadNickname(): string {
  try {
    return localStorage.getItem(NICKNAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveNickname(nickname: string): void {
  try {
    localStorage.setItem(NICKNAME_KEY, nickname);
  } catch {
    return;
  }
}

export function loadDifficulty(): Difficulty {
  try {
    const value = Number.parseInt(
      localStorage.getItem(DIFFICULTY_KEY) ?? "1",
      10,
    );
    return value === 2 || value === 3 ? value : 1;
  } catch {
    return 1;
  }
}

export function saveDifficulty(difficulty: Difficulty): void {
  try {
    localStorage.setItem(DIFFICULTY_KEY, String(difficulty));
  } catch {
    return;
  }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      soundEffects:
        typeof parsed.soundEffects === "boolean"
          ? parsed.soundEffects
          : DEFAULT_SETTINGS.soundEffects,
      bgm: typeof parsed.bgm === "boolean" ? parsed.bgm : DEFAULT_SETTINGS.bgm,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
