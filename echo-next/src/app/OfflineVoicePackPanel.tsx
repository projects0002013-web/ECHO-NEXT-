import { useEffect, useState } from "react";
import { installVoicePack, voicePackStatus, listPackedPhrases, normalizePackPhrase } from "../services/offlineVoicePack";
import { speech } from "../services/speech";
import type { Settings } from "../database/store";
export default function OfflineVoicePackPanel({ settings }: { settings: Settings }) {
  const [count, setCount] = useState(0);
  const [phrases, setPhrases] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ru = settings.language === "ru";
  useEffect(() => { void voicePackStatus().then(setCount).catch(() => {}); void listPackedPhrases().then(setPhrases).catch(() => {}); }, []);
  async function install() {
    setBusy(true);
    try {
      setCount(await installVoicePack((done, total) => setMessage(`${done}/${total}`)));
      setPhrases(await listPackedPhrases());
      window.dispatchEvent(new Event("echo-voice-pack-installed"));
      setMessage(ru ? "Готово. Интернет больше не нужен." : "Ready. Internet is no longer required.");
    } catch {
      setMessage(ru ? "Не удалось скачать. Проверьте интернет и повторите." : "Download failed. Check connection and retry.");
    } finally { setBusy(false); }
  }
  return <section id="offline-pack" className="panel">
    <h2>ECHO Offline Voice Pack · RU</h2>
    <p>{ru ? "Готовые русские слова и фразы мужским голосом ECHO. Без загрузки модели и без системного голоса." : "Prerecorded Russian phrases in the ECHO male voice. No model or system voice required."}</p>
    <button disabled={busy} onClick={() => void install()}>{count ? (ru ? "Обновить пакет" : "Update pack") : (ru ? "Скачать офлайн-голос" : "Download offline voice")}</button>
    <p role="status">{count ? `${count} ${ru ? "слов и фраз доступны" : "words and phrases available"}` : ""} {message}</p>
    {count > 0 && <button onClick={() => { void speech.speak("Привет", {...settings, speechMode: "neural"}, "ru").catch(() => setMessage(ru ? "Не удалось воспроизвести." : "Playback failed.")); }}>{ru ? "Проверить голос" : "Preview voice"}</button>}
    {count > 0 && <details>
      <summary>{ru ? "Все слова и фразы" : "All words and phrases"}</summary>
      <input aria-label={ru ? "Поиск фраз" : "Search phrases"} value={query} onChange={e => setQuery(e.target.value)} placeholder={ru ? "Поиск…" : "Search…"} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, maxHeight: 300, overflow: "auto" }}>
        {phrases.filter(p => normalizePackPhrase(p).includes(normalizePackPhrase(query))).map(p => <button key={p} onClick={() => { void speech.speak(p, {...settings, speechMode: "neural"}, "ru").catch(() => setMessage(ru ? "Не удалось воспроизвести." : "Playback failed.")); }}>{p}</button>)}
      </div>
    </details>}
    <p>{ru ? "Готовые фразы и предложения из слов базы. Если слова нет, используется локальная модель." : "Ready phrases and combinations of recorded words. Unknown words use a local model."}</p>
  </section>;
}
