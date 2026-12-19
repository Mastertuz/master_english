"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { parseSubtitles, searchClips, type Film } from "@/lib/clips";

type Hit = ReturnType<typeof searchClips>[number];

export function ClipStudy({ films }: { films: Film[] }) {
  const [local, setLocal] = useState<Film>();
  const [error, setError] = useState("");
  const [query, setQuery] = useState("searching for");
  const [source, setSource] = useState("");
  const [position, setPosition] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const library = useMemo(
    () => (local ? [...films, local] : films),
    [films, local],
  );
  const hits = useMemo(
    () =>
      searchClips(
        library.filter((f) => !source || f.src === source),
        query,
      ),
    [library, query, source],
  );
  const hit = hits[position];
  const pageStart = Math.floor(position / 40) * 40;

  useEffect(
    () => () => {
      if (local) URL.revokeObjectURL(local.src);
    },
    [local],
  );

  function search(text: string, src = source) {
    setPosition(0);
    setQuery(text);
    setSource(src);
  }

  async function load(form: HTMLFormElement) {
    const data = new FormData(form);
    const video = data.get("video");
    const subtitles = data.get("subtitles");
    if (!(video instanceof File && subtitles instanceof File)) return;
    try {
      if (subtitles.size > 5000000) throw new Error();
      const cues = parseSubtitles(await subtitles.text());
      if (!cues.length) throw new Error();
      const src = URL.createObjectURL(video);
      setLocal({ title: video.name, src, cues });
      search("", src);
      setError("");
      form.closest("details")?.removeAttribute("open");
    } catch {
      setError(
        "Не удалось прочитать субтитры. Выберите SRT или VTT в UTF-8 до 5 МБ.",
      );
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Слова в кино</h1>
        <button className="btn-ghost btn-sm" onClick={() => search("", "")}>
          Все реплики · {library.reduce((n, f) => n + f.cues.length, 0)}
        </button>
      </div>
      <details className="card p-4">
        <summary className="cursor-pointer font-medium text-brand-600">
          Открыть свой фильм, сериал или мультфильм
        </summary>
        <p className="my-3 text-sm text-ink-500">
          Выберите видео и подходящие английские субтитры. Файлы не загружаются
          на сервер. После обновления страницы их нужно выбрать снова.
          Выделенный для перевода текст обрабатывается словарём сайта.
        </p>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void load(e.currentTarget);
          }}
        >
          <label className="min-w-0 flex-auto">
            Видео
            <input
              className="field"
              required
              name="video"
              type="file"
              accept="video/mp4,video/webm"
            />
          </label>
          <label className="min-w-0 flex-auto">
            Субтитры
            <input
              className="field"
              required
              name="subtitles"
              type="file"
              accept=".srt,.vtt"
            />
          </label>
          <button className="btn-primary">Открыть</button>
        </form>
        {error && (
          <p role="alert" className="hint">
            {error}
          </p>
        )}
      </details>
      <div className="grid gap-3 sm:grid-cols-[1fr_18rem]">
        <input
          className="field min-w-0"
          type="search"
          maxLength={120}
          aria-label="Поиск по репликам"
          placeholder="Слово или фраза на английском или русском"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Источник"
          className="field min-w-0"
          value={source}
          onChange={(e) => search(query, e.target.value)}
        >
          <option value="">Все видео</option>
          {library.map((f) => (
            <option key={f.src} value={f.src}>
              {f.title}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          "searching for",
          "come on",
          "alone",
          "nice to meet you",
          "by the way",
          "weekend",
          "встретиться",
        ].map((text) => (
          <button
            key={text}
            className={`btn-sm ${query === text ? "btn-primary" : "btn-ghost"}`}
            onClick={() => search(text, "")}
          >
            {text}
          </button>
        ))}
      </div>
      {!hit ? (
        <div className="card p-6 text-center">
          <p>
            Совпадений нет. Попробуйте другую форму слова или выберите другое
            видео.
          </p>
          <button className="btn-ghost mt-3" onClick={() => search("", "")}>
            Сбросить поиск
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="card min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="truncate text-sm font-medium">
                {hit.film.title}
              </span>
              <div className="flex shrink-0 items-center gap-2 text-sm">
                <button
                  aria-label="Предыдущая реплика"
                  className="btn-ghost btn-sm"
                  disabled={!position}
                  onClick={() => setPosition(position - 1)}
                >
                  ←
                </button>
                {position + 1} / {hits.length}
                <button
                  aria-label="Следующая реплика"
                  className="btn-ghost btn-sm"
                  disabled={position + 1 >= hits.length}
                  onClick={() => setPosition(position + 1)}
                >
                  →
                </button>
              </div>
            </div>
            <Player key={hit.film.src} hit={hit} loop={loop} speed={speed} />
            <div className="flex flex-wrap items-center gap-4 px-4 pb-4 text-sm">
              <select
                className="rounded-lg border border-ink-200 bg-white p-2"
                aria-label="Скорость"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                {[0.5, 0.75, 1, 1.25].map((s) => (
                  <option value={s} key={s}>
                    {s}×
                  </option>
                ))}
              </select>
              <label>
                <input
                  type="checkbox"
                  checked={loop}
                  onChange={(e) => setLoop(e.target.checked)}
                />{" "}
                По кругу
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={quiz}
                  onChange={(e) => setQuiz(e.target.checked)}
                />{" "}
                На слух
              </label>
            </div>
            <Transcript
              key={JSON.stringify([source, query, position, quiz])}
              hit={hit}
              quiz={quiz}
            />
          </div>
          <aside className="card min-w-0 overflow-hidden">
            <h2 className="border-b border-ink-200 p-4 font-semibold">
              Найдено реплик · {hits.length}
            </h2>
            <div key={pageStart} className="max-h-[34rem] overflow-auto">
              {hits.slice(pageStart, pageStart + 40).map((item, i) => (
                <button
                  key={item.film.src + ":" + item.index}
                  onClick={() => setPosition(pageStart + i)}
                  aria-current={hit === item}
                  className="block w-full cursor-pointer border-b border-ink-100 p-4 text-left hover:bg-ink-50 aria-current:bg-brand-50"
                >
                  <span className="mb-1 block truncate text-xs text-ink-500">
                    {item.film.title} · {Math.floor(item.cue.start / 60)}:
                    {String(Math.floor(item.cue.start % 60)).padStart(2, "0")}
                  </span>
                  {quiz ? (
                    "Реплика " + (item.index + 1)
                  ) : (
                    <Highlighted hit={item} />
                  )}
                </button>
              ))}
            </div>
            {hits.length > 40 && (
              <div className="flex justify-between p-3">
                <button
                  className="btn-ghost btn-sm"
                  disabled={position < 40}
                  onClick={() => setPosition(pageStart - 40)}
                >
                  ← Назад
                </button>
                <button
                  className="btn-ghost btn-sm"
                  disabled={pageStart + 40 >= hits.length}
                  onClick={() => setPosition(pageStart + 40)}
                >
                  Ещё →
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

function Highlighted({ hit: { cue, match, offset } }: { hit: Hit }) {
  if (!match) return cue.text;
  return (
    <>
      {cue.text.slice(0, offset)}
      <mark className="rounded bg-amber-100 px-0.5 text-amber-900">
        {match}
      </mark>
      {cue.text.slice(offset + match.length)}
    </>
  );
}

function Transcript({ hit, quiz }: { hit: Hit; quiz: boolean }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState("");
  const [show, setShow] = useState(!quiz);
  const clean = (value: string) =>
    value
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim();
  return (
    <div className="border-t border-ink-200 p-5">
      {quiz && (
        <form
          className="mb-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const ok = !!clean(answer) && clean(answer) === clean(hit.cue.text);
            setResult(ok ? "Верно!" : "Попробуйте ещё раз.");
            setShow(ok);
          }}
        >
          <label className="label">
            Запишите всю реплику на слух
            <input
              required
              className="field mt-2"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                setResult("");
              }}
            />
          </label>
          <button className="btn-primary btn-sm">Проверить</button>{" "}
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setShow(true)}
          >
            Показать ответ
          </button>
          <p role="status">{result}</p>
        </form>
      )}
      {show && (
        <>
          <p
            lang="en"
            className="wrap-anywhere text-xl font-medium leading-relaxed"
          >
            <Highlighted hit={hit} />
          </p>
          {hit.cue.translation && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-brand-600">
                Перевод
              </summary>
              <p className="mt-2">{hit.cue.translation}</p>
            </details>
          )}
          <p className="mt-4 text-xs text-ink-500">
            Выделите слово или фразу до пяти слов, чтобы увидеть перевод и
            добавить в словарь.
          </p>
        </>
      )}
    </div>
  );
}

