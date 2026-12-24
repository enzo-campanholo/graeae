# Your graeae instance

Cloudflare's button made this repository. It holds no copy of [graeae](https://github.com/enzo-campanholo/graeae): each build fetches graeae's newest release and deploys it to your Worker. Your secrets are in Cloudflare, not here. Never write one in this repository.

How to set up and look after an instance is in graeae's [install guide](https://github.com/enzo-campanholo/graeae/blob/main/INSTALL.md) (em português: [guia de instalação](https://github.com/enzo-campanholo/graeae/blob/main/INSTALL.pt-BR.md)).

## Updating

Nothing updates by itself. To hear about new releases, open [graeae's page](https://github.com/enzo-campanholo/graeae) (not this repository's), press **Watch**, choose **Custom** and select **Releases**: GitHub then notifies you of each one.

Before you update, read the [changelog](https://github.com/enzo-campanholo/graeae/blob/main/CHANGELOG.md): a release that needs a step by hand says so there. You cannot go back to an older release.

Start a build from here, on github.com:

1. Open this file and press the pencil (**Edit this file**).
2. Change anything, such as the date below.
3. Press **Commit changes**, and commit to the `main` branch.

Last updated by hand: never

The build starts by itself, fetches the newest release and deploys it, in about a minute and a half. To follow it, open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in the Cloudflare dashboard, select your Worker, then **Deployments** and **View build history**.

**The shortcut.** Once an edit here has started a build, you can open the latest build there and press **Retry build** instead. Cloudflare refuses that on the very first build, the one that made this repository, and keeps builds for 90 days. An edit here always works.

## When a build fails

The last lines of the build's log say which step failed. Your instance keeps running the release it had. To try again, start a build with an edit, as above.

A warning about "Missing required secrets" in the middle of the log is harmless: that step looks for secrets on the build machine, not on your Worker.
