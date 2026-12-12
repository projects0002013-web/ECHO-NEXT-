const groups = [
  "water drink thirsty вода воды пить су вада піць",
  "help assistance помоги помощь дапамога көмектес көмек",
  "pain hurt боль болит баліць ауырсыну",
  "toilet bathroom туалет прыбіральня дәретхана",
  "break rest отдых перерыв адпачынак демалыс",
].map((x) => x.split(" "));
const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е").trim();
export function matches(text: string, q: string) {
  const hay = norm(text);
  return norm(q)
    .split(/\s+/)
    .every(
      (word) =>
        hay.includes(word) ||
        groups.some(
          (g) =>
            g.includes(word) &&
            g.some((w) => hay.split(/[^\p{L}]+/u).includes(w)),
        ),
    );
}
export function predict(input: string, phrases: string[]) {
  const prefix = norm(input);
  const counts = new Map<string, number>();
  for (const phrase of phrases) {
    const key = norm(phrase);
    if (!key.startsWith(prefix) || key === prefix) continue;
    const end = phrase
      .trim()
      .slice(prefix.length)
      .match(/^\s*\S+/)?.[0];
    const result = prefix && end ? input.trim() + end : phrase;
    counts.set(result, (counts.get(result) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map((x) => x[0]);
}
export const boards = {
  en: [
    "Yes",
    "No",
    "I don’t know",
    "Help me",
    "School",
    "Hospital",
    "Shop",
    "Transport",
    "Home",
    "I",
    "need",
    "want",
    "water",
    "a break",
    "Please explain again",
    "I am in pain",
    "How much is this?",
    "Where is my stop?",
    "I want to rest",
    "Please call emergency services",
  ],
  ru: [
    "Да",
    "Нет",
    "Не знаю",
    "Помоги",
    "Школа",
    "Больница",
    "Магазин",
    "Транспорт",
    "Дом",
    "Я",
    "мне нужно",
    "хочу",
    "воды",
    "отдохнуть",
    "Объясните ещё раз",
    "Мне больно",
    "Сколько это стоит?",
    "Где моя остановка?",
    "Я хочу отдохнуть",
    "Вызовите экстренную службу",
  ],
  be: [
    "Так",
    "Не",
    "Не ведаю",
    "Дапамажы",
    "Школа",
    "Бальніца",
    "Крама",
    "Транспарт",
    "Дом",
    "Я",
    "мне трэба",
    "хачу",
    "вады",
    "адпачыць",
    "Растлумачце яшчэ раз",
    "Мне баліць",
    "Колькі гэта каштуе?",
    "Дзе мой прыпынак?",
    "Я хачу адпачыць",
    "Выклічце экстранную службу",
  ],
  kk: [
    "Иә",
    "Жоқ",
    "Білмеймін",
    "Көмектес",
    "Мектеп",
    "Аурухана",
    "Дүкен",
    "Көлік",
    "Үй",
    "Мен",
    "маған",
    "су",
    "демалыс",
    "керек",
    "Қайта түсіндіріңізші",
    "Ауырып тұрмын",
    "Бұл қанша тұрады?",
    "Менің аялдамам қайда?",
    "Демалғым келеді",
    "Жедел қызметті шақырыңызшы",
  ],
};
