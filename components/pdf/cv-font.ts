/** Registers the embedded CV font as a side effect of being imported. */

import { Font } from "@react-pdf/renderer";

// Liberation Sans is metric-compatible with Helvetica/Arial and covers Latin,
// Cyrillic and Greek (no CJK). The family name must not be "Helvetica": that
// one is built in and limited to WinAnsi.
export const CV_FONT_FAMILY = "Liberation Sans";

// The browser fetches the files same-origin; Node (tests) reads them from disk.
const fontSrc = (file: string) =>
  typeof window === "undefined" ? `${process.cwd()}/public/fonts/${file}` : `/fonts/${file}`;

Font.register({
  family: CV_FONT_FAMILY,
  fonts: [
    { src: fontSrc("LiberationSans-Regular.ttf") },
    { src: fontSrc("LiberationSans-Bold.ttf"), fontWeight: "bold" },
  ],
});

/**
 * react-pdf caches a font's load promise even when it rejects, which would make
 * every later render fail until a page reload. Call after a failed render.
 */
export function retryFailedFontLoads() {
  for (const source of Font.getRegisteredFonts()[CV_FONT_FAMILY].sources) {
    if (!source.data) source.loadResultPromise = null;
  }
}
