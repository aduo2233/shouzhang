import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type EntryRow = { id: string; entry_date: string; title: string; content: string; mood: string; tags: string; created_at: number };
type PhotoRow = { id: string; entry_id: string; file_name: string };

// Schema is created at most once per worker isolate instead of on every
// request; fresh environments still self-initialize on the first call.
let schemaReady: Promise<unknown> | null = null;

function prepareDatabase() {
  schemaReady ??= env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY, entry_date TEXT NOT NULL, title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '', mood TEXT NOT NULL DEFAULT '🌿',
      tags TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY, entry_id TEXT NOT NULL, object_key TEXT NOT NULL,
      file_name TEXT NOT NULL, content_type TEXT NOT NULL, created_at INTEGER NOT NULL
    )`),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS entries_date_idx ON entries (entry_date DESC, created_at DESC)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS photos_entry_idx ON photos (entry_id)"),
  ]).then(() => undefined, (error: unknown) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

function groupPhotosByEntry(photos: PhotoRow[]) {
  const grouped = new Map<string, PhotoRow[]>();
  for (const photo of photos) {
    const list = grouped.get(photo.entry_id);
    if (list) list.push(photo);
    else grouped.set(photo.entry_id, [photo]);
  }
  return grouped;
}

function serialize(row: EntryRow, photos: PhotoRow[]) {
  return {
    id: row.id,
    entryDate: row.entry_date,
    title: row.title,
    content: row.content,
    mood: row.mood,
    tags: JSON.parse(row.tags || "[]") as string[],
    createdAt: new Date(row.created_at).toISOString(),
    photos: photos.map((photo) => ({
      id: photo.id,
      name: photo.file_name,
      url: `/api/photos/${photo.id}`,
    })),
  };
}

export async function GET() {
  await prepareDatabase();
  const [entryResult, photoResult] = await env.DB.batch([
    env.DB.prepare("SELECT * FROM entries ORDER BY entry_date DESC, created_at DESC LIMIT 200"),
    env.DB.prepare("SELECT id, entry_id, file_name FROM photos ORDER BY created_at ASC"),
  ]);
  const rows = (entryResult.results ?? []) as unknown as EntryRow[];
  const photosByEntry = groupPhotosByEntry((photoResult.results ?? []) as unknown as PhotoRow[]);
  return Response.json({ entries: rows.map((row) => serialize(row, photosByEntry.get(row.id) ?? [])) });
}

export async function POST(request: Request) {
  await prepareDatabase();
  const form = await request.formData();
  const entryDate = String(form.get("entryDate") ?? "");
  const title = String(form.get("title") ?? "").slice(0, 120);
  const content = String(form.get("content") ?? "").slice(0, 20_000);
  const mood = String(form.get("mood") ?? "🌿").slice(0, 8);
  const tagList = Array.from(new Set(String(form.get("tags") ?? "").split(/[,，]/).map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean))).slice(0, 12);
  const uploads = form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0).slice(0, 6);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || (!title && !content && uploads.length === 0)) {
    return Response.json({ error: "记录内容无效" }, { status: 400 });
  }
  if (uploads.some((file) => !file.type.startsWith("image/") || file.size > 12 * 1024 * 1024)) {
    return Response.json({ error: "照片格式或大小不支持" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const createdAt = Date.now();
  await env.DB.prepare("INSERT INTO entries (id, entry_date, title, content, mood, tags, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, entryDate, title, content, mood, JSON.stringify(tagList), createdAt).run();

  const photoData: { id: string; entry_id: string; file_name: string }[] = [];
  try {
    for (const file of uploads) {
      const photoId = crypto.randomUUID();
      const objectKey = `journal/${id}/${photoId}`;
      await env.MEDIA.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type }, customMetadata: { originalName: file.name } });
      await env.DB.prepare("INSERT INTO photos (id, entry_id, object_key, file_name, content_type, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(photoId, id, objectKey, file.name.slice(0, 240), file.type, createdAt).run();
      photoData.push({ id: photoId, entry_id: id, file_name: file.name });
    }
  } catch (error) {
    await env.DB.prepare("DELETE FROM entries WHERE id = ?").bind(id).run();
    throw error;
  }

  return Response.json({ entry: serialize({ id, entry_date: entryDate, title, content, mood, tags: JSON.stringify(tagList), created_at: createdAt }, photoData) }, { status: 201 });
}
