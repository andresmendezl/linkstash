import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { addBookmark, deleteBookmark, listBookmarks, openDb, tagCounts } from "./lib/db.js";

const PORT = Number(process.env.PORT ?? 8091);
const PUBLIC_DIR = fileURLToPath(new URL("./public", import.meta.url));
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
};

const db = openDb();

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64 * 1024) throw new Error("body too large");
  }
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  try {
    if (url.pathname === "/api/bookmarks" && req.method === "GET") {
      return json(res, 200, {
        bookmarks: listBookmarks(db, {
          q: url.searchParams.get("q") ?? undefined,
          tag: url.searchParams.get("tag") ?? undefined,
        }),
        tags: tagCounts(db),
      });
    }

    if (url.pathname === "/api/bookmarks" && req.method === "POST") {
      const body = await readBody(req);
      const target = String(body.url ?? "").trim();
      const title = String(body.title ?? "").trim() || target;
      if (!/^https?:\/\//.test(target)) {
        return json(res, 400, { error: "http(s) url required" });
      }
      const tags = String(body.tags ?? "").split(",");
      const id = addBookmark(db, { url: target, title, notes: String(body.notes ?? ""), tags });
      return json(res, 201, { id });
    }

    const del = url.pathname.match(/^\/api\/bookmarks\/(\d+)$/);
    if (del && req.method === "DELETE") {
      return deleteBookmark(db, Number(del[1]))
        ? json(res, 204, {})
        : json(res, 404, { error: "not found" });
    }

    if (req.method === "GET") {
      const path = url.pathname === "/" ? "/index.html" : url.pathname;
      const file = normalize(join(PUBLIC_DIR, path));
      if (!file.startsWith(PUBLIC_DIR)) return json(res, 404, { error: "not found" });
      try {
        const data = await readFile(file);
        res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
        return res.end(data);
      } catch {
        return json(res, 404, { error: "not found" });
      }
    }

    json(res, 405, { error: "method not allowed" });
  } catch (err) {
    json(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`linkstash listening on http://localhost:${PORT}`);
});
