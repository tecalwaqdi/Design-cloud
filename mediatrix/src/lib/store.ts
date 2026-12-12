import "server-only";
import { defaultContent, emptyStats } from "./defaults";
import type { ContactMessage, Content, Stats } from "./types";

/*
 * Storage with two backends:
 *  - Cloudflare (production): D1 for content / stats / messages, R2 for uploads.
 *  - Node filesystem (fallback for `next start` / Docker): JSON files + uploads/ in DATA_DIR.
 * The backend is picked per request: if the Cloudflare bindings exist we use them.
 */

/* ---------------------------------------------------------------- types */

type UploadObject = { body: ReadableStream | Uint8Array; size: number; contentType: string; range?: { start: number; end: number } };

interface Backend {
  getKV(key: string): Promise<string | null>;
  setKV(key: string, value: string): Promise<void>;
  addVisit(day: string): Promise<void>;
  addClick(country: string, day: string): Promise<void>;
  getStats(): Promise<Stats>;
  addMessage(m: ContactMessage): Promise<void>;
  setMessageRead(id: string, read: boolean): Promise<void>;
  deleteMessage(id: string): Promise<void>;
  putUpload(key: string, data: ArrayBuffer, contentType: string): Promise<void>;
  getUpload(key: string, range?: { start: number; end?: number }): Promise<UploadObject | null>;
  // generic JSON collections (store: products, categories, orders)
  listDocs(col: string): Promise<string[]>;
  getDoc(col: string, id: string): Promise<string | null>;
  putDoc(col: string, id: string, data: string): Promise<void>;
  delDoc(col: string, id: string): Promise<void>;
}

/* ----------------------------------------------------- Cloudflare backend */

