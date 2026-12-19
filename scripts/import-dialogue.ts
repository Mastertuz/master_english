// node --env-file=.env --import tsx scripts/import-dialogue.ts /path/to/opus-en
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";
import { pgConnectionString } from "../lib/db-url";
import { dialogueText, titles } from "../lib/dialogue";
import type { Cue } from "../lib/clips";

function seconds(value: string) {
  return value
    .replace(",", ".")
    .split(":")
    .reduce((n, s) => n * 60 + Number(s), 0);
}
function parse(xml: string) {
  const cues: Cue[] = [];
  for (const m of xml.matchAll(
    /<time id="T(\d+)S" value="([^"]+)"[^>]*>([\s\S]*?)<time id="T\1E" value="([^"]+)"/g,
  )) {
    const start = seconds(m[2]),
      end = seconds(m[4]);
    const text = Array.from(
      m[3].matchAll(/<w\b[^>]*>([^<]*)<\/w>/g),
      (w) => w[1],
    )
      .join(" ")
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .replace(/\[[^\]]*\]/g, "")
      .replace(/\s+([.,!?;:’'])/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    if (end > start && start >= 0 && end < 18000 && /[a-z0-9]/i.test(text))
      cues.push({ start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}
async function run() {
  const dir = process.argv[2];
  const docs = new Map<string, Cue[]>();
  for (const name of readdirSync(dir).sort()) {
    const m = name.match(/^(\d+)(?:_(\d+)_(\d+)_(\d+))?\.xml$/);
    if (!m) continue;
    const key = m[2] || m[1];
    if (
      !titles[key] ||
      (!m[2] &&
        ["108778", "386676", "898266", "2467372", "4574334"].includes(key))
    )
      continue;
    const id = m[2]
      ? [key, m[3].padStart(2, "0"), m[4].padStart(2, "0")].join(":")
      : key;
    const cues = parse(readFileSync(join(dir, name), "utf8"));
    if (cues.length < 100) throw Error(name);
    if (cues.length > (docs.get(id)?.length ?? 0)) docs.set(id, cues);
  }
  console.log(
    docs.size,
    Array.from(docs.values()).reduce((n, c) => n + c.length, 0),
  );
  if (!docs.size || !process.argv.includes("--write")) return;
  const client = new Client({
    connectionString: pgConnectionString(process.env.DATABASE_URL!),
  });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      'CREATE TABLE IF NOT EXISTS "DialogueIndex" ("id" text PRIMARY KEY, "searchText" text NOT NULL, "cues" text NOT NULL)',
    );
    const rows = Array.from(docs, ([id, cues]) => ({
      id,
      searchText: dialogueText(cues),
      cues: JSON.stringify(cues),
    }));
    for (let i = 0; i < rows.length; i += 40) {
      await client.query(
        'INSERT INTO "DialogueIndex" SELECT * FROM json_populate_recordset(NULL::"DialogueIndex",$1::json) ON CONFLICT ("id") DO UPDATE SET "searchText"=EXCLUDED."searchText","cues"=EXCLUDED."cues"',
        [JSON.stringify(rows.slice(i, i + 40))],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    await client.end();
  }
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
