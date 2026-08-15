# linkstash

Self-hosted bookmark manager. Tags, notes, and proper full-text search
via SQLite FTS5 — no search server, no dependencies, one Node process.

![linkstash](docs/screenshot.png)

## Why

Browser bookmarks don't survive browser switches well, and every hosted
bookmarking service I've used has either died or moved to a subscription.
This is the boring alternative: a SQLite file you own, behind a UI that
loads instantly.

## Running it

Requires Node 22.5+ (built-in `node:sqlite`).

```
git clone https://github.com/andresmendezl/linkstash
cd linkstash
node server.js
```

Open http://localhost:8091. Everything is stored in `linkstash.db`;
copy that file and you've migrated. `npm run seed` fills a database
with sample bookmarks if you want to poke at the UI first.

## Search

Search is backed by an FTS5 index over title, notes, and URL, kept in
sync with triggers. Terms are prefix-matched, so `sqli` finds `sqlite`:

![search results](docs/search.png)

User input is quoted per-term before hitting FTS5, so searches with
`"`, `-`, or other operator characters don't blow up with syntax errors —
typing anything into the box is always safe.

## API

```
GET    /api/bookmarks?q=wal&tag=sqlite    filtered list + tag counts
POST   /api/bookmarks                     {"url", "title", "notes", "tags": "a, b"}
DELETE /api/bookmarks/:id
```

## Notes

- Tags are normalized to lowercase and deduplicated on write.
- The list endpoint caps at 200 rows; narrow with search or a tag.
- No auth, same deal as any single-user self-hosted tool: keep it on
  localhost or put a reverse proxy in front.

## License

MIT
