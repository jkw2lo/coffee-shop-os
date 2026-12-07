import { getSessionUser } from "@/lib/auth/session";
import { readUpload } from "@/lib/uploads/store";

/** Serves an uploaded photo to signed-in people only. */
export async function GET(_request: Request, ctx: RouteContext<"/api/uploads/[name]">) {
  const user = await getSessionUser();
  if (!user) return new Response("Not found", { status: 404 });
  const { name } = await ctx.params;
  const file = await readUpload(name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type,
      // Names are random and never reused, so the browser can keep them.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
