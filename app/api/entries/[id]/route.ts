import { env } from "cloudflare:workers";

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
