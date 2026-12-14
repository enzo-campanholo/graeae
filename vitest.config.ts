import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Seam 1: tests run the real Worker and Durable Object, with real SQLite, inside the
// Workers runtime. The front end must be built first (`pnpm test` does it), since the
// Worker answers with the app's page.
export default defineConfig({
  // Seam 1 runs on the fake media server, which the tests read and steer.
  define: { __GRAEAE_FAKE_MEDIA__: "true", __GRAEAE_BUILD__: JSON.stringify("test") },
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  // Three at a time: about 950 MB with workerd, against 830 MB for two and no faster at
  // four (docs/research/faster-checks.md), well under what the browser journeys take next.
  // Seam 2 (test/browser) runs under Playwright instead.
  // `test/merge.test.ts` reads the theme in `app.css` as text, which Vitest would otherwise empty.
  test: { include: ["test/**/*.test.ts"], maxWorkers: 3, css: { include: [/app\.css/] } },
});
