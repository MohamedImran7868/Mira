import { HttpError, readBody, readId, serveFor } from "../_shared/http.ts";

serveFor("admin", async ({ req, db }) => {
  const { resourceId } = await readBody(req);
  const { data, error } = await db
    .from("resources")
    .delete()
    .eq("resourceid", readId(resourceId, "Resource"))
    .select()
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Resource not found");
  return {
    success: true,
    resourceId: data.resourceid,
    resourceName: data.resource_name,
  };
});
