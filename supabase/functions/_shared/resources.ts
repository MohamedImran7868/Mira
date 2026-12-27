import { HttpError, readChoice, readText } from "./http.ts";

/** Keeps only the fields that an admin can set on a resource. */
export const readResource = (value: unknown) => {
  if (typeof value !== "object" || value === null) {
    throw new HttpError(400, "Resource is required");
  }
  const resource = value as Record<string, unknown>;
  return {
    resource_type: readChoice(
      resource.resource_type,
      ["association", "consultant"],
      "Resource type",
    ),
    resource_name: readText(resource.resource_name, "Name"),
    resource_details: readText(resource.resource_details, "Details", 5_000),
    resource_contact: readText(resource.resource_contact, "Contact"),
    resource_time: String(resource.resource_time ?? "").slice(0, 200),
  };
};
