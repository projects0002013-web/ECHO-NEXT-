import { useState, useRef, useEffect, useMemo } from "react";
import { boards, predict } from "../services/communication";
import type { State } from "../database/store";
export function Board({
  shown,
  state,
  text,
  setText,
  say,
  t,
  save,
}: {
  shown: () => void;
  state: State;
  text: string;
  setText: (s: string) => void;
  say: (s: string, l: string) => void;
  t: (en: string, ru: string) => string;
  save: (s: string, l: keyof typeof boards) => void;
}) {
  const s = state.settings;
  const [language, lang] = useState<keyof typeof boards>(s.language);
  const [scenario, choose] = useState(0);
  const [scan, start] = useState(false);
  const [previous, undo] = useState<{ before: string; after: string }>();
  const [display, show] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  const words = boards[language];
  const history = s.noHistory ? [] : state.history.map((h) => h.text);
  const corpus = useMemo(
    () =>
      state.phrases.filter((p) => p.language === language).map((p) => p.text),
    [language, state.phrases],
  );
  const hints = s.noHints
    ? []
    : predict(text, text.trim() ? [...history, ...corpus] : history);
  useEffect(() => {
    if (!scan) return;
    let i = 0;
    const tick = () => {
      const buttons = document.querySelectorAll<HTMLButtonElement>(
        ".board button[data-scan],.phrase-grid .phrase-speak",
      );
      buttons[i++ % buttons.length]?.focus();
    };
    tick();
    const timer = setInterval(tick, 2000);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") start(false);
    };
    document.addEventListener("keydown", key);
    return () => {
      clearInterval(timer);
      document.removeEventListener("keydown", key);
    };
  }, [scan]);
  function change(v: string) {
    undo({ before: text, after: v });
    setText(v);
  }
  function present(v: string) {
    shown();
    start(false);
    show(v);
    dialog.current?.showModal();
  }
  return (
    <section
      className="board"
      aria-label={t("Quick replies", "Быстрые ответы")}
    >
      <div className="strip">
        {words.slice(0, 4).map((w) => (
          <button
            data-scan
            key={w}
            onClick={() => {
              start(false);
              void say(w, language);
            }}
          >
            {w}
          </button>
        ))}
        <button disabled={!text.trim()} onClick={() => present(text)}>
          {t("Show message", "Показать текст")}
        </button>
      </div>
      <div className="strip" aria-live="polite">
        {hints.map((v) => (
          <button key={v} onClick={() => change(v)}>
            {v}
          </button>
        ))}
        {previous?.after === text && (
          <button
            onClick={() => {
              setText(previous.before);
              undo(undefined);
            }}
          >
            ↶ {t("Undo", "Отменить")}
          </button>
        )}
      </div>
      <details
        onToggle={(e) => {
          if (!e.currentTarget.open) start(false);
        }}
      >
        <summary>
          {t(
            "Build a sentence · Situations · Help",
            "Собрать фразу · Ситуации · Помощь",
          )}
        </summary>
        <div className="strip">
          <select
            aria-label={t("Card language", "Язык карточек")}
            value={language}
            onChange={(e) => lang(e.target.value as keyof typeof boards)}
          >
            <option value="en">English</option>
            <option value="ru">Русский</option>
            <option value="kk">Қазақша</option>
            <option value="be">Беларуская</option>
          </select>
          <select
            aria-label={t("Situation", "Ситуация")}
            value={scenario}
            onChange={(e) => choose(+e.target.value)}
          >
            {words.slice(4, 9).map((w, i) => (
              <option key={w} value={i}>
                {w}
              </option>
            ))}
          </select>
        </div>
        <div className="strip">
          {[
            ...words.slice(9, 14),
            words[14 + scenario],
            ...state.phrases
              .filter(
                (p) =>
                  p.language === language &&
                  state.categories.some(
                    (c) =>
                      c.id === p.categoryId && c.name === words[4 + scenario],
                  ),
              )
              .map((p) => p.text),
          ].map((w, i) => (
            <button
              data-scan
              key={i}
              disabled={text.trim().length + w.length + 1 > 2000}
              onClick={() => {
                start(false);
                change([text.trim(), w].filter(Boolean).join(" "));
              }}
            >
              {w}
            </button>
          ))}
        </div>
        <p>
          {t(
            "Add cards to a category with the situation’s name to include them here. Enter selects the highlighted card. Esc stops scanning.",
            "Добавьте карточки в категорию с названием ситуации. Enter выбирает выделенную карточку. Esc останавливает перебор.",
          )}
        </p>
        <div className="strip">
          <button onClick={() => start(!scan)} aria-pressed={scan}>
            {scan
              ? t("Stop scanning", "Остановить перебор")
              : t("Scan cards", "Перебор карточек")}
          </button>
          <button disabled={!text.trim()} onClick={() => save(text, language)}>
            ★ {t("Save sentence", "Сохранить фразу")}
          </button>
          <button onClick={() => present(words[19])}>{words[19]}</button>
        </div>
        <p>
          {t(
            "Shows a request for help. No call is placed.",
            "Показывает просьбу о помощи. Приложение не совершает звонок.",
          )}
        </p>
      </details>
      <dialog ref={dialog} aria-label={t("Message", "Сообщение")}>
        <button onClick={() => dialog.current?.close()}>
          {t("Close", "Закрыть")}
        </button>
        <p>{display}</p>
      </dialog>
    </section>
  );
}
