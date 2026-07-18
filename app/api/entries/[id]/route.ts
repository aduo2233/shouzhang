import { env } from "cloudflare:workers";

type EntryRow = { id: string; entry_date: string; title: string; content: string; mood: string; tags: string; created_at: number };
type StoredPhoto = { id: string; entry_id: string; object_key: string; file_name: string; content_type: string };

function serialize(row: EntryRow, photos: StoredPhoto[]) {
  return {
    id: row.id,
    entryDate: row.entry_date,
    title: row.title,
    content: row.content,
    mood: row.mood,
    tags: JSON.parse(row.tags || "[]") as string[],
    createdAt: new Date(row.created_at).toISOString(),
    photos: photos.map((photo) => ({ id: photo.id, name: photo.file_name, url: `/api/photos/${photo.id}` })),
  };
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const form = await request.formData();
  const entryDate = String(form.get("entryDate") ?? "");
  const title = String(form.get("title") ?? "").slice(0, 120);
  const content = String(form.get("content") ?? "").slice(0, 20_000);
  const mood = String(form.get("mood") ?? "🌿").slice(0, 8);
  const tags = Array.from(new Set(String(form.get("tags") ?? "").split(/[,，]/).map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean))).slice(0, 12);
  const keepPhotoIds = new Set<string>();
  try {
    const parsed = JSON.parse(String(form.get("keepPhotoIds") ?? "[]"));
    if (Array.isArray(parsed)) parsed.filter((item): item is string => typeof item === "string").forEach((item) => keepPhotoIds.add(item));
  } catch {
    return Response.json({ error: "照片信息无效" }, { status: 400 });
  }
  const uploads = form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || uploads.some((file) => !file.type.startsWith("image/") || file.size > 12 * 1024 * 1024)) {
    return Response.json({ error: "记录内容无效" }, { status: 400 });
  }

  const entry = await env.DB.prepare("SELECT * FROM entries WHERE id = ?").bind(id).first<EntryRow>();
  if (!entry) return Response.json({ error: "记录不存在" }, { status: 404 });
  const stored = await env.DB.prepare("SELECT * FROM photos WHERE entry_id = ? ORDER BY created_at ASC").bind(id).all<StoredPhoto>();
  const kept = (stored.results ?? []).filter((photo) => keepPhotoIds.has(photo.id));
  const removed = (stored.results ?? []).filter((photo) => !keepPhotoIds.has(photo.id));
  if (kept.length + uploads.length > 6 || (!title.trim() && !content.trim() && kept.length + uploads.length === 0)) {
    return Response.json({ error: "记录内容或照片数量无效" }, { status: 400 });
  }

  const createdPhotos: StoredPhoto[] = [];
  for (const file of uploads) {
    const photoId = crypto.randomUUID();
    const objectKey = `journal/${id}/${photoId}`;
    await env.MEDIA.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type }, customMetadata: { originalName: file.name } });
    createdPhotos.push({ id: photoId, entry_id: id, object_key: objectKey, file_name: file.name.slice(0, 240), content_type: file.type });
  }

  await env.DB.prepare("UPDATE entries SET entry_date = ?, title = ?, content = ?, mood = ?, tags = ? WHERE id = ?")
    .bind(entryDate, title.trim(), content.trim(), mood, JSON.stringify(tags), id).run();
  if (removed.length > 0) {
    await Promise.all(removed.map((photo) => env.MEDIA.delete(photo.object_key)));
    await env.DB.batch(removed.map((photo) => env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(photo.id)));
  }
  if (createdPhotos.length > 0) {
    const now = Date.now();
    await env.DB.batch(createdPhotos.map((photo) => env.DB.prepare("INSERT INTO photos (id, entry_id, object_key, file_name, content_type, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(photo.id, id, photo.object_key, photo.file_name, photo.content_type, now)));
  }

  const updated: EntryRow = { ...entry, entry_date: entryDate, title: title.trim(), content: content.trim(), mood, tags: JSON.stringify(tags) };
  return Response.json({ entry: serialize(updated, [...kept, ...createdPhotos]) });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = await env.DB.prepare("SELECT object_key FROM photos WHERE entry_id = ?").bind(id).all<{ object_key: string }>();
  await Promise.all((result.results ?? []).map((photo) => env.MEDIA.delete(photo.object_key)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM photos WHERE entry_id = ?").bind(id),
    env.DB.prepare("DELETE FROM entries WHERE id = ?").bind(id),
  ]);
  return Response.json({ ok: true });
}
