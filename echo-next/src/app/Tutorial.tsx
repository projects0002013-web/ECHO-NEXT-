import { useState } from "react";
import { boards } from "../services/communication";
export function Tutorial({
  language,
  t,
}: {
  language: keyof typeof boards;
  t: (en: string, ru: string) => string;
}) {
  const [step, next] = useState(0);
  const words = boards[language];
  const sample = language === "kk" ? [10, 11, 13] : [9, 11, 12];
  const example = sample
    .slice(0, step)
    .map((i) => words[i])
    .join(" ");
  return (
    <details
      className="board"
      onToggle={(e) => {
        if (!e.currentTarget.open) next(0);
      }}
    >
      <summary>
        {t("Practice · Interactive demo", "Обучение · Демонстрация")}
      </summary>
      <p>
        {t(
          "Practice here without saving. Select each word to build a sentence.",
          "Соберите фразу по одному слову. Учебный пример не сохраняется.",
        )}
      </p>
      <p
        aria-live="polite"
        style={{ fontSize: step === 4 ? "2rem" : "1.25rem" }}
      >
        {example}
      </p>
      {step < 3 ? (
        <button onClick={() => next(step + 1)}>{words[sample[step]]}</button>
      ) : step === 3 ? (
        <button onClick={() => next(4)}>{t("Enlarge", "Увеличить")}</button>
      ) : (
        <button onClick={() => next(0)}>{t("Try again", "Повторить")}</button>
      )}
    </details>
  );
}
