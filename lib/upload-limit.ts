/**
 * Reject an upload by its declared Content-Length before `req.formData()`
 * buffers the whole body in memory.
 *
 * A missing or malformed header passes through: chunked requests have no
 * Content-Length, and the per-file size check after parsing still applies.
 */
export function isDeclaredBodyTooLarge(headers: Headers, maxBytes: number): boolean {
  const raw = headers.get("content-length");
  if (!raw || !/^\d+$/.test(raw.trim())) return false;
  return Number(raw.trim()) > maxBytes;
}

export class BodyTooLargeError extends Error {
  constructor() {
    super("Request body exceeds the allowed size");
  }
}

/**
 * Parse a multipart body while enforcing a byte cap on the stream itself, so a
 * missing or false Content-Length cannot make the server buffer an unbounded body.
 * Throws BodyTooLargeError as soon as the cap is crossed.
 */
export async function readFormDataLimited(req: Request, maxBytes: number): Promise<FormData> {
  const contentType = req.headers.get("content-type") ?? "";
  if (!req.body) return new Response(null, { headers: { "content-type": contentType } }).formData();

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new BodyTooLargeError();
    }
    chunks.push(value);
  }
  const body = new Blob(chunks as BlobPart[]);
  return new Response(body, { headers: { "content-type": contentType } }).formData();
}
