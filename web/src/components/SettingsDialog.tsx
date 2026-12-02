import { useEffect, useRef } from "react";
import type { Settings } from "../storage";

interface SettingsDialogProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onClose: () => void;
}

export function SettingsDialog({
  settings,
  onChange,
  onClose,
}: SettingsDialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const handler = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="dialog-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="dialog-head">
          <div>
            <p className="eyebrow">SETTINGS</p>
            <h2 id="settings-title">設定</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="設定を閉じる"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="setting-list">
          <label className="setting-row">
            <span>
              <strong>効果音</strong>
              <small>正解・不正解・警告音を鳴らします</small>
            </span>
            <span className="toggle">
              <input
                type="checkbox"
                checked={settings.soundEffects}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    soundEffects: event.target.checked,
                  })
                }
              />
              <span className="toggle-ui" aria-hidden="true" />
            </span>
          </label>

          <label className="setting-row">
            <span>
              <strong>BGM</strong>
              <small>控えめな環境音を流します</small>
            </span>
            <span className="toggle">
              <input
                type="checkbox"
                checked={settings.bgm}
                onChange={(event) =>
                  onChange({ ...settings, bgm: event.target.checked })
                }
              />
              <span className="toggle-ui" aria-hidden="true" />
            </span>
          </label>
        </div>

        <p className="dialog-note">設定はこの端末に自動で保存されます。</p>
      </div>
    </div>
  );
}
