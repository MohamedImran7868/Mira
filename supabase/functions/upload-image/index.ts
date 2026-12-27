import { HttpError, serveFor } from "../_shared/http.ts";

const BUCKET = "profile-picture";
const MAX_BYTES = 5 * 1024 * 1024;

serveFor("signed-in", async ({ req, db, caller }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Image is required");
  if (file.type !== "image/webp") {
    throw new HttpError(400, "Image must be a WebP file");
  }
  if (file.size > MAX_BYTES) throw new HttpError(400, "Image is over 5 MB");

  // The name is made here, so nobody can replace someone else's picture.
  const fileName = `${caller.id}-${Date.now()}.webp`;
  const { error: uploadError } = await db.storage
    .from(BUCKET)
    .upload(fileName, await file.arrayBuffer(), { contentType: "image/webp" });
  if (uploadError) throw uploadError;

  const { error: updateError } = await db
    .from("user")
    .update({ user_image: fileName })
    .eq("userID", caller.id);
  if (updateError) throw updateError;

  const { data } = db.storage.from(BUCKET).getPublicUrl(fileName);
  return { success: true, data: { fileName, imageUrl: data.publicUrl } };
});
