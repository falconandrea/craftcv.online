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
