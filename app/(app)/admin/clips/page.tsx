import { readFile } from "node:fs/promises";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { parseSubtitles, type Film } from "@/lib/clips";
import sintel from "@/content/clips/sintel.json";
import { ClipStudy } from "./ClipStudy";

async function empower(part: number): Promise<Film> {
  const base = `/video/empower/unit1/part-${part}`;
  const cues = parseSubtitles(
    await readFile(process.cwd() + "/public" + base + ".vtt", "utf8"),
  );
  const translations = (
    await readFile(process.cwd() + `/content/clips/empower-${part}.txt`, "utf8")
  )
    .trim()
    .split(/\r?\n/);
  if (translations.length !== cues.length)
    throw new Error("Проверьте переводы " + base);
  return {
    title:
      part === 1
        ? "Empower · Неожиданная встреча"
        : "Empower · Планы на выходные",
    src: base + ".mp4",
    cues: cues.map((cue, i) => ({ ...cue, translation: translations[i] })),
  };
}

export default async function ClipsPage() {
  await requireAdmin();
  const episodes = await Promise.all([empower(1), empower(2)]);
  return (
    <div className="space-y-5">
      <Link href="/admin" className="text-sm text-brand-600">
        ← Админка
      </Link>
      <ClipStudy films={[...sintel, ...episodes]} />
      <p className="text-xs text-ink-500">
        Фрагменты «Sintel» с переводом · © copyright Blender Foundation |{" "}
        <a className="underline" href="https://durian.blender.org/">
          durian.blender.org
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by/3.0/"
        >
          CC BY 3.0
        </a>
      </p>
    </div>
  );
}
