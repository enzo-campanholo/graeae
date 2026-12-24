// The one Worker. Every request comes here first: the front end's built files are
// served as they are, and everything else goes to the instance, which decides what
// each visitor may see. So does a built file this version lacks: the instance may be of
// another version.

import { builtFile } from "../instance/answers.ts";
import { INSTANCE_NAME } from "../instance/instance.ts";
import { log } from "../instance/log.ts";
import { routeOf } from "../shared/log.ts";

// Only handlers and Durable Object classes may be exported from here; workerd refuses
// to start a Worker that exports anything else.
export { Instance } from "../instance/instance.ts";

// Paths the Vite dev server answers itself: source modules and its own client. They
// exist only under `pnpm dev`; the production build has none.
const VITE_DEV_PATHS = ["/@vite/", "/@id/", "/@fs/", "/src/", "/node_modules/"];

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (import.meta.env.DEV && VITE_DEV_PATHS.some((prefix) => pathname.startsWith(prefix))) {
      return env.ASSETS.fetch(request);
    }
    const file = await builtFile(env.ASSETS, request);
    if (file) return file;
    try {
      return await env.INSTANCE.getByName(INSTANCE_NAME).fetch(request);
    } catch (error) {
      // The instance could not be reached, or failed: its own line may never have been written.
      log.error("error", error, { during: "reaching the instance", method: request.method, route: routeOf(pathname).route });
      throw error;
    }
  },
} satisfies ExportedHandler<Env>;