// Minimal shapes of the Cloudflare bindings we use (avoids pulling the global
// workers-types, which conflict with the DOM lib used by the client code).
interface D1Result { results: unknown[] }
interface D1Statement {
  bind(...v: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1Statement;
  batch(s: D1Statement[]): Promise<D1Result[]>;
}
interface R2Object { body: ReadableStream }
interface R2Head { size: number; httpMetadata?: { contentType?: string } }
interface R2Bucket {
  put(key: string, data: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  head(key: string): Promise<R2Head | null>;
  get(key: string, opts?: { range?: { offset: number; length: number } }): Promise<R2Object | null>;
}
interface KVNamespace {
  put(key: string, value: ArrayBuffer, opts?: { metadata?: Record<string, unknown> }): Promise<void>;
  getWithMetadata<M>(key: string, type: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
}
type CFEnv = { DB?: D1Database; MEDIA?: R2Bucket; MEDIA_KV?: KVNamespace };

let schemaReady: Promise<unknown> | null = null;
function ensureSchema(db: D1Database) {
  schemaReady ??= db
    .batch([
      db.prepare("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)"),
      db.prepare("CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)"),
      db.prepare("CREATE TABLE IF NOT EXISTS clicks (country TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (country, day))"),
      db.prepare(
        "CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, name TEXT, email TEXT, phone TEXT, message TEXT, at TEXT, read INTEGER NOT NULL DEFAULT 0)",
      ),
      db.prepare("CREATE TABLE IF NOT EXISTS docs (col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (col, id))"),
    ])
    .catch((e) => {
      schemaReady = null;
      throw e;
    });
  return schemaReady;
}

function cloudflareBackend(db: D1Database, bucket?: R2Bucket, kv?: KVNamespace): Backend {
  const q = async () => {
    await ensureSchema(db);
    return db;
  };
  return {
    async getKV(key) {
      const row = await (await q()).prepare("SELECT v FROM kv WHERE k = ?").bind(key).first<{ v: string }>();
      return row?.v ?? null;
    },
    async setKV(key, value) {
      await (await q()).prepare("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(key, value).run();
    },
    async addVisit(day) {
      await (await q()).prepare("INSERT INTO visits (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1").bind(day).run();
    },
    async addClick(country, day) {
      await (await q())
        .prepare("INSERT INTO clicks (country, day, n) VALUES (?, ?, 1) ON CONFLICT(country, day) DO UPDATE SET n = n + 1")
        .bind(country, day)
        .run();
    },
    async getStats() {
      const d = await q();
      const [v, c, m] = await d.batch([
        d.prepare("SELECT day, n FROM visits ORDER BY day DESC LIMIT 400"),
        d.prepare("SELECT country, day, n FROM clicks"),
        d.prepare("SELECT * FROM messages ORDER BY at DESC LIMIT 1000"),
      ]);
      const stats: Stats = { visits: {}, clicks: {}, messages: [] };
      for (const r of v.results as { day: string; n: number }[]) stats.visits[r.day] = r.n;
      for (const r of c.results as { country: string; day: string; n: number }[]) {
        (stats.clicks[r.country] ??= {})[r.day] = r.n;
      }
      stats.messages = (m.results as (Omit<ContactMessage, "read"> & { read: number })[]).map((r) => ({ ...r, read: !!r.read }));
      return stats;
    },
    async addMessage(msg) {
      await (await q())
        .prepare("INSERT INTO messages (id, name, email, phone, message, at, read) VALUES (?, ?, ?, ?, ?, ?, 0)")
        .bind(msg.id, msg.name, msg.email, msg.phone, msg.message, msg.at)
        .run();
    },
    async setMessageRead(id, read) {
      await (await q()).prepare("UPDATE messages SET read = ? WHERE id = ?").bind(read ? 1 : 0, id).run();
    },
    async deleteMessage(id) {
      await (await q()).prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
    },
    async listDocs(col) {
      const r = await (await q()).prepare("SELECT data FROM docs WHERE col = ? ORDER BY at DESC").bind(col).all<{ data: string }>();
      return r.results.map((x) => x.data);
    },
    async getDoc(col, id) {
      const row = await (await q()).prepare("SELECT data FROM docs WHERE col = ? AND id = ?").bind(col, id).first<{ data: string }>();
      return row?.data ?? null;
    },
    async putDoc(col, id, data) {
      await (await q())
        .prepare("INSERT INTO docs (col, id, data, at) VALUES (?, ?, ?, ?) ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, at = excluded.at")
        .bind(col, id, data, new Date().toISOString())
        .run();
    },
    async delDoc(col, id) {
      await (await q()).prepare("DELETE FROM docs WHERE col = ? AND id = ?").bind(col, id).run();
    },
    async putUpload(key, data, contentType) {
      if (!bucket && kv) {
        // Workers KV fallback (values up to 25 MB)
        await kv.put(key, data, { metadata: { contentType } });
        return;
      }
      if (!bucket) throw new Error("No storage binding for uploads (MEDIA or MEDIA_KV)");
      await bucket.put(key, data, { httpMetadata: { contentType } });
    },
    async getUpload(key, range) {
      if (!bucket && kv) {
        const { value, metadata } = await kv.getWithMetadata<{ contentType?: string }>(key, "arrayBuffer");
        if (!value) return null;
        const all = new Uint8Array(value);
        const contentType = metadata?.contentType || "application/octet-stream";
        if (range) {
          const end = Math.min(range.end ?? all.length - 1, all.length - 1);
          return { body: all.slice(range.start, end + 1), size: all.length, contentType, range: { start: range.start, end } };
        }
        return { body: all, size: all.length, contentType };
      }
      if (!bucket) return null;
      const head = await bucket.head(key);
      if (!head) return null;
      const size = head.size;
      const contentType = head.httpMetadata?.contentType || "application/octet-stream";
      if (range) {
        const end = Math.min(range.end ?? size - 1, size - 1);
        const obj = await bucket.get(key, { range: { offset: range.start, length: end - range.start + 1 } });
        if (!obj) return null;
        return { body: obj.body, size, contentType, range: { start: range.start, end } };
      }
      const obj = await bucket.get(key);
      return obj ? { body: obj.body, size, contentType } : null;
    },
  };
}

/* ----------------------------------------------------- filesystem backend */

function fsBackend(): Backend {
  // On Vercel only /tmp is writable (and it is wiped on cold starts): good for a demo,
// not for production. Production runs on Cloudflare (D1 + R2).
  const dataDir = () => process.env.DATA_DIR || (process.env.VERCEL ? "/tmp/mediatrix" : "./data");
  const mod = async () => {
    const [fs, path] = await Promise.all([import("fs/promises"), import("path")]);
    const root = path.resolve(dataDir());
    return { fs, path, root };
  };
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T,>(fn: () => Promise<T>): Promise<T> => {
    const next = queue.then(fn, fn);
    queue = next.catch(() => undefined);
    return next;
  };
  const read = async <T,>(name: string): Promise<T | null> => {
    const { fs, path, root } = await mod();
    try {
      return JSON.parse(await fs.readFile(path.join(root, name), "utf8")) as T;
    } catch {
      return null;
    }
  };
  const write = async (name: string, data: unknown) => {
    const { fs, path, root } = await mod();
    await fs.mkdir(root, { recursive: true });
    const file = path.join(root, name);
    const tmp = `${file}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, file);
  };
  const stats = async () => ({ ...emptyStats, ...((await read<Stats>("stats.json")) ?? {}) });
  const mutate = (fn: (s: Stats) => void) =>
    serial(async () => {
      const s = await stats();
      fn(s);
      await write("stats.json", s);
    });
  const uploadPath = async (key: string) => {
    const { path, root } = await mod();
    const dir = path.join(root, "uploads");
    const file = path.resolve(dir, key);
    if (!file.startsWith(dir + path.sep)) throw new Error("bad path");
    return file;
  };

  return {
    async getKV(key) {
      const all = (await read<Record<string, string>>("kv.json")) ?? {};
      return all[key] ?? null;
    },
    setKV: (key, value) =>
      serial(async () => {
        const all = (await read<Record<string, string>>("kv.json")) ?? {};
        all[key] = value;
        await write("kv.json", all);
      }),
    addVisit: (day) => mutate((s) => void (s.visits[day] = (s.visits[day] || 0) + 1)),
    addClick: (country, day) =>
      mutate((s) => {
        const c = (s.clicks[country] ??= {});
        c[day] = (c[day] || 0) + 1;
      }),
    getStats: stats,
    addMessage: (m) => mutate((s) => void (s.messages = [m, ...s.messages].slice(0, 1000))),
    setMessageRead: (id, read) => mutate((s) => void (s.messages = s.messages.map((m) => (m.id === id ? { ...m, read } : m)))),
    deleteMessage: (id) => mutate((s) => void (s.messages = s.messages.filter((m) => m.id !== id))),
    async listDocs(col) {
      const all = (await read<Record<string, { at: string; data: string }>>(`docs-${col}.json`)) ?? {};
      return Object.values(all)
        .sort((a, b) => (a.at < b.at ? 1 : -1))
        .map((x) => x.data);
    },
    async getDoc(col, id) {
      const all = (await read<Record<string, { at: string; data: string }>>(`docs-${col}.json`)) ?? {};
      return all[id]?.data ?? null;
    },
    putDoc: (col, id, data) =>
      serial(async () => {
        const all = (await read<Record<string, { at: string; data: string }>>(`docs-${col}.json`)) ?? {};
        all[id] = { at: new Date().toISOString(), data };
        await write(`docs-${col}.json`, all);
      }),
    delDoc: (col, id) =>
      serial(async () => {
        const all = (await read<Record<string, { at: string; data: string }>>(`docs-${col}.json`)) ?? {};
        delete all[id];
        await write(`docs-${col}.json`, all);
      }),
    async putUpload(key, data) {
      const { fs, path } = await mod();
      const file = await uploadPath(key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, new Uint8Array(data));
    },
    async getUpload(key, range) {
      const { fs, path } = await mod();
      let file: string;
      try {
        file = await uploadPath(key);
      } catch {
        return null;
      }
      const buf = await fs.readFile(file).catch(() => null);
      if (!buf) return null;
      const contentType = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
      if (range) {
        const end = Math.min(range.end ?? buf.length - 1, buf.length - 1);
        return { body: new Uint8Array(buf.subarray(range.start, end + 1)), size: buf.length, contentType, range: { start: range.start, end } };
      }
      return { body: new Uint8Array(buf), size: buf.length, contentType };
    },
  };
}

export const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

/* ------------------------------------------------------------- selection */

async function backend(): Promise<Backend> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    // Sync form: only succeeds inside the Workers runtime or `next dev` with the
    // OpenNext dev bindings. (The async form would spin up a local emulator on
    // plain Node servers such as Vercel.)
    const { env } = getCloudflareContext();
    const cf = env as unknown as CFEnv;
    if (cf.DB) return cloudflareBackend(cf.DB, cf.MEDIA, cf.MEDIA_KV);
  } catch {
    // not running on Cloudflare (or dev without bindings) -> filesystem
  }
  return fsBackend();
}

/* ------------------------------------------------------------ public API */

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Fill in keys added to the defaults after the content was first saved.
function mergeDefaults<T>(base: T, saved: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(saved)) return (saved ?? base) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(saved)) {
    out[k] = k in base ? mergeDefaults((base as Record<string, unknown>)[k], v) : v;
  }
  return out as T;
}

export async function getContent(): Promise<Content> {
  const raw = await (await backend()).getKV("content");
  const content = raw ? mergeDefaults(defaultContent, JSON.parse(raw)) : structuredClone(defaultContent);
  const keys = new Set(content.sections.map((s) => s.key));
  for (const s of defaultContent.sections) if (!keys.has(s.key)) content.sections.push({ ...s });
  return content;
}

const HISTORY_MAX = 30;
type HistoryEntry = { id: string; at: string; note: string };

/** Saves content and keeps the previous version as a restorable backup. */
export async function saveContent(content: Content, note = "حفظ من لوحة التحكم"): Promise<Content> {
  const b = await backend();
  const prev = await b.getKV("content");
  if (prev) {
    const id = new Date().toISOString().replace(/[:.]/g, "-");
    await b.setKV(`content_backup:${id}`, prev);
    const index: HistoryEntry[] = JSON.parse((await b.getKV("content_backups")) || "[]");
    index.unshift({ id, at: new Date().toISOString(), note });
    const keep = index.slice(0, HISTORY_MAX);
    await b.setKV("content_backups", JSON.stringify(keep));
  }
  const next = { ...content, updatedAt: new Date().toISOString() };
  await b.setKV("content", JSON.stringify(next));
  return next;
}

export async function listBackups(): Promise<HistoryEntry[]> {
  return JSON.parse((await (await backend()).getKV("content_backups")) || "[]");
}

export async function restoreBackup(id: string): Promise<Content | null> {
  const raw = await (await backend()).getKV(`content_backup:${id}`);
  if (!raw) return null;
  return saveContent(JSON.parse(raw), `استرجاع نسخة ${id}`);
}

export async function getAuth(): Promise<{ passwordHash?: string }> {
  const raw = await (await backend()).getKV("auth");
  return raw ? JSON.parse(raw) : {};
}

export async function setAuth(data: { passwordHash: string }) {
  await (await backend()).setKV("auth", JSON.stringify(data));
}

export const today = () => new Date().toISOString().slice(0, 10);

export const getStats = async () => (await backend()).getStats();
export const addVisit = async () => (await backend()).addVisit(today());
export const addClick = async (country: string) => (await backend()).addClick(country, today());
export const addMessage = async (m: ContactMessage) => (await backend()).addMessage(m);
export const setMessageRead = async (id: string, read: boolean) => (await backend()).setMessageRead(id, read);
export const deleteMessage = async (id: string) => (await backend()).deleteMessage(id);
export const putUpload = async (key: string, data: ArrayBuffer, contentType: string) => (await backend()).putUpload(key, data, contentType);
export const getUpload = async (key: string, range?: { start: number; end?: number }) => (await backend()).getUpload(key, range);

/* ---------------------------------------------- generic docs (online store) */
export const listDocs = async (col: string) => (await backend()).listDocs(col);
export const getDoc = async (col: string, id: string) => (await backend()).getDoc(col, id);
export const putDoc = async (col: string, id: string, data: string) => (await backend()).putDoc(col, id, data);
export const delDoc = async (col: string, id: string) => (await backend()).delDoc(col, id);
export const getKV = async (key: string) => (await backend()).getKV(key);
export const setKV = async (key: string, value: string) => (await backend()).setKV(key, value);
