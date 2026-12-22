import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

// PDF import failed in production with "DOMMatrix is not defined": pdfjs needs
// Node 22 plus the @napi-rs/canvas polyfill, and the standalone trace misses
// both because they are loaded conditionally.
const read = (file: string) => readFileSync(path.join(__dirname, file), "utf8");
const dockerfile = read("Dockerfile");
const pkg = JSON.parse(read("package.json")) as { dependencies?: Record<string, string> };

describe("PDF parsing deploy contract", () => {
  it("builds on Node 22 or newer", () => {
    const major = Number(/^FROM node:(\d+)/m.exec(dockerfile)?.[1]);
    expect(major, "Dockerfile base image must stay on node:22+ (pdfjs needs DOMMatrix support)").toBeGreaterThanOrEqual(22);
  });

  it("declares the canvas polyfill as a runtime dependency", () => {
    expect(pkg.dependencies?.["@napi-rs/canvas"], "keep @napi-rs/canvas in dependencies: pdfjs uses it for DOMMatrix").toBeDefined();
  });

  it.each(["@napi-rs", "pdfjs-dist", "pdf-parse"])("copies node_modules/%s into the runtime image", pkgDir => {
    expect(
      dockerfile,
      `Dockerfile must COPY node_modules/${pkgDir} explicitly: the Next.js standalone trace misses it`,
    ).toMatch(new RegExp(`COPY --from=builder /app/node_modules/${pkgDir} `));
  });
});
