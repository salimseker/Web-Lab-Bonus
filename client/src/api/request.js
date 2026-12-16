// The only place that calls fetch. Every URL is relative ("/api/..."), so the
// client works behind the Vite proxy and behind nginx without any change.

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// An answer that is not JSON (for example an HTML page from a proxy) gives null.
async function readJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

export async function request(path, { method = 'GET', body } = {}) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  }

  const data = await readJson(response);
  if (!response.ok) {
    // Our API always sends { error: { status, message, details } }.
    const message = data?.error?.message ?? `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message, data?.error?.details ?? []);
  }
  return data;
}
