import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  dialogueResults,
  titles,
  words,
  type DialoguePage,
} from "@/lib/dialogue";

export async function GET(request: Request) {
  if ((await getCurrentUser())?.role !== "ADMIN")
    return new Response(null, { status: 403 });
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  const title = params.get("title") || "";
  const cursor = Number(params.get("cursor") || 0);
  const tokens = words(query).map((w) => w.word);
  if (
    !tokens.length ||
    query.length > 120 ||
    !Number.isSafeInteger(cursor) ||
    cursor < 0 ||
    cursor > 10000000 ||
    (title && !Object.hasOwn(titles, title))
  )
    return new Response(null, { status: 400 });
  const phrase = " " + tokens.join(" ") + " ";
  // One cursor packs the result document and the matching line within it.
  const doc = Math.floor(cursor / 10000);
  const rows = await prisma.$queryRaw<{ id: string; cues: string }[]>`
 SELECT id,cues FROM "DialogueIndex"
 WHERE (${title}='' OR split_part(id,':',1)=${title})
 AND strpos("searchText",${phrase})>0
 ORDER BY row_number() OVER (PARTITION BY split_part(id,':',1) ORDER BY id), id LIMIT 6 OFFSET ${doc}`;
  const page: DialoguePage = { items: [], next: null };
  for (const [i, row] of rows.entries()) {
    const start = i === 0 ? cursor % 10000 : 0;
    if (i === 5) {
      page.next = (doc + i) * 10000;
      break;
    }
    const results = dialogueResults(row.id, JSON.parse(row.cues), tokens);
    if (start >= results.length) continue;
    const count = Math.min(30 - page.items.length, results.length - start);
    page.items.push(...results.slice(start, start + count));
    if (start + count < results.length) {
      page.next = (doc + i) * 10000 + start + count;
      break;
    }
  }
  return Response.json(page, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
