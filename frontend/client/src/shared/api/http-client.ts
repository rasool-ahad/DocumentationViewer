export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/backend/${path.replace(/^\//, "")}`, { cache: "no-store", signal });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body?.error?.details?.[0]?.message ?? body?.messages?.[0]?.description;
    throw new HttpError(response.status, message ?? `Request failed (${response.status}).`);
  }
  if (!body || !("data" in body)) throw new HttpError(response.status, "The server returned an invalid response.");
  return body.data as T;
}
