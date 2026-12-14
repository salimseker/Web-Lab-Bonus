// Copies only the allowed fields of a request body into a new object.
// Everything else (id, createdAt, updatedAt, unknown fields) is ignored.
// The body is undefined when the client sends none.
export default function pickFields(body, allowedFields) {
  const sentFields = allowedFields.filter((field) => body?.[field] !== undefined);
  return Object.fromEntries(sentFields.map((field) => [field, body[field]]));
}
