export type Cue = {
  start: number;
  end: number;
  text: string;
  translation?: string;
};
export type Film = { title: string; src: string; cues: Cue[] };

function seconds(time: string) {
  return time
    .replace(",", ".")
    .split(":")
    .reduce((total, value) => total * 60 + Number(value), 0);
}

export function parseSubtitles(input: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of input
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n[ \t]*\n+/)) {
    const lines = block.split("\n");
    const i = lines.findIndex((line) => line.includes("-->"));
    if (i < 0 || i > 1) continue;
    const match = lines[i]
      .trim()
      .match(
        /^((?:\d+:)?\d{2}:\d{2}[.,]\d{3})\s+-->\s+((?:\d+:)?\d{2}:\d{2}[.,]\d{3})(?:\s|$)/,
      );
    if (!match) continue;
    const start = seconds(match[1]);
    const end = seconds(match[2]);
    const text = lines
      .slice(i + 1)
      .join(" ")
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
    if (text && end > start && Number.isFinite(end))
      cues.push({ start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function searchClips(films: Film[], query: string) {
  const words = query.replace(/’/g, "'").match(/[\p{L}\d']+/gu);
  if (!words && query.trim()) return [];
  const pattern =
    words &&
    new RegExp(
      "(?<![\\p{L}\\d])" +
        words
          .map((word) => word.replaceAll("'", "['’]"))
          .join("[^\\p{L}\\d]+") +
        "(?![\\p{L}\\d])",
      "iu",
    );
  return films.flatMap((film) =>
    film.cues.flatMap((cue, index) => {
      const hit = pattern?.exec(cue.text);
      if (pattern && !hit && !pattern.test(cue.translation ?? "")) return [];
      return [
        { film, cue, index, match: hit?.[0] ?? "", offset: hit?.index ?? 0 },
      ];
    }),
  );
}
