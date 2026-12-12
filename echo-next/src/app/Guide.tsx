import { useLayoutEffect, useRef } from "react";
import type { Settings } from "../database/store";
import "./guide.css";

const key = "echo-guide-v1";
export function firstVisit() {
  try {
    return !["done", "skipped"].includes(localStorage.getItem(key) ?? "");
  } catch {
    return true;
  }
}
export const steps = [
  ["communicate", ".communicate-grid .phrase-speak"],
  ["communicate", "#composer"],
  ["voice", ".voice-engine-nav"],
  ["voice", "#offline-pack button"],
  ["voice", "#supertonic-voice-engine h2"],
  ["library", ".category-list .section-head"],
  ["settings", "[data-guide=appearance]"],
] as const;

type Copy = {
  buttons: [string, string, string, string, string];
  lessons: [string, string][];
};
const copy: Record<Settings["language"], Copy> = {
  ru: {
    buttons: [
      "Назад",
      "Далее",
      "Пропустить",
      "Завершить",
      "Пройти обучение заново",
    ],
    lessons: [
      [
        "Карточки общения",
        "Нажмите на фразу, чтобы произнести её. Звезда добавит её в избранное. Создать карточку можно кнопкой «Добавить».",
      ],
      [
        "Конструктор предложений",
        "Введите «Я хочу пить» и нажмите «Произнести». Для русской речи ECHO может собрать фразу из слов скачанной базы.",
      ],
      [
        "Студия голоса",
        "Выберите раздел в этой панели. Здесь можно записать свой голос или настроить озвучивание текста.",
      ],
      [
        "Офлайн-аудиобаза",
        "Скачайте пакет по Wi-Fi. Мужской голос ECHO будет произносить записанные русские слова и фразы без интернета.",
      ],
      [
        "Supertonic",
        "Для новых фраз установите модель, выберите язык и голос. После загрузки модель работает на устройстве.",
      ],
      [
        "Библиотека",
        "Нажмите плюс, чтобы добавить категорию, например «Дом». Здесь можно менять карточки и их порядок.",
      ],
      [
        "Настройки",
        "Выберите удобную тему, язык и размер текста. Здесь же можно пройти обучение заново.",
      ],
    ],
  },
  en: {
    buttons: ["Back", "Next", "Skip", "Finish", "Restart guide"],
    lessons: [
      [
        "Communication cards",
        "Tap a phrase to speak it. Tap the star to save it as a favorite. Use Add phrase to create a card.",
      ],
      [
        "Sentence builder",
        "Type “Я хочу пить” and press Speak. ECHO can build Russian sentences from words in the downloaded pack.",
      ],
      [
        "Voice Studio",
        "Use these shortcuts to find your recordings or choose how to turn text into speech.",
      ],
      [
        "Offline voice pack",
        "Download the pack over Wi-Fi. Play recorded Russian words and phrases in the male ECHO voice without internet.",
      ],
      [
        "Supertonic",
        "For new phrases, install the model and choose a language and voice. Once downloaded, the model runs on your device.",
      ],
      [
        "Library",
        "Use the plus button to create a category like Home. Edit and reorder your cards here.",
      ],
      [
        "Settings",
        "Choose a theme, language and text size. You can restart this guide here at any time.",
      ],
    ],
  },
  be: {
    buttons: [
      "Назад",
      "Далей",
      "Прапусціць",
      "Завяршыць",
      "Прайсці навучанне нанова",
    ],
    lessons: [
      [
        "Карткі для зносін",
        "Націсніце на фразу, каб агучыць яе. Зорачка дадасць яе ў абранае. Можна таксама дадаць сваю картку.",
      ],
      [
        "Канструктар сказаў",
        "Увядзіце «Я хочу пить» і націсніце кнопку агучвання. ECHO можа скласці рускі сказ са слоў са спампаванай базы.",
      ],
      [
        "Студыя голасу",
        "Выберыце раздзел на гэтай панэлі. Тут можна запісаць свой голас або наладзіць агучванне тэксту.",
      ],
      [
        "Афлайн-аўдыябаза",
        "Спампуйце пакет праз Wi-Fi. Мужчынскі голас ECHO агучыць запісаныя рускія словы і фразы без інтэрнэту.",
      ],
      [
        "Supertonic",
        "Для новых фраз усталюйце мадэль, выберыце мову і голас. Пасля загрузкі мадэль працуе на прыладзе.",
      ],
      [
        "Бібліятэка",
        "Націсніце плюс, каб дадаць катэгорыю, напрыклад «Дом». Тут можна змяняць карткі і іх парадак.",
      ],
      [
        "Налады",
        "Выберыце тэму, мову і памер тэксту. Тут можна прайсці навучанне нанова.",
      ],
    ],
  },
};
export function restartLabel(language: Settings["language"]) {
  return copy[language].buttons[4];
}

