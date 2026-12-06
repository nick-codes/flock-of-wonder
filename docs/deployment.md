# Deployment runbook

The source repository is canonical; generated static artifacts live on a separate `gh-pages` branch for each environment. Cloudflare manages DNS and redirects only. No Cloudflare Pages subscription or additional hosting service is required. This configuration requires repository administration and Cloudflare access.

## Owner setup (#14–16)

1. Create the public artifact repository **nick-codes/flock-of-wonder-production**. It contains generated assets only, not a second application. Grant the GitHub connector access if needed.
2. In both the source repository and production repository initialize a **gh-pages** branch with an empty or placeholder index.html and .nojekyll. Do not put private content there. In each Settings → Pages, select **Deploy from a branch**, gh-pages, /(root). The initial placeholder may be visible; use only public-safe text. Do not publish any manuscript.
3. In the source repository Settings → Environments create **staging** and **production**. Restrict staging deployments to main; restrict production to stable version tags (GitHub patterns may be broader; the workflow validates exact stable semver). Enable required reviewers for production if the organization plan supports it; otherwise enforce separate owner authorization before creating a tag. Protect release tags and main.
4. Create two narrowly scoped fine-grained GitHub credentials or equivalent GitHub App tokens with write access to Contents of only the appropriate publishing repository. If using PATs, choose expiration/rotation and organization approval as required. Store each as environment secret **PAGES_PUBLISH_TOKEN** in the corresponding environment of the source repository. Staging token targets flock-of-wonder only; production token targets flock-of-wonder-production only. Do not post tokens in issues or chat. A PAT/authorized App identity is used because a push by the default workflow GITHUB_TOKEN does not trigger a branch-based Pages build. Confirm the identity has permissions needed by Pages. Never use an organization-wide token if scoped access suffices.
5. Verify GitHub Pages eligibility, Actions access, repository rules and environment review availability. A run cannot publish until the destination branch and token exist. When staging Pages, DNS and the staging credential are configured, create the source repository Actions variable **STAGING_PAGES_READY** with value **true** (Settings → Secrets and variables → Actions → Variables). Until this flag is set, main builds and tests without attempting staging deployment. Once set, manually run Website CI and deployment on main or push an approved change to main. Production tags are not silently skipped: they require the production environment and publishing credential.

## Infrastructure and domains (#9, #16, #21–24)

Cloudflare DNS and redirects are managed through the separate [Pulumi infrastructure workflow](../infra/README.md). Do not manually create or replace managed records. The owner selects a dedicated GCP project, runs the reviewed bootstrap, configures scoped Cloudflare tokens and zone identifiers, and approves adoption of existing records. Pulumi provisions GCS state buckets, KMS and keyless GitHub WIF; no Pulumi Cloud account is needed.

GitHub Pages custom domain settings and domain ownership verification remain owner actions. Preserve existing verification TXT and mail records. Use DNS-only Pages records and enable HTTPS after certificate issuance. Production DNS apply is separately authorized by #18; application release tags never modify DNS. The optional staging alias in the .org zone is owned solely by the production infrastructure stack if enabled.

See the infrastructure runbook for setup, inventory/import, preview, apply, and recovery. Do not set automatic staging infrastructure readiness until the first manual preview/apply succeeds.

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

## Publication integrity and live verification

Publishing compares file contents using rsync checksums and independently verifies every current build file byte-for-byte before committing. Previous hashed assets under assets/ are retained to support cached HTML (review accumulated assets periodically; do not remove assets still referenced by cached pages). All other stale files are deleted. CI checks that every prerendered page references the same current CSS/JS and that computed styling loads in Chromium. Live verification retries for up to 15 minutes with cache-busting requests, logs actual observed version/status failures, and requires every route, 404 and CSS/JS asset to match the current build. A publish is not considered verified just because Pages built successfully. If verification fails, inspect the published branch and last logged mismatch before rerunning.
