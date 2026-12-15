# Deploying to GitHub Pages

The game is deployed to **https://umble.github.io/research-web-game-dev/** by the
"Deploy to GitHub Pages" workflow. It deploys a release: the code at its tag must pass the CI
checks, and its tag must be `v` followed by the version in `package.json` (for example `v0.1.1`
for `0.1.1`), so the version shown on the menu is the version that's live.

## One-time setup (a maintainer, in the repository settings)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Environments → github-pages → Deployment branches and tags:** add a tag rule
   `v*`. By default only `main` may deploy to Pages, and a published release runs from its tag.

## Releasing

1. Bump `version` in `package.json` (and `package-lock.json`, with `npm version <x.y.z> --no-git-tag-version`)
   in a release PR into `main`, and merge it.
2. Publish a GitHub release on `main` with the tag `v<x.y.z>`. The deploy starts by itself.
   Prereleases don't deploy by themselves; deploy one by hand if you want it live.

To deploy an existing release again, run the workflow by hand from the Actions tab and enter its
tag. Deploys run one at a time: a deploy started while another is running waits for it, and if
several are waiting, only the newest runs. Only releases from `v0.1.1` on can be deployed: earlier tags predate this workflow.
