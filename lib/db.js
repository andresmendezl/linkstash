import { DatabaseSync } from "node:sqlite";

export function openDb(path = process.env.LINKSTASH_DB ?? "linkstash.db") {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY,
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tags (
      bookmark_id INTEGER NOT NULL REFERENCES bookmarks(id) ON DELETE CASCADE,
      tag TEXT NOT NULL,
      PRIMARY KEY (bookmark_id, tag)
    );
    CREATE INDEX IF NOT EXISTS idx_tags_tag ON tags(tag);
    CREATE VIRTUAL TABLE IF NOT EXISTS bookmarks_fts USING fts5(
      title, notes, url, content='bookmarks', content_rowid='id'
    );
    CREATE TRIGGER IF NOT EXISTS bookmarks_ai AFTER INSERT ON bookmarks BEGIN
      INSERT INTO bookmarks_fts(rowid, title, notes, url)
      VALUES (new.id, new.title, new.notes, new.url);
    END;
    CREATE TRIGGER IF NOT EXISTS bookmarks_ad AFTER DELETE ON bookmarks BEGIN
      INSERT INTO bookmarks_fts(bookmarks_fts, rowid, title, notes, url)
      VALUES ('delete', old.id, old.title, old.notes, old.url);
    END;
    CREATE TRIGGER IF NOT EXISTS bookmarks_au AFTER UPDATE ON bookmarks BEGIN
      INSERT INTO bookmarks_fts(bookmarks_fts, rowid, title, notes, url)
      VALUES ('delete', old.id, old.title, old.notes, old.url);
      INSERT INTO bookmarks_fts(rowid, title, notes, url)
      VALUES (new.id, new.title, new.notes, new.url);
    END;
  `);
  return db;
}

function normalizeTags(tags) {
  return [...new Set((tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

export function addBookmark(db, { url, title, notes = "", tags = [] }) {
  const result = db
    .prepare("INSERT INTO bookmarks (url, title, notes, created_at) VALUES (?, ?, ?, ?)")
    .run(url, title, notes, Date.now());
  const id = Number(result.lastInsertRowid);
  const insertTag = db.prepare("INSERT INTO tags (bookmark_id, tag) VALUES (?, ?)");
  for (const tag of normalizeTags(tags)) insertTag.run(id, tag);
  return id;
}

export function deleteBookmark(db, id) {
  db.prepare("DELETE FROM tags WHERE bookmark_id = ?").run(id);
  return db.prepare("DELETE FROM bookmarks WHERE id = ?").run(id).changes > 0;
}

/**
 * List bookmarks, optionally filtered by FTS query and/or a tag.
 * FTS input is wrapped in quotes per term so users can type freely
 * without hitting fts5 syntax errors.
 */
export function listBookmarks(db, { q, tag } = {}) {
  const params = [];
  let sql;
  if (q) {
    const ftsQuery = q
      .split(/\s+/)
      .filter(Boolean)
      .map((term) => `"${term.replaceAll('"', '""')}"*`)
      .join(" ");
    sql = `SELECT b.* FROM bookmarks_fts f JOIN bookmarks b ON b.id = f.rowid
           WHERE bookmarks_fts MATCH ?`;
    params.push(ftsQuery);
  } else {
    sql = "SELECT b.* FROM bookmarks b WHERE 1=1";
  }
  if (tag) {
    sql += " AND EXISTS (SELECT 1 FROM tags t WHERE t.bookmark_id = b.id AND t.tag = ?)";
    params.push(tag.toLowerCase());
  }
  sql += " ORDER BY b.created_at DESC LIMIT 200";

  const rows = db.prepare(sql).all(...params);
  const tagStmt = db.prepare("SELECT tag FROM tags WHERE bookmark_id = ? ORDER BY tag");
  return rows.map((row) => ({ ...row, tags: tagStmt.all(row.id).map((t) => t.tag) }));
}

export function tagCounts(db) {
  return db
    .prepare("SELECT tag, COUNT(*) AS count FROM tags GROUP BY tag ORDER BY count DESC, tag")
    .all();
}
