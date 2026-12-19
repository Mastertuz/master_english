import { readFile } from "node:fs/promises";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  if ((await getCurrentUser())?.role !== "ADMIN")
    return new Response(null, { status: 403 });
  const data = await readFile(process.cwd() + "/content/clips/archive.json.gz");
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Encoding": "gzip",
      "Cache-Control": "private, no-store, no-transform",
    },
  });
}
