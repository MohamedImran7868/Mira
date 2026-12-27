import { readBody, serveFor } from "../_shared/http.ts";
import { readResource } from "../_shared/resources.ts";

serveFor("admin", async ({ req, db, caller }) => {
  const { resourceData } = await readBody(req);
  const { data, error } = await db
    .from("resources")
    .insert({ ...readResource(resourceData), adminid: caller.adminId })
    .select()
    .single();
  if (error) throw error;
  return {
    success: true,
    resourceId: data.resourceid,
    resourceName: data.resource_name,
  };
});
