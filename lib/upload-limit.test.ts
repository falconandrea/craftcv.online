import { describe, expect, it } from "vitest";
import { isDeclaredBodyTooLarge } from "./upload-limit";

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