export function Guide({
  language,
  index,
  change,
}: {
  language: Settings["language"];
  index: number;
  change: (value: number | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const { buttons, lessons } = copy[language];
  const [title, description] = lessons[index];
  const last = index === steps.length - 1;
  function close(done = false) {
    try {
      localStorage.setItem(key, done ? "done" : "skipped");
    } catch {
      /* Storage may be disabled. */
    }
    change(null);
  }
  useLayoutEffect(() => {
    const modal = dialog.current!;
    const y = window.scrollY;

    modal.showModal();
    document.documentElement.classList.add("guiding");
    return () => {
      modal.close();
      document.documentElement.classList.remove("guiding");
      requestAnimationFrame(() => {
        const replay = document.querySelector<HTMLElement>(
          "[data-guide=restart]",
        );
        const main = document.getElementById("main-content");
        (replay ?? main)?.focus({ preventScroll: true });
        window.scrollTo({ top: y, behavior: "instant" });
      });
    };
  }, []);
  useLayoutEffect(() => {
    const modal = dialog.current!;
    const target =
      document.querySelector<HTMLElement>(steps[index][1]) ??
      document.querySelector<HTMLElement>("[data-guide=add]") ??
      document.getElementById("main-content")!;
    const frame = ring.current!;
    function position() {
      const rect = target.getBoundingClientRect();
      const room = modal.getBoundingClientRect().top;
      const desired = Math.max(12, (room - rect.height) / 2);
      window.scrollBy({ top: rect.top - desired, behavior: "instant" });
      const { top, left, width, height } = target.getBoundingClientRect();
      Object.assign(frame.style, {
        top: top - 5 + "px",
        left: left - 5 + "px",
        width: width + 10 + "px",
        height: Math.min(height + 10, room - 16) + "px",
      });
    }
    modal.scrollTop = 0;
    modal.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    position();
    const observer = new ResizeObserver(position);
    observer.observe(target);
    observer.observe(modal);
    observer.observe(document.body);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
    };
  }, [index]);
  return (
    <>
      <div className="guide-ring" aria-hidden="true" ref={ring} />
      <dialog
        className="echo-guide"
        ref={dialog}
        aria-labelledby="guide-title"
        aria-describedby="guide-text"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="guide-brand">
          ECHO Guide{" "}
          <span>
            {index + 1} / {steps.length}
          </span>
        </div>
        <progress
          aria-label="ECHO Guide"
          value={index + 1}
          max={steps.length}
        />
        <h2
          key={index}
          id="guide-title"
          tabIndex={-1}
          aria-describedby="guide-text"
        >
          <span className="sr-only">
            {index + 1} / {steps.length}.{" "}
          </span>
          {title}
        </h2>
        <p id="guide-text">{description}</p>
        <div className="guide-controls">
          <button onClick={() => close()}>{buttons[2]}</button>
          <button disabled={!index} onClick={() => change(index - 1)}>
            {buttons[0]}
          </button>
          <button
            className="primary"
            onClick={() => (last ? close(true) : change(index + 1))}
          >
            {buttons[last ? 3 : 1]}
          </button>
        </div>
      </dialog>
    </>
  );
}
