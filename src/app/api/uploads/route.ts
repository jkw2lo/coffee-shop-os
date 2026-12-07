import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { ALLOWED_TYPES, MAX_BYTES, saveUpload } from "@/lib/uploads/store";
import { DEMO } from "@/lib/demo";

/** Accepts one step photo from someone who can edit recipes or procedures. */
export async function POST(request: Request) {
  if (DEMO) return Response.json({ error: "Uploads are turned off in the demo." }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const can = capabilitiesFor(user.role);
  if (!can.editRecipes && !can.editPlaybook && !can.manageBrand) {
    return Response.json({ error: "You can't upload photos." }, { status: 403 });
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file." }, { status: 400 });
  if (!ALLOWED_TYPES[file.type]) {
    return Response.json({ error: "Use a JPEG, PNG or WebP photo." }, { status: 415 });
  }
  if (file.size > MAX_BYTES) return Response.json({ error: "Photos must be under 5 MB." }, { status: 413 });
  const name = await saveUpload(Buffer.from(await file.arrayBuffer()), file.type);
  return Response.json({ name });
}
