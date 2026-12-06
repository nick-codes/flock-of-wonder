# Flock of Wonder infrastructure

Pulumi TypeScript with GCS DIY state. No Pulumi Cloud or GCP service account key. The application workflow remains independent.

## Architecture and owner responsibilities (#24)

The dedicated GCP project ID is `flock-of-wonder-infra` (both staging and production use separate state buckets and identities in this project). Install Node 22, npm, gcloud, jq, Pulumi CLI (compatible with the pinned SDK), and gh. You need permission to create the project, link an authorized billing account, enable APIs, and administer IAM, WIF, storage and KMS.

Run the owner-only setup from a local clone:

```sh
gcloud billing accounts list --filter='open=true'
bash infra/bootstrap-setup.sh --billing-account YOUR_BILLING_ACCOUNT_ID
```

Use the actual billing account ID from the first command. Add `--login` if you need interactive gcloud and Application Default Credentials authentication, and `--organization ID` or `--folder ID` if the new project belongs under a particular parent. If billing is already enabled, omit the account flag. The setup script creates/reuses the project, links billing only if necessary (never switches an existing billing account), enables the required APIs, selects the project and sets the ADC quota project. It does not provision any Pulumi resources or delete any old projects.

Review project IAM: only administrators should have access to the bootstrap bucket. Project-wide inherited IAM may override bucket-level isolation; do not grant broad storage or KMS roles to deployment identities. GCS storage, requests, KMS keys/operations and any retained versions incur usage-based costs. No compute services are provisioned. Confirm GCP budget and organization policy before applying.

Set PULUMI_CONFIG_PASSPHRASE locally to a strong unique value retained in a password manager (never commit or put into Actions). Run from a clone of the approved main branch:

```sh
bash infra/bootstrap.sh preview flock-of-wonder-infra us-central1
# Review the actual GCP resource plan before proceeding.
bash infra/bootstrap.sh apply flock-of-wonder-infra us-central1
bash infra/bootstrap.sh migrate flock-of-wonder-infra
bash infra/bootstrap.sh remote-preview flock-of-wonder-infra
bash infra/bootstrap.sh configure-github flock-of-wonder-infra
```

If apply fails partway through, preserve the local backend and use the same project, location and passphrase. Fix the reported error, run preview again to generate a fresh plan, review that it retains successfully created resources, then apply. Never migrate an incomplete bootstrap or delete the local backend to retry.

The local bootstrap backend is in ~/.local/share/fow-bootstrap/PROJECT (override FOW_BOOTSTRAP_DIR with a private absolute directory). It provisions three protected buckets (bootstrap, staging, production), separate KMS keys, service accounts and WIF pools/providers. Uniform access, public access prevention and object versioning are enabled. Version history is retained deliberately for recovery; review cost and retention before adding lifecycle expiration. The administrator-only bootstrap keeps its original passphrase secrets provider after export/import migration, avoiding dependence on the infrastructure it provisions for bootstrap recovery. The DNS stacks use the separate GCP KMS keys. No long-lived administrator identity is given to CI.

Migration saves the encrypted checkpoint and local stack settings, initializes the destination only if necessary, refuses to overwrite a different nonempty state, and compares URNs/IDs after import. Keep the recovery files and passphrase in secure administrator-controlled storage until remote preview is verified; remove temporary exports only after secure backup. Never run local apply again after migration starts. If interrupted, resume migrate; if remote state differs, stop and compare the encrypted checkpoints manually. If the bootstrap config file is lost restore the saved Pulumi.bootstrap.yaml. Recover state from a verified GCS object version or encrypted export only with the correct secrets provider and administrator approval; never blindly restore during an active operation. KMS automatic rotation keeps historical key versions; do not destroy old versions needed for decryption. Pulumi resource protection is intentional; removing it requires explicit administrator review.

The configure-github command writes only the five nonsecret outputs into the existing staging and production GitHub environments: GCP_PROJECT, GCP_WIF_PROVIDER, GCP_DEPLOY_SA, PULUMI_STATE_BUCKET, PULUMI_SECRETS_PROVIDER. It does not set credentials or readiness. Configure environment deployment branch rules: main only for infra; the existing application production release also needs version tags, so allow main plus approved version tags in production while WIF and the infra workflow independently reject non-main refs. Require production reviewers; if unavailable, restrict workflow dispatch to trusted administrators and explicitly authorize each production operation. The WIF subject is derived from immutable repository and owner IDs plus the environment claim, independent of GitHub's default subject format. The provider additionally verifies the main ref and exact infrastructure workflow claim. Do not broaden those conditions.

## Cloudflare configuration (#16)

Create separate zone-scoped API tokens and put them directly in source repository Settings → Environments → staging or production → Environment secrets → CLOUDFLARE_API_TOKEN. Staging: nick.codes only, Zone Read and DNS Read/Edit. Production: flockofwonder.org and flockofwonder.com, Zone Read, DNS Read/Edit and zone Single Redirects/rulesets Read/Edit as required by Cloudflare. Never share token values in an issue, chat or workflow output. Confirm current permission labels in Cloudflare's token UI. Configure environment variables:

