import { useState } from "react";

// Official clips. The keywords describe scenes, not time-aligned transcripts.
const scenes = [
  ["Friends · Друзья", "We were on a break", "EGhHyaqZj40"],
  ["Friends · Друзья", "Pivot · couch · move", "njgfomF51fg"],
  ["The Office · Офис", "That's what she said", "dBUGfs9rwms"],
  [
    "The Big Bang Theory · Теория большого взрыва",
    "Sheldon's spot · seat · couch",
    "DdusTjDvLtM",
  ],
  [
    "Brooklyn Nine-Nine · Бруклин 9-9",
    "I want it that way · lineup",
    "HlBYdiXdUa8",
  ],
  [
    "Stranger Things · Очень странные дела",
    "Eleven and Max · friendship",
    "kqiDy4vfwZw",
  ],
  [
    "Harry Potter · Гарри Поттер",
    "You're a wizard, Harry · magic",
    "nnD8FKXzIGs",
  ],
  ["Titanic · Титаник", "I'm the king of the world", "UE5KcYjO5d8"],
  ["The Matrix · Матрица", "Red pill or blue pill · choice", "ky7ksownEEE"],
  ["The Terminator · Терминатор", "I'll be back", "jHiZNeADqKs"],
  ["Avengers: Endgame · Мстители", "I am Iron Man", "yy98fTCa8SM"],
  [
    "Forrest Gump · Форрест Гамп",
    "Life is like a box of chocolates",
    "vdtqSaJO-iM",
  ],
  ["Frozen · Холодное сердце", "Do you want to build a snowman", "TeQ_TTyLGMs"],
  ["Toy Story · История игрушек", "You've got a friend in me", "1MPZRcyTrcU"],
  ["Zootopia · Зверополис", "Sloth · slow · DMV · joke", "_e2duGWYwxg"],
  ["Finding Nemo · В поисках Немо", "Just keep swimming", "AsemWIZUk4k"],
  ["Shrek · Шрек", "Ogres are like onions · layers", "LEmFWRWLeGU"],
  ["Inside Out · Головоломка", "Take her to the moon for me", "_cvMjCNFeMU"],
  [
    "Kung Fu Panda · Кунг-фу Панда",
    "Secret ingredient · special",
    "rHvCQEr_ETk",
  ],
  ["The Lion King · Король Лев", "Hakuna Matata · no worries", "0MxulhivCvI"],
  ["Moana · Моана", "You're welcome · music video", "0DLzyvT4eUo"],
];

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
export function matches(query: string) {
  const key = normalize(query);
  return scenes.filter(([title, keywords]) =>
    normalize(title + " " + keywords).includes(key),
  );
}

export function Scenes({ query, clear }: { query: string; clear: () => void }) {
  const options = matches(query);
  const [selected, select] = useState("");
  const current = options.find((s) => s[2] === selected) ?? options[0];
  return (
    <section className="card space-y-4 p-4">
      <p className="text-sm text-ink-600">
        Поиск по названию, ключевым словам и выбранным фразам. Английские
        субтитры включаются, если они доступны на YouTube.
      </p>
      {query && (
        <button className="btn-ghost btn-sm" onClick={clear}>
          Все сцены · {scenes.length}
        </button>
      )}
      {current ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div>
            <iframe
              key={current[2]}
              title={current[0]}
              className="aspect-video min-h-[200px] w-full rounded-xl bg-black"
              allowFullScreen
              allow="encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              src={`https://www.youtube-nocookie.com/embed/${current[2]}?cc_load_policy=1&cc_lang_pref=en&playsinline=1`}
            />
            <h2 className="mt-4 font-semibold">{current[0]}</h2>
            <p className="my-2">{current[1]}</p>
            <a
              className="text-sm text-brand-600 underline"
              href={"https://www.youtube.com/watch?v=" + current[2]}
              target="_blank"
              rel="noreferrer"
            >
              Открыть на YouTube ↗
            </a>
          </div>
          <div className="max-h-[30rem] overflow-auto">
            {options.map(([title, text, id]) => (
              <button
                key={id}
                onClick={() => select(id)}
                aria-current={current[2] === id}
                className="block w-full cursor-pointer rounded-xl p-3 text-left hover:bg-ink-50 aria-current:bg-brand-50"
              >
                <span className="block text-xs text-ink-500">{title}</span>
                {text}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p>В подборке нет такой сцены. Попробуйте поиск по репликам.</p>
      )}
    </section>
  );
}
