import { HttpError, readBody, readId, serveFor } from "../_shared/http.ts";
import { readResource } from "../_shared/resources.ts";

serveFor("admin", async ({ req, db }) => {
  const { resourceId, updatedData } = await readBody(req);
  const { data, error } = await db
    .from("resources")
    .update(readResource(updatedData))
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