function Player({
  hit: { cue, film, index },
  loop,
  speed,
}: {
  hit: Hit;
  loop: boolean;
  speed: number;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const start = Math.max(
    0,
    cue.start - 0.12,
    Math.min(cue.start, film.cues[index - 1]?.end ?? 0),
  );
  const end = Math.max(
    cue.end,
    Math.min(cue.end + 0.15, film.cues[index + 1]?.start ?? Infinity),
  );

  useEffect(() => {
    const video = ref.current!;
    video.pause();
    const seek = () => {
      video.currentTime = start;
    };
    if (video.readyState >= 1) seek();
    video.addEventListener("loadedmetadata", seek);
    return () => video.removeEventListener("loadedmetadata", seek);
  }, [start, end]);

  useEffect(() => {
    const video = ref.current!;
    video.playbackRate = speed;
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (video.currentTime >= end || video.ended) {
        video.currentTime = start;
        if (!loop) video.pause();
      }
    }, 30);
    return () => window.clearInterval(timer);
  }, [start, end, speed, loop, playing]);

  function play(restart: boolean) {
    const video = ref.current!;
    if (!restart && !video.paused) return video.pause();
    setError("");
    if (video.readyState && start >= video.duration) {
      setError("Реплика за пределами видео. Проверьте субтитры.");
      return;
    }
    if (restart || video.currentTime < start || video.currentTime >= end)
      video.currentTime = start;
    video.playbackRate = speed;
    video.play().catch((err) => {
      if (err.name !== "AbortError")
        setError(
          "Не удалось запустить видео. Проверьте формат и доступ к файлу.",
        );
    });
  }

  return (
    <>
      <button
        className="relative block w-full cursor-pointer bg-black"
        aria-label={playing ? "Пауза" : "Слушать реплику"}
        onClick={() => play(false)}
      >
        <video
          playsInline
          preload="metadata"
          ref={ref}
          src={film.src}
          className="aspect-video w-full object-contain"
          onError={() =>
            setError(
              "Не удалось загрузить видео. Попробуйте обновить страницу или выбрать MP4 (H.264).",
            )
          }
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            if (loop) play(true);
          }}
        />
        {!playing && (
          <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-black/60 pl-1 text-2xl text-[#fff]">
            ▶
          </span>
        )}
      </button>
      {error && (
        <p role="alert" className="hint px-4">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2 p-4">
        <button className="btn-primary" onClick={() => play(false)}>
          {playing ? "Пауза" : "Слушать"}
        </button>
        <button className="btn-ghost" onClick={() => play(true)}>
          ↻ Сначала
        </button>
      </div>
    </>
  );
}
