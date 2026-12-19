import type { Cue } from "./clips";

export const titles: Record<string, string> = {
  "108778": "Friends · Друзья",
  "386676": "The Office · Офис",
  "898266": "The Big Bang Theory · Теория большого взрыва",
  "2467372": "Brooklyn Nine-Nine · Бруклин 9-9",
  "4574334": "Stranger Things · Очень странные дела",
  "241527":
    "Harry Potter and the Philosopher’s Stone · Гарри Поттер и философский камень",
  "120338": "Titanic · Титаник",
  "133093": "The Matrix · Матрица",
  "88247": "The Terminator · Терминатор",
  "4154796": "Avengers: Endgame · Мстители: Финал",
  "109830": "Forrest Gump · Форрест Гамп",
  "2294629": "Frozen · Холодное сердце",
  "114709": "Toy Story · История игрушек",
  "2948356": "Zootopia · Зверополис",
  "266543": "Finding Nemo · В поисках Немо",
  "126029": "Shrek · Шрек",
  "2096673": "Inside Out · Головоломка",
  "441773": "Kung Fu Panda · Кунг-фу Панда",
  "110357": "The Lion King · Король Лев (1994)",
  "6105098": "The Lion King · Король Лев (2019)",
  "3521164": "Moana · Моана",
};
export type DialogueResult = {
  id: string;
  title: string;
  cues: Cue[];
  first: number;
  last: number;
  before: string;
  match: string;
  after: string;
};
export type DialoguePage = { items: DialogueResult[]; next: number | null };

export function words(text: string) {
  return Array.from(text.matchAll(/[a-z0-9]+(?:['’][a-z0-9]+)*/gi), (m) => ({
    word: m[0].toLowerCase().replace(/['’]/g, ""),
    start: m.index,
    end: m.index! + m[0].length,
  }));
}

export function dialogueText(cues: Cue[]) {
  return (
    " " +
    cues
      .map(
        (cue, i) =>
          (i && cue.start - cues[i - 1].end > 2 ? "| " : "") +
          words(cue.text)
            .map((w) => w.word)
            .join(" "),
      )
      .join(" ")
      .replace(/ +/g, " ") +
    " "
  );
}

export function dialogueResults(id: string, cues: Cue[], query: string[]) {
  const [key, season, episode] = id.split(":");
  const title = titles[key] + (season ? " · S" + season + "E" + episode : "");
  const tokens = cues.flatMap((cue, i) =>
    words(cue.text).map((w) => ({ ...w, i })),
  );
  const items: DialogueResult[] = [];
  for (let n = 0; n <= tokens.length - query.length; n++) {
    if (!query.every((word, k) => tokens[n + k].word === word)) continue;
    const a = tokens[n],
      b = tokens[n + query.length - 1];
    if (
      cues
        .slice(a.i + 1, b.i + 1)
        .some((c, k) => c.start - cues[a.i + k].end > 2)
    )
      continue;
    const offset = Math.max(0, a.i - 1);
    const text = cues
      .slice(a.i, b.i + 1)
      .map((c) => c.text)
      .join(" ");
    const end = text.length - cues[b.i].text.length + b.end;
    items.push({
      id,
      title,
      cues: cues.slice(offset, b.i + 2),
      first: a.i - offset,
      last: b.i - offset,
      before: text.slice(0, a.start),
      match: text.slice(a.start, end),
      after: text.slice(end),
    });
    while (tokens[n + 1]?.i === a.i) n++;
  }
  return items;
}
