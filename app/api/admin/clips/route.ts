import { readFile } from "node:fs/promises";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: Request) {
  if ((await getCurrentUser())?.role !== "ADMIN")
    return new Response(null, { status: 403 });

  const data = await readFile(process.cwd() + "/content/clips/sintel.mp4");
  const size = data.length;
  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
  });
  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  let start = 0,
    end = size - 1;
  if (range) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(data.subarray(start, end + 1)), {
    status: range ? 206 : 200,
    headers,
  });
}
