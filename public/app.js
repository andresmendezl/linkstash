const state = { q: "", tag: null };

const bookmarksEl = document.getElementById("bookmarks");
const tagsEl = document.getElementById("tags");
const searchEl = document.getElementById("search");
const addForm = document.getElementById("add-form");

function host(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  Object.assign(node, attrs);
  if (text != null) node.textContent = text;
  return node;
}

function renderTags(tags) {
  tagsEl.innerHTML = "";
  const all = el("a", { href: "#", className: state.tag == null ? "active" : "" }, "All bookmarks");
  all.addEventListener("click", (e) => { e.preventDefault(); state.tag = null; refresh(); });
  tagsEl.appendChild(all);

  for (const { tag, count } of tags) {
    const a = el("a", { href: "#", className: state.tag === tag ? "active" : "" });
    a.appendChild(el("span", {}, tag));
    a.appendChild(el("span", { className: "count" }, String(count)));
    a.addEventListener("click", (e) => {
      e.preventDefault();
      state.tag = state.tag === tag ? null : tag;
      refresh();
    });
    tagsEl.appendChild(a);
  }
}

function renderBookmarks(items) {
  bookmarksEl.innerHTML = "";
  if (!items.length) {
    bookmarksEl.appendChild(el("p", { className: "empty" }, "Nothing here. Save your first link."));
    return;
  }

  for (const b of items) {
    const li = el("li");

    const remove = el("button", { className: "delete", title: "Delete" }, "×");
    remove.addEventListener("click", async () => {
      await fetch(`/api/bookmarks/${b.id}`, { method: "DELETE" });
      refresh();
    });
    li.appendChild(remove);

    li.appendChild(el("a", { className: "title", href: b.url, target: "_blank", rel: "noopener" }, b.title));

    const meta = el("div", { className: "meta" });
    meta.appendChild(el("span", { className: "host" }, host(b.url)));
    for (const tag of b.tags) {
      const chip = el("span", { className: "tag" }, tag);
      chip.addEventListener("click", () => { state.tag = tag; refresh(); });
      meta.appendChild(chip);
    }
    li.appendChild(meta);

    if (b.notes) li.appendChild(el("p", { className: "notes" }, b.notes));
    bookmarksEl.appendChild(li);
  }
}

async function refresh() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.tag) params.set("tag", state.tag);
  const res = await fetch(`/api/bookmarks?${params}`);
  const { bookmarks, tags } = await res.json();
  renderTags(tags);
  renderBookmarks(bookmarks);
}

let searchTimer;
searchEl.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.q = searchEl.value.trim();
    refresh();
  }, 200);
});

document.getElementById("show-add").addEventListener("click", () => {
  addForm.hidden = !addForm.hidden;
  if (!addForm.hidden) addForm.url.focus();
});
document.getElementById("cancel-add").addEventListener("click", () => {
  addForm.hidden = true;
});

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/api/bookmarks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.fromEntries(new FormData(addForm))),
  });
  if (res.ok) {
    addForm.reset();
    addForm.hidden = true;
    refresh();
  }
});

refresh();
