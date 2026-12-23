# Your graeae instance

Cloudflare's button made this repository. It holds no copy of [graeae](https://github.com/enzo-campanholo/graeae): each build fetches graeae's newest release and deploys it to your Worker. Your secrets are in Cloudflare, not here. Never write one in this repository.

How to set up and look after an instance is in [graeae's README](https://github.com/enzo-campanholo/graeae#readme).

## Updating

Nothing updates by itself. Before you update, read the [changelog](https://github.com/enzo-campanholo/graeae/blob/main/CHANGELOG.md): a release that needs a step by hand says so there. You cannot go back to an older release.

1. In the Cloudflare dashboard, open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) and select your Worker.
2. Open **Deployments**, then **View build history**.
3. Open the latest build and press **Retry build**.

Cloudflare keeps builds for 90 days. If there is none to retry, start a new one from here, on github.com:

1. Open this file and press the pencil (**Edit this file**).
2. Change anything, such as the date below.
3. Press **Commit changes**, and commit to the `main` branch.

Last updated by hand: never

## When a build fails

The last lines of the build's log say which step failed. Your instance keeps running the release it had.
