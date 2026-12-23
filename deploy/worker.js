// A placeholder: a Worker needs some code, and graeae's own comes from its newest release
// (deploy.mjs). Seeing this answer means that release has not been deployed here.
export default {
  fetch() {
    return new Response("graeae is not deployed here yet. Look at the latest build of this Worker in the Cloudflare dashboard.\n", {
      status: 503,
    });
  },
};
