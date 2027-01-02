import { readFileSync, readdirSync } from "node:fs";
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

describe("stats volume permissions", () => {
  const deploy = read("server/deploy.sh");

  it("gives the data folder to the container user", () => {
    const uid = /adduser .*--uid (\d+)/.exec(dockerfile)?.[1];
    const gid = /addgroup .*--gid (\d+)/.exec(dockerfile)?.[1];
    expect(
      deploy,
      `deploy.sh must run "chown -R ${uid}:${gid} data", the user created in the Dockerfile, or the app cannot write its stats`,
    ).toMatch(new RegExp(`^chown -R ${uid}:${gid} data$`, "m"));
  });

  it("never makes a folder writable by every user", () => {
    expect(
      deploy,
      "use chmod 755 and chown to the container user instead of a world-writable mode",
    ).not.toMatch(/chmod\s+(-\S+\s+)*(\d*[2367]\s|[ugoa]*[oa][ugoa]*[+=]\S*w|[+=]\S*w)/);
  });
});

describe("runtime Google Tag Manager id", () => {
  it("keeps the pages dynamic while GTM_ID is read at runtime", () => {
    // Reads only: the privacy text names GTM_ID without using it.
    const runtimeRead = /\benv\s*(\??\.\s*|(\?\.)?\[\s*["'`])GTM_ID\b|\{[^{}]*\bGTM_ID\b[^{}]*\}\s*=\s*process\.env\b/;
    const readers = ["app", "components", "lib"]
      .flatMap(folder => readdirSync(path.join(__dirname, folder), { recursive: true, encoding: "utf8" }).map(file => path.join(folder, file)))
      .filter(file => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && runtimeRead.test(read(file)));
    if (readers.length === 0) return;
    expect(
      read("app/layout.tsx"),
      `keep 'export const dynamic = "force-dynamic"' in app/layout.tsx while ${readers.join(", ")} reads GTM_ID: it is not set during the Docker build, so static pages would ship without analytics. To go static, move GTM to a build-time variable first`,
    ).toMatch(/^export const dynamic = "force-dynamic";/m);
  });
});
