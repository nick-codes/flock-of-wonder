# Deployment runbook

The source repository is canonical; generated static artifacts live on a separate `gh-pages` branch for each environment. Cloudflare manages DNS and redirects only. No Cloudflare Pages subscription or additional hosting service is required. This configuration requires repository administration and Cloudflare access.

## Owner setup (#14–16)

1. Create the public artifact repository **nick-codes/flock-of-wonder-production**. It contains generated assets only, not a second application. Grant the GitHub connector access if needed.
2. In both the source repository and production repository initialize a **gh-pages** branch with an empty or placeholder index.html and .nojekyll. Do not put private content there. In each Settings → Pages, select **Deploy from a branch**, gh-pages, /(root). The initial placeholder may be visible; use only public-safe text. Do not publish any manuscript.
3. In the source repository Settings → Environments create **staging** and **production**. Restrict staging deployments to main; restrict production to stable version tags (GitHub patterns may be broader; the workflow validates exact stable semver). Enable required reviewers for production if the organization plan supports it; otherwise enforce separate owner authorization before creating a tag. Protect release tags and main.
4. Create two narrowly scoped fine-grained GitHub credentials or equivalent GitHub App tokens with write access to Contents of only the appropriate publishing repository. If using PATs, choose expiration/rotation and organization approval as required. Store each as environment secret **PAGES_PUBLISH_TOKEN** in the corresponding environment of the source repository. Staging token targets flock-of-wonder only; production token targets flock-of-wonder-production only. Do not post tokens in issues or chat. A PAT/authorized App identity is used because a push by the default workflow GITHUB_TOKEN does not trigger a branch-based Pages build. Confirm the identity has permissions needed by Pages. Never use an organization-wide token if scoped access suffices.
5. Verify GitHub Pages eligibility, Actions access, repository rules and environment review availability. A run cannot publish until the destination branch and token exist. When staging Pages, DNS and the staging credential are configured, create the source repository Actions variable **STAGING_PAGES_READY** with value **true** (Settings → Secrets and variables → Actions → Variables). Until this flag is set, main builds and tests without attempting staging deployment. Once set, manually run Website CI and deployment on main or push an approved change to main. Production tags are not silently skipped: they require the production environment and publishing credential.

## Domains (#16)

Use GitHub's domain verification process for the organization before custom-domain assignment; add the requested TXT records in the appropriate Cloudflare zone and leave verification records in place. Follow current GitHub Pages custom-domain instructions; the expected DNS-only configuration is:

| Host | Proposed DNS / behavior |
| --- | --- |
| flockofwonder.nick.codes | CNAME to nick-codes.github.io; staging Pages custom domain |
| flockofwonder.org | GitHub Pages apex A records 185.199.108.153–156 (one record per address; confirm current GitHub guidance) |
| www.flockofwonder.org | CNAME to nick-codes.github.io; canonical redirect to apex (verify Pages behavior) |
| flockofwonder.com, www.flockofwonder.com | Cloudflare-proxied redirect-only records and a permanent redirect rule to https://flockofwonder.org |
| staging.flockofwonder.org | Optional Cloudflare-proxied redirect-only record and permanent redirect to https://flockofwonder.nick.codes |

Start GitHub Pages host records DNS-only to allow verification and certificate issuance. Set the staging custom domain to flockofwonder.nick.codes and, only after authorization for public cutover, set production custom domain to flockofwonder.org. Enable Enforce HTTPS once certificates are available. The workflow writes the matching CNAME in each artifact.

For redirect-only hosts use Cloudflare redirect rules matching the exact source hostnames, with a dynamic target such as concat("https://flockofwonder.org", http.request.uri.path), status 301, preserve query string enabled. For the optional staging alias use its own staging target. Ensure redirect-only DNS records are proxied and Cloudflare certificates are active; do not proxy unrelated DNS or change mail records. Validate HTTP and HTTPS, paths and query strings, no redirect loops, and canonical domain. Never cut over production until #18.

## Release

PRs run both environment builds and tests, including a Chromium desktop/mobile smoke test on staging artifacts. Main publishes staging once STAGING_PAGES_READY is true. A stable vMAJOR.MINOR.PATCH tag publishes production from the tagged commit only. After staging review and explicit production authorization, create the tag at the approved commit. The production environment uses its own credential and approval gate. A successful run publishes a version.json with source SHA and environment, then polls the live host and verifies routes and 404 status. If Pages or DNS is not ready, publishing/smoke checks may fail; inspect Actions logs and re-run the same approved ref after configuration. Staging is public and noindex is not security.

## Rollback

Use a previously approved stable tag and manually dispatch the workflow selecting that exact tag (or re-run its successful workflow after approval). Do not move or overwrite existing tags. Validate version.json, canonical URLs and HTTP status after rollback. Re-running main only affects staging. Keep production branch artifact-only. Rotate credentials through environment settings; never commit them.

## Live verification

After DNS and Pages setup, run:

```sh
node tools/smoke.mjs https://flockofwonder.nick.codes <approved-sha> staging
node tools/smoke.mjs https://flockofwonder.org <approved-sha> production
curl -I 'https://flockofwonder.com/books?source=test'
curl -I 'https://www.flockofwonder.org/books?source=test'
```

Expect HTTPS, correct SHA, 200 on known routes, 404 on unknown routes, correct production canonical and preserved path/query on redirects. Record evidence in #9 and #10. DNS and live deployments have not yet been verified.