| Environment | Variable |
| --- | --- |
| staging | CLOUDFLARE_NICK_CODES_ZONE_ID |
| production | CLOUDFLARE_ORG_ZONE_ID |
| production | CLOUDFLARE_COM_ZONE_ID |
| production (optional) | ENABLE_STAGING_ALIAS=true |

Zone identifiers must be exact and are verified by API. Optional staging.flockofwonder.org redirect is off by default; production alone owns any .org redirect ruleset. Do not grant staging credentials access to .org.

## First infrastructure deployment

Open Actions → Infrastructure → Run workflow, select main, staging, init. This initializes the DNS stack in its own GCS backend with the configured KMS provider. The encrypted Pulumi stack settings are saved to the same isolated bucket under stack-settings/ and restored for each subsequent run (needed before the first successful deployment, when config refresh has no prior update). Never put Cloudflare tokens into Pulumi config. If initialization is interrupted before the settings upload, stop and recover the settings from a secure copy or explicitly remove/reinitialize the verified empty stack; do not reinitialize a nonempty stack. Then choose preview. Preview reads live records and state, creates no Cloudflare resources, and rejects conflicting records, missing owned records or unrelated/shared rulesets. If the inventory reports matching unmanaged resources, review the named records against Cloudflare and explicitly run adopt. Adoption imports existing identical resources into state without changing DNS; provider IDs are zone-id/record-id for records and zones/zone-id/ruleset-id for rulesets. If conflicts exist, stop and reconcile them explicitly; there is no automatic delete/overwrite. Existing redirect rulesets are only adopted when they contain exactly the intended rule. An existing shared ruleset (even if otherwise legitimate) requires a separately designed ownership/integration plan; do not delete it.

Rerun preview after adoption, review counts and intended changes. Run apply on staging when approved; apply reruns inventory and produces a guarded saved plan. Deletion, replacement, unexpected imports and incomplete previews are blocked. The workflow does not upload state or plans. After verifying staging, optionally set repository Actions variable INFRA_STAGING_READY=true to enable staging apply on main changes touching infra. Keep this unset until manual initialization/adoption/first apply succeeds. PRs perform only checks. Production is always manual main dispatch, with explicit owner approval (#18) before init/adopt/apply as appropriate. Never apply production via a release tag. Preview is read-only with respect to Cloudflare; init/adopt explicitly mutate state. A preview blocked by adoption is intentional.

## DNS and routing

Staging: DNS-only CNAME flockofwonder.nick.codes → nick-codes.github.io. Production: four DNS-only apex A records 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 and www CNAME → nick-codes.github.io. Verify current GitHub Pages addresses before actual cutover. .com apex and www proxied A records point to documentation-only 192.0.2.1, with a Cloudflare single redirect rule returning 301 to https://flockofwonder.org plus original path and query. The optional .org staging alias uses the same pattern to staging. Cloudflare edge certificates must be active. GitHub Pages domain verification TXT and mail records are not managed or modified. Configure custom domain and Enforce HTTPS in GitHub Pages separately as documented. Never replace unrelated records. Current program intentionally refuses pre-existing nonmatching TTL/proxy/addresses or rulesets; reconcile with an explicit approved change before adoption. Turning off the optional alias after provisioning requires an approved protected-resource removal procedure; it will not silently delete it.

After staging apply, check the application workflow and the expected deployed SHA using tools/smoke.mjs. After production authorization, review production preview, apply DNS, configure Pages TLS and release the tagged application in coordinated order. Verify apex/www, .com path and query redirects, HTTPS and correct version/404s. Keep #9–11 open until live verification and release. For rollback, revert the reviewed infrastructure change, preview and approve an apply; destructive changes require a separate explicit protection-removal/recovery procedure. Roll back application independently via prior approved tag. Never use pulumi destroy to roll back.

## Dependency security

CI rejects high/critical npm audit findings. The reference infrastructure lockfile initially had one critical finding and four moderate findings; the compatible npm audit fix removes the critical finding. Review remaining moderate findings before production and keep the infrastructure lockfile maintained.

## Local validation

```sh
cd infra
npm ci
npm run typecheck
npm test
bash -n bootstrap.sh
```

References: [Pulumi DIY backends](https://www.pulumi.com/docs/iac/concepts/state-and-backends/), [Cloudflare redirects](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/), [GitHub Pages custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site), [Notch infrastructure workflow](https://github.com/nick-codes/notch/blob/main/.github/workflows/infra.yml).

## Pulumi language-host quality gate

Both Pulumi projects explicitly select their own tsconfig.json, extending the common ES2022 configuration. CI typechecks each project and exercises the actual Pulumi TypeScript entrypoints using the real language host, disposable local state and mocked resource registration for bootstrap, staging DNS and production DNS. No cloud credentials are required. A root tsc pass alone is insufficient. Run `bash infra/test-pulumi-typescript.sh` locally with the pinned Pulumi CLI after `npm ci` in infra/.
