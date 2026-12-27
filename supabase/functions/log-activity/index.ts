import {
  HttpError,
  readBody,
  readChoice,
  readText,
  serveFor,
} from "../_shared/http.ts";

serveFor("signed-in", async ({ req, db, caller }) => {
  const body = await readBody(req);
  const action = readChoice(
    body.actionType,
    ["Submitted", "Added", "Updated", "Deleted"],
    "Action",
  );
  const entity = readChoice(
    body.entityType,
    ["resource", "student", "feedback"],
    "Item",
  );
  const isOwnFeedback = action === "Submitted" && entity === "feedback";
  if (caller.role !== "admin" && !isOwnFeedback) {
    throw new HttpError(403, "You don't have access to this");
  }

  const name = readText(body.entityName, "Name");
  const label = entity[0].toUpperCase() + entity.slice(1);
  const { error } = await db.from("activities").insert({
    user_id: caller.id,
    action_type: action,
    entity_type: entity,
    entity_id: body.entityId ? readText(body.entityId, "Item") : null,
    entity_name: name,
    message: `${label} ${name} is ${action}`,
  });
  if (error) throw error;
  return { success: true };
});
