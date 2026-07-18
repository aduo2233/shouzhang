import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const photo = await env.DB.prepare("SELECT object_key, content_type FROM photos WHERE id = ?").bind(id).first<{ object_key: string; content_type: string }>();
  if (!photo) return new Response("Not found", { status: 404 });
  const object = await env.MEDIA.get(photo.object_key);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "content-type": photo.content_type, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
