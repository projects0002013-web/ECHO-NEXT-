import { useEffect, useState } from "react";
import { installVoicePack, voicePackStatus, listPackedPhrases, normalizePackPhrase, type OfflineVoice } from "../services/offlineVoicePack";
import { speech } from "../services/speech";
import type { Settings } from "../database/store";
export default function OfflineVoicePackPanel({ settings, onVoiceChange }: { settings: Settings; onVoiceChange: (voice: OfflineVoice) => void }) {
  const [count, setCount] = useState(0);
  const [phrases, setPhrases] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ru = settings.language === "ru";
  useEffect(() => { void voicePackStatus(settings.offlineVoice).then(setCount).catch(() => {}); void listPackedPhrases(settings.offlineVoice).then(setPhrases).catch(() => {}); }, []);
  async function install() {
    setBusy(true);
    try {
      setCount(await installVoicePack((done, total) => setMessage(`${done}/${total}`), settings.offlineVoice));
      setPhrases(await listPackedPhrases(settings.offlineVoice));
      window.dispatchEvent(new Event("echo-voice-pack-installed"));
      setMessage(ru ? "Готово. Записанные фразы доступны без интернета." : "Ready. Recorded phrases are available offline.");
    } catch {
      setMessage(ru ? "Не удалось скачать. Проверьте интернет и повторите." : "Download failed. Check connection and retry.");
    } finally { setBusy(false); }
  }
  return <section id="offline-pack" className="panel">
    <h2>ECHO Offline Voice Pack · RU</h2>
    <p>{ru ? "Готовые русские слова и фразы. Выберите и скачайте голос отдельно. Без загрузки модели и без системного голоса для записанных фраз." : "Prerecorded Russian words and phrases. Choose and download each voice separately. Recorded phrases do not need a model or device voice."}</p>
    <label>{ru ? "Голос аудиобазы" : settings.language === "be" ? "Голас аўдыябазы" : "Offline pack voice"}
      <select disabled={busy} value={settings.offlineVoice} onChange={e => onVoiceChange(e.target.value as OfflineVoice)}>
        <option value="male">{ru ? "Мужской — 199 фраз" : "Male — 199 phrases"}</option>
        <option value="female">{ru ? "Женский — 197 фраз" : "Female — 197 phrases"}</option>
      </select>
    </label>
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
