// The release this build is, for the owner to see, and where to look for a newer one. The
// page asks nobody whether there is one: an instance and its pages call only Cloudflare.

/**
 * The build's stamp: a release's tag (`v0.1.3`), with what follows it between releases
 * (`v0.1.3-15-g7125992e`). Null for a build made outside a git checkout, which has none.
 */
export const RELEASE: string | null = __GRAEAE_BUILD__ === "unknown" ? null : __GRAEAE_BUILD__;

/** graeae's releases, the newest first. A fork that makes its own changes this, and `deploy/deploy.mjs`. */
export const RELEASES = "https://github.com/enzo-campanholo/graeae/releases";
