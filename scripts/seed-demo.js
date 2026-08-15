// Fills a fresh database with sample bookmarks for local demos.
// Usage: LINKSTASH_DB=demo.db node scripts/seed-demo.js
import { addBookmark, openDb } from "../lib/db.js";

const db = openDb();

const bookmarks = [
  { url: "https://sqlite.org/wal.html", title: "Write-Ahead Logging", tags: ["sqlite", "databases"], notes: "Why WAL mode is almost always what you want for a single-writer app." },
  { url: "https://nodejs.org/api/sqlite.html", title: "node:sqlite documentation", tags: ["node", "sqlite"] },
  { url: "https://www.sqlite.org/fts5.html", title: "SQLite FTS5 Extension", tags: ["sqlite", "search"], notes: "Full-text search without running a search server." },
  { url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API", title: "Fetch API - MDN", tags: ["javascript", "reference"] },
  { url: "https://www.tradovate.com/resources/api/", title: "Tradovate API resources", tags: ["trading", "reference"] },
  { url: "https://grugbrain.dev/", title: "The Grug Brained Developer", tags: ["essays"], notes: "Complexity very, very bad." },
  { url: "https://jvns.ca/blog/2024/02/16/popular-git-config-options/", title: "Popular git config options", tags: ["git", "reference"] },
  { url: "https://use-the-index-luke.com/", title: "Use The Index, Luke", tags: ["databases", "performance"], notes: "SQL indexing explained properly. Re-read before every schema change." },
  { url: "https://12factor.net/config", title: "The Twelve-Factor App: Config", tags: ["essays", "ops"] },
  { url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout", title: "CSS grid layout - MDN", tags: ["css", "reference"] },
];

for (const b of bookmarks) {
  addBookmark(db, b);
}
console.log(`seeded ${bookmarks.length} bookmarks`);
