import { useEffect, useState, type ComponentType } from "react";
import { titles, type DialoguePage, type DialogueResult } from "@/lib/dialogue";
import type { searchClips } from "@/lib/clips";
import { SpeakButton } from "@/components/ui/SpeakButton";

type Props = {
  player: ComponentType<{
    hit: ReturnType<typeof searchClips>[number];
    loop: boolean;
    speed: number;
    context: boolean;
    captions: string;
  }>;
};
function stamp(seconds: number) {
  return new Date(seconds * 1000).toISOString().slice(11, 19);
}
function Line({ item }: { item: DialogueResult }) {
  return (
    <>
      {item.before}
      <mark className="rounded bg-amber-100 px-0.5 text-amber-900">
        {item.match}
      </mark>
      {item.after}
    </>
  );
}

export function DialogueSearch({ query, player }: Props & { query: string }) {
  const [title, setTitle] = useState("");
  const [files] = useState(() => new Map<string, string>());
  useEffect(() => {
    const map = files;
    return () => {
      map.forEach((url) => URL.revokeObjectURL(url));
      map.clear();
    };
  }, [files]);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Фильм или сериал"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="field min-w-0 sm:max-w-sm"
        >
          <option value="">Все фильмы и сериалы</option>
          {Object.entries(titles)
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
        </select>
        <span className="text-sm text-ink-500">
          Английские субтитры ·{" "}
          <a
            className="underline"
            href="https://opus.nlpl.eu/datasets/OpenSubtitles"
          >
            OPUS
          </a>{" "}
          /{" "}
          <a className="underline" href="https://www.opensubtitles.org/">
            OpenSubtitles
          </a>
        </span>
      </div>
      {/[a-z0-9]/i.test(query) ? (
        <Results
          key={title + ":" + query}
          query={query}
          title={title}
          files={files}
          player={player}
        />
      ) : (
        <p>
          Введите английское слово или фразу, например <b>never mind</b>.
        </p>
      )}
    </section>
  );
}

function Results({
  query,
  title,
  files,
  player: Player,
}: Props & { query: string; title: string; files: Map<string, string> }) {
  const [items, setItems] = useState<DialogueResult[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [request, setRequest] = useState({ cursor: 0 });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selected, select] = useState(0);
  const [context, setContext] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [version, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q: query,
          title,
          cursor: String(request.cursor),
        });
        const response = await fetch("/api/admin/clips/dialogue?" + params, {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const page: DialoguePage = await response.json();
        if (!controller.signal.aborted) {
          setItems((old) => old.concat(page.items));
          setNext(page.next);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, query, title]);
  const item = items[selected];
  const src = item && files.get(item.id);
  const first = item?.cues[item.first];
  const cue =
    item && item.first === item.last
      ? first
      : item && {
          start: first.start,
          end: item.cues[item.last].end,
          text: item.before + item.match + item.after,
        };
  const hit = item &&
    src && {
      film: { title: item.title, src, cues: item.cues },
      index: item.first,
      last: item.last,
      cue,
      match: item.match,
      offset: item.before.length,
    };
  return (
    <>
      {item && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-2 p-4">
              <h2 className="font-semibold">{item.title}</h2>
              <span className="text-sm tabular-nums text-ink-500">
                {stamp(first.start)}
              </span>
            </div>
            {hit && (
              <>
                <Player
                  key={src + ":" + version}
                  hit={hit}
                  loop={loop}
                  speed={speed}
                  context={context}
                  captions="en"
                />
                <div className="flex flex-wrap items-center gap-3 px-4">
                  <label>
                    <input
                      type="checkbox"
                      checked={context}
                      onChange={(event) => setContext(event.target.checked)}
                    />{" "}
                    С контекстом
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={loop}
                      onChange={(e) => setLoop(e.target.checked)}
                    />{" "}
                    По кругу
                  </label>
                  <select
                    aria-label="Скорость"
                    className="bg-white"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                  >
                    {[0.5, 0.75, 1, 1.25].map((s) => (
                      <option key={s} value={s}>
                        {s}×
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div className="space-y-3 p-4" lang="en">
              {item.first > 0 && (
                <p className="text-ink-500">{item.cues[0].text}</p>
              )}
              <div className="flex items-center gap-2">
                <p className="flex-1 text-xl leading-relaxed">
                  <Line item={item} />
                </p>
                <SpeakButton text={cue.text} />
              </div>
              {item.cues[item.last + 1] && (
                <p className="text-ink-500">{item.cues[item.last + 1].text}</p>
              )}
            </div>
            <div className="space-y-3 border-t border-ink-200 p-4">
              <div className="flex flex-wrap gap-2">
                <a
                  className="btn-primary btn-sm"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    "https://www.playphrase.me/#/search?q=" +
                    encodeURIComponent(cue.text)
                  }
                >
                  Искать реплику в PlayPhrase ↗
                </a>
                <label className="btn-ghost btn-sm">
                  {src ? "Заменить видео" : "Открыть свой видеофайл"}
                  <input
                    className="sr-only"
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (src) URL.revokeObjectURL(src);
                      files.set(item.id, URL.createObjectURL(file));
                      refresh((v) => v + 1);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <p className="text-xs text-ink-500">
                Значок динамика включает синтез речи. Для оригинальной сцены
                выберите файл этой серии или фильма. Он останется на устройстве.
                Таймкод зависит от версии видео.
              </p>
            </div>
          </div>
          <div className="card max-h-[34rem] overflow-auto">
            {items.map((result, i) => (
              <button
                key={i}
                className="block w-full cursor-pointer border-b border-ink-100 p-4 text-left hover:bg-ink-50 aria-current:bg-brand-50"
                aria-current={selected === i}
                onClick={() => select(i)}
              >
                <span className="mb-1 block text-xs text-ink-500">
                  {result.title} · {stamp(result.cues[result.first].start)}
                </span>
                <Line item={result} />
              </button>
            ))}
          </div>
        </div>
      )}
      {loading ? (
        <p role="status">Ищем в субтитрах…</p>
      ) : failed || next !== null ? (
        <button
          className="btn-ghost"
          onClick={() => {
            setRequest({ cursor: failed ? request.cursor : next! });
            setFailed(false);
            setLoading(true);
          }}
        >
          {failed ? "Не удалось загрузить. Повторить" : "Ещё совпадения"}
        </button>
      ) : !item ? (
        <p className="card p-5">
          Такой реплики нет в выбранных субтитрах. Попробуйте более короткую
          фразу.
        </p>
      ) : null}
    </>
  );
}
