import { describe, expect, it } from "vitest";
import { BodyTooLargeError, isDeclaredBodyTooLarge, readFormDataLimited } from "./upload-limit";

const withLength = (value?: string) =>
  new Headers(value === undefined ? {} : { "content-length": value });

describe("isDeclaredBodyTooLarge", () => {
  it("flags a declared length above the limit", () => {
    expect(isDeclaredBodyTooLarge(withLength("1001"), 1000)).toBe(true);
  });

  it("accepts a declared length at the limit", () => {
    expect(isDeclaredBodyTooLarge(withLength("1000"), 1000)).toBe(false);
  });

  it("passes through when the header is missing or malformed", () => {
    expect(isDeclaredBodyTooLarge(withLength(), 1000)).toBe(false);
    expect(isDeclaredBodyTooLarge(withLength("abc"), 1000)).toBe(false);
    expect(isDeclaredBodyTooLarge(withLength("-5"), 1000)).toBe(false);
  });
});

describe("readFormDataLimited", () => {
  const build = (size: number) => {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(size)]), "a.bin");
    return new Request("http://x.test/", { method: "POST", body: form });
  };

  it("parses a body within the limit", async () => {
    const data = await readFormDataLimited(build(100), 10_000);
    expect(data.get("file")).toBeInstanceOf(File);
  });

  it("rejects a body above the limit without relying on Content-Length", async () => {
    const req = build(5000);
    req.headers.delete("content-length");
    await expect(readFormDataLimited(req, 1000)).rejects.toBeInstanceOf(BodyTooLargeError);
  });
});
