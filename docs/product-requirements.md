# Product Requirements Document — Flock of Wonder Website

**Status:** Approved for implementation  
**Version:** 1.0 · December 5, 2026  
**Repository:** [nick-codes/flock-of-wonder](https://github.com/nick-codes/flock-of-wonder)  
**Approval:** Owner approved the PRD and proposed defaults on December 5, 2026; backlog creation and implementation authorized. Initial production release and manuscript publication require separate approval.

## 1. Product vision

Create the public digital home of Flock of Wonder. The website will introduce the church, invite exploration of its theology, and eventually provide access to its books and companion resources. It should embody curiosity in how it communicates, not merely describe curiosity as a theological principle.

The initial website should be useful before the books are ready for publication. It should grow into a durable publishing and community platform without requiring a premature investment in infrastructure, commerce, or membership systems.

### Goals

- Give a first-time visitor a clear, welcoming explanation of the church and its purpose.
- Make the theology approachable without requiring prior religious knowledge or agreement.
- Establish a discoverable, accessible publishing platform for long-form theology and practice resources.
- Provide an approved means of contacting the church when available.
- Keep operating costs and maintenance low through static hosting and automated release management.
- Keep ownership of content, source code, domains, and deployment under the organization's control.

### Non-goals for the initial release

- Online membership accounts, private communities, minister administration, event booking, retreats, payment processing, or donations.
- A custom backend, database, or CMS.
- Publication of unfinished manuscripts or unapproved excerpts.
- Making assertions about incorporation, tax exemption, charitable deductibility, leadership, meeting locations, or services that have not been verified and approved.
- Creating an organization-wide tooling repository as a prerequisite for launch.

## 2. Audience and user journeys

| Audience | Need | Desired journey |
| --- | --- | --- |
| Curious first-time visitor | Understand what the Flock is and whether it resonates | Home → About → Theology |
| Theology reader | Find the work and understand how to approach it | Books → Book detail → Approved reading or download |
| Returning reader | Resume exploration and locate a particular chapter or practice | Library → Book → Chapter (when published) |
| Prospective participant | Learn whether and how to engage with the community | About → Contact or approved participation information |
| Church editor | Review and publish accurate content without developer-intensive changes | Edit approved content → Review staging → Approve release |
| Maintainer | Operate the site securely and predictably | Pull request → CI → Staging → Tagged production release |

These audiences are proposed; owner approval will establish priorities. Do not assume that visitors share a particular religious identity or background.

## 3. Scope and release strategy

### Phase 1 — Public introduction (MVP)

Launch a coherent, responsive informational site, with approved church introduction, theology overview, a book catalog (including forthcoming titles if authorized), and a contact route if one is available. Implement the publishing foundations, not a requirement to publish full books at launch.

### Phase 2 — Theology library

After editorial approval, publish selected excerpts or complete works, chapter navigation, edition metadata, downloads, and potentially search. The publishing format and release rights must be agreed before manuscript ingestion.

### Phase 3 — Community services

Evaluate practices, events, gatherings, membership, donations, educational resources, minister resources, and community participation features as actual operational needs emerge. Each feature involving personal data, safeguarding, payments, or restricted access requires separate requirements and approval.

## 4. Information architecture

Proposed public navigation for Phase 1:

| Route | Page | Purpose and acceptance |
| --- | --- | --- |
| / | Home | Clear identity, approved introductory copy, primary invitation to explore, links to theology and books |
| /about | About the Flock | Explain purpose, values, and current organizational status using approved facts |
| /theology | Our Theology | Accessible introduction to the theology; connect readers to the books without presenting speculative claims as established fact |
| /books | Books | Catalog of approved publications and forthcoming works; status clearly identified |
| /books/:slug | Book detail | Approved description, edition/status, available formats or a clear forthcoming indication |
| /contact | Contact | Approved contact method or transparent statement of availability; no invented address or inactive form |
| /privacy | Privacy | Accurate statement of actual website data handling and third-party services, as applicable |
| /404 | Not found | Helpful navigation back to the site; unknown paths must return HTTP 404 |

Possible later routes: /practices, /community, /events, /governance, /faq, and /books/:slug/:chapter. Add only when content and ownership are ready. No empty navigation destinations or placeholder links in the public release.

### Content and editorial voice

- Use inclusive, accessible language and open-ended invitations to explore.
- Reflect the theology's emphasis on wonder, curiosity, compassion, participation, consent, and non-domination without asserting that every reader must adopt its conclusions.
- Distinguish theological propositions, practical invitations, and factual claims. Avoid coercive conversion language, promises of healing or prosperity, and unsupported claims.
- Present consent and safeguarding commitments clearly where relevant; curiosity does not require ambiguity about boundaries.
- Draft copy from explicitly approved source material. Do not infer or announce church policies, legal status, leadership, or services.
- Use the working manuscript title *The Curiosity of Participation* and companion guide only as planning references until the final title, public description, and publication status are approved.

## 5. Functional requirements

Priority: **P0** = launch requirement; **P1** = subsequent publishing release or optional launch enhancement; **P2** = future scope.

| ID | Priority | Requirement | Acceptance criteria |
| --- | --- | --- | --- |
| FR-01 | P0 | Public site navigation | All approved pages accessible from appropriate navigation; active state, mobile menu, keyboard support; no dead links |
| FR-02 | P0 | Home and church introduction | Owner-approved copy answers what the church is and how to explore it; no unsupported claims |
| FR-03 | P0 | Theology overview | Approved approachable summary with links to relevant resources; clear distinction between published and forthcoming material |
| FR-04 | P0 | Book catalog | Data-driven listing, stable slugs, status labels, approved title/description; unpublished content excluded |
| FR-05 | P0 | Book detail | Display only approved metadata, formats, and working links; no unavailable purchase or download controls |
| FR-06 | P0 | Contact and privacy | Approved contact path when available, truthful privacy disclosure; no collection of personal information without approval |
| FR-07 | P0 | Editorial content separation | Navigation, site metadata, page copy, and book metadata separated from React presentation; schema validation fails builds on invalid required fields |
| FR-08 | P0 | Static route and metadata generation | Every known public route returns HTTP 200 on direct access and refresh, with correct page title, description, canonical URL and relevant content in HTML |
| FR-09 | P0 | Error handling | Unknown routes serve a useful genuine 404; missing content fails build or is explicitly omitted |
| FR-10 | P0 | Environment isolation | Staging and production independently deployable; staging excluded from indexing; no staging canonical URLs in production |
| FR-11 | P1 | Online reading | Approved chapter content, readable typography, table of contents, previous/next navigation, stable deep links and edition attribution |
| FR-12 | P1 | Downloadable publications | Approved PDF/EPUB or other formats with edition, file type and size; links checked; publication rights documented |
| FR-13 | P1 | Library search and discovery | Evaluate client-side search over approved published content; no backend required unless justified |
| FR-14 | P2 | Community engagement | Separately scoped events, membership, donations, and educational services; no implementation without operational and privacy requirements |

## 6. Design and experience requirements

The visual identity should be distinct from nick.codes and convey warmth, openness, contemplation, and wonder without resembling a commercial consulting site. The identity must remain readable and usable rather than relying on symbolic imagery alone.

- Establish semantic design tokens, typography, spacing, reusable components, imagery guidelines, and logo treatment after owner review.
- Use a calm, editorial reading experience with comfortable line length, responsive typography, and uncluttered navigation.
- Provide accessible focus styles, skip links, meaningful headings and landmark regions, sufficient contrast, keyboard-operable controls, alternative text, and reduced-motion support.
- Support phone, tablet, and desktop layouts without horizontal overflow at normal viewport sizes.
- Prefer original or properly licensed imagery; retain attribution and usage records.
- Avoid intrusive overlays, forced signup, autoplay, and unnecessary motion.

**Design approval:** Provide a staging preview of the home page, interior page, and representative book page before finalizing the design. Branding is not yet approved; proposed aesthetic direction is a working hypothesis.

## 7. Content and publishing architecture

Use repository-managed structured content and Markdown, following the separation of content from UI in nick.codes. A suggested layout (not a binding implementation specification):

```text
docs/
  product-requirements.md
  architecture/
  deployment.md
src/
  components/
  pages/
  content/
    site.js
    routes.js
    books/
  index.css
public/
  images/
tools/
  build-content.mjs
  post-build.mjs
.github/workflows/
```

Book metadata should support stable ID/slug, title, subtitle, description, publication status, edition/version, authorship or attribution, license, chapter order and optional approved download URLs. Distinguish forthcoming from published books. Define the final schema during implementation.

The source manuscript remains separate from this public repository until publication approval. The editorial workflow should allow approved material to be exported from the authoritative manuscript, normalized into Markdown, reviewed for formatting and citations, and released as a versioned publication. Do not create an automatic ingestion process that exposes draft material. The canonical source, export mechanism, edition strategy, and copyright/license remain decisions.

## 8. Technical architecture

### 8.1 Stack

Adopt the existing architecture from [nick-codes.github.io](https://github.com/nick-codes/nick-codes.github.io):

| Component | Direction |
| --- | --- |
| UI | React 19 |
| Build and development | Vite 7 |
| Styling | Tailwind CSS 4, CSS-first semantic theme |
| Routing | React Router 7 |
| Content | Markdown, gray-matter, marked; validated metadata |
| Quality | ESLint 9; automated route and content tests |
| Dependencies | npm, committed lockfile, supported pinned Node LTS |
| Hosting | GitHub Pages, separate staging/production publishing destinations |
| CI/CD | GitHub Actions |
| Domains | Cloudflare DNS and redirects managed by Pulumi; GitHub Pages TLS configuration |

Use compatible patched versions within the selected stack; document any deviation. Reuse patterns rather than copying personal branding, personal content, or credentials. Maintain README, AGENTS.md, CLAUDE.md, architecture decisions and deployment documentation. Prefer static rendering or build-time prerendering of meaningful page content for discoverability; simply copying an SPA shell to each route is insufficient for non-JavaScript readers and crawlers. Sanitize rendered Markdown or restrict it to reviewed trusted content with an explicit raw-HTML policy.

### 8.2 Multi-repository hosting

Use the model established by [M. Renee Designs](https://github.com/nick-codes/mreneedesigns/blob/main/package.json), not a new Cloudflare Pages hosting dependency. Automate the environment selection and release gating patterned after [Notch](https://github.com/nick-codes/notch/blob/main/.github/workflows/deploy.yml).

| Repository | Role |
| --- | --- |
| nick-codes/flock-of-wonder | Canonical source, documentation, issues, CI, staging Pages |
| nick-codes/flock-of-wonder-production | Proposed public artifact-only production Pages repository; name pending confirmation |

Staging and production require separate Pages publishing destinations because each Pages site has its own custom domain. Prefer a gh-pages branch per destination, or native Pages Actions deployment where compatible with the same architecture. Choose the exact publishing mechanism during implementation and verify it triggers actual Pages deployments; do not assume pushes authenticated with GITHUB_TOKEN trigger branch-based Pages builds. The production repository must not become an independently edited source tree.

No paid hosting subscription or new running service is planned. Confirm Pages usage limits, suitability for the planned content, and GitHub organization entitlements before launch or adding commerce.

### 8.3 Domains and canonicalization

| Host | Planned behavior |
| --- | --- |
| flockofwonder.org | Canonical production website, HTTPS |
| www.flockofwonder.org | Permanent redirect to canonical production |
| flockofwonder.com | Permanent redirect to canonical production |
| www.flockofwonder.com | Permanent redirect to canonical production |
| flockofwonder.nick.codes | Primary staging website, HTTPS |
| staging.flockofwonder.org | Proposed optional redirect to primary staging; owner to confirm |

Use Cloudflare for registered domains, DNS and redirect rules. Preserve request paths and query strings on redirects, avoid loops and unnecessary hops, and ensure HTTPS works before switching traffic. Verify custom domain ownership, Pages CNAME configuration and certificate provisioning before DNS cutover. Do not change unrelated DNS or mail records. Staging should be marked noindex and excluded from production sitemaps. Noindex is not confidentiality; all deployed content must be safe for public access.

### 8.3.1 Infrastructure as code (approved change)

Use two TypeScript Pulumi projects under infra/: an administrator-owned bootstrap and separate Cloudflare DNS stacks. The bootstrap provisions GCS DIY state, versioning and public-access prevention, separate staging and production state buckets and KMS keys, and repository/ref/environment-restricted GitHub Workload Identity Federation identities. Bootstrap begins with a local backend and migrates to an administrator-only GCS bucket; retain a verified recovery copy. No Pulumi Cloud or long-lived GCP service-account keys. Use a dedicated owner-selected GCP project.

A separate infrastructure workflow validates PRs without credentials, supports explicit stack initialization, read-only preview, approved adoption of matching existing resources and protected apply. Main changes may apply staging only after bootstrap readiness; production changes require manual authorization independent of release tags. Never replace unrelated DNS or shared rulesets. The production stack exclusively owns any optional .org staging redirect. Owner supplies scoped Cloudflare tokens and zone IDs. See [infrastructure runbook](../infra/README.md) and issues #21–24.

### 8.4 Release pipeline

| Trigger | Behavior |
| --- | --- |
| Pull request | Clean install, lint, build, automated tests; no deployment |
| Push to main | Validate, build and publish staging |
| Stable version tag vMAJOR.MINOR.PATCH | Validate tagged SHA, build production artifact, gate release and publish production |
| Manual workflow dispatch | Controlled redeployment/rollback, with environment-specific permissions and production approval |

Use the Notch main-to-staging and tag-to-production convention without duplicating its GCP-specific infrastructure. Production must deploy the exact approved tagged source SHA, never a moving main branch. Require a separate production approval gate where the account supports it; otherwise document and enforce the agreed release authorization procedure. Prevent staging jobs from accessing production credentials. Pin third-party actions to reviewed immutable references, use scoped credentials and environment secrets, never print secrets, and avoid privileged execution of untrusted pull request code.

Artifacts must include correct environment-specific CNAME/configuration and version traceability. Use independent concurrency controls so staging does not wait on production approval or overwrite production. Verify deployment with live HTTP status, expected version, assets, deep routes, TLS and canonical checks. Document rollback to a known-good approved artifact or tag without rewriting release history.

### 8.5 Shared tooling

Coordinate conventions with Notch, Attain, nick.codes and M. Renee Designs. A [M. Renee Designs automation ticket](https://github.com/nick-codes/mreneedesigns/issues/1) already exists. Keep local workflow interfaces and scripts small and composable; defer a shared engineering-toolkit repository until repeated stable implementations justify extraction. Consider versioned reusable workflows for frontend CI, Pages publishing, release metadata and smoke checks first. Do not force application-specific deployment logic into a generic pipeline. Attain's existing architecture has not been reviewed and is not assumed to match.

## 9. Non-functional requirements

| ID | Requirement | Proposed verification |
| --- | --- | --- |
| NFR-01 | Accessibility | Target WCAG 2.2 AA; automated checks plus manual keyboard, focus, zoom, contrast and screen-reader spot checks |
| NFR-02 | Performance | Aim for LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 at 75th percentile when field data exists; prelaunch mobile lab tests and documented exceptions |
| NFR-03 | Reliability | Static site without runtime dependency on external content services; all known routes and assets pass smoke tests |
| NFR-04 | Discoverability | Page-specific metadata, canonical links, production sitemap, social previews and meaningful prerendered HTML |
| NFR-05 | Security | HTTPS, least privilege, reviewed dependencies, no secrets or private content in repository/build; verify no high-severity known exploitable dependency issues before release |
| NFR-06 | Privacy | No analytics, cookies, third-party embeds or user data collection by default; disclose actual hosting and external services; review additions separately |
| NFR-07 | Maintainability | Reproducible builds, documented local setup, content schema, release and rollback procedures, minimal duplicated configuration |
| NFR-08 | Cost | Target zero incremental hosting subscription costs; monitor repository/artifact/Actions usage and domain renewal costs separately |
| NFR-09 | Browser compatibility | Test current stable Chrome, Safari, Firefox and Edge plus mobile Safari/Chrome; document any limitations |

These are proposed engineering targets, not claims of current compliance or measured performance.

## 10. Delivery plan and dependencies

This backlog outline is approved for ticket creation and implementation.

| Work package | Depends on | Deliverable |
| --- | --- | --- |
| WP-01 Requirements and editorial decisions | Owner review | Approved PRD, sitemap, content inventory and release scope |
| WP-02 Repository scaffold and engineering standards | WP-01 | React/Vite/Tailwind foundation, build, lint, docs |
| WP-03 CI and hosting bootstrap | WP-02, destination repository and credentials | Independent staging/production workflows and deployment runbook |
| WP-04 DNS and canonical routing | WP-03, authorized Cloudflare access | Verified staging/production domain plan and redirect configuration |
| WP-05 Visual identity and shell | WP-01, WP-02 | Approved design, responsive layout and navigation |
| WP-06 Church pages and content | WP-01, WP-05 | Approved introductory and contact pages |
| WP-07 Book catalog and publishing foundation | WP-01, WP-02, WP-05 | Validated metadata, catalog, book detail, publication workflow |
| WP-08 Static rendering, SEO and accessibility | WP-02, WP-05–07 | Correct routes/statuses, metadata, sitemap and accessible UI |
| WP-09 QA and launch readiness | WP-03–08 | Verified staging, documented testing and rollback |
| WP-10 First production release | WP-09, separate owner authorization | Tagged deployment, production smoke checks and confirmed redirects |
| WP-11 Future library expansion | Editorial approval after MVP | Chapter reader, editions, downloads and potential search |
| WP-12 Shared tooling evaluation | Proven repeated workflows | Decide whether to extract reusable workflows; not a launch blocker |

Work packages can be split into reviewable tickets once the owner approves the PRD. Parallelize independent work without publishing before the launch gate. DNS preparation may be performed before release, but production cutover requires authorization.

## 11. Launch acceptance checklist

- [ ] Owner approves requirements, content, navigation, and visual identity.
- [ ] All launch pages have meaningful approved content, no dead links or unverified claims.
- [ ] Book publication status is accurate; no drafts or unapproved assets are accessible in repository or deployed site.
- [ ] CI passes; direct routes, refresh, unknown-path 404, assets and metadata verified.
- [ ] Accessibility and responsive checks pass or exceptions are explicitly accepted.
- [ ] Staging deploys from main, production deploys only from approved stable tags or authorized rollback.
- [ ] Production credentials isolated; release provenance and rollback tested.
- [ ] HTTPS, production canonical URL and domain redirects tested after authorized cutover.
- [ ] Privacy disclosure matches actual services; no unapproved collection or tracking.
- [ ] Owner separately approves the initial production release.

Success at launch means visitors can understand the church, locate approved resources, and navigate the website reliably; maintainers can release or roll back without manual build copying. Do not invent traffic, conversion or growth targets before the church establishes its engagement goals.

## 12. Owner review questions

Owner approved all proposed defaults on December 5, 2026, provisionally; any change is subject to review. No donations at launch; revisit in coming weeks. A future private versioned manuscript repository may publish explicitly approved excerpts and outlines to the public site. Do not give public builds access to private manuscript sources.

| ID | Question | Proposed default |
| --- | --- | --- |
| D-01 | Who is the primary audience, and what should a visitor do after reading the home page? | Curious newcomers; invite them to explore the theology and books |
| D-02 | How should the church introduce itself? Is there an approved mission, tagline, short description or founding statement? | Draft from approved theology and avoid unverified organizational claims |
| D-03 | Which initial pages are needed? Should practices, governance, community, or FAQ appear at launch? | Home, About, Theology, Books, Contact, Privacy as appropriate; defer other pages |
| D-04 | Is the initial theology catalog forthcoming-only, approved excerpts, or full online text? What are the final book titles and descriptions? | Catalog with forthcoming status until explicit publication approval |
| D-05 | Should books be freely readable/downloadable, sold elsewhere, or offered under another model? What copyright/license applies? | Do not assume free distribution or payment; approve rights and formats first |
| D-06 | Which manuscript versions are authoritative, and who approves exported content and subsequent editions? | Owner-designated approved source; versioned editorial review |
| D-07 | Is there existing logo artwork, a palette, preferred typography, imagery or visual references? | Explore a distinct warm editorial design for approval |
| D-08 | What church contact address may be published, and should a mailing list or participation inquiry be offered? | Approved email only if available; no form or mailing list without decision |
| D-09 | What founding status, governance, leadership, safeguarding commitments, meeting details, or location may be disclosed? | Publish verified approved facts only; no assumptions |
| D-10 | Is flock-of-wonder-production the desired production repository name, and should staging.flockofwonder.org redirect to flockofwonder.nick.codes? | Yes to proposed name; optional staging alias, subject to approval |
| D-11 | Is a manual production approval in addition to a version tag desired? Who can authorize releases? | Tag plus approval where supported; owner controls first launch |
| D-12 | Is analytics needed at launch? | None initially; evaluate privacy-conscious aggregate analytics later |
| D-13 | Is an online donation or membership path required at launch? | Defer until separate requirements, operational readiness and hosting suitability review |
| D-14 | Are there preferred accessibility, language, internationalization or content formatting requirements beyond the proposed defaults? | English initial release, accessible architecture with later localization possible |

## 13. Risks and assumptions

| Risk or assumption | Mitigation |
| --- | --- |
| Public repository exposes draft theology even if not deployed | Keep unpublished material out of Git and public build artifacts; editorial review before commit |
| Pages branch authentication does not trigger deployment | Test actual deployment trigger early; use appropriate scoped authentication or native Pages workflow |
| Separate publishing repositories drift | One canonical source; generated artifacts only; trace source SHA and prohibit manual production edits |
| Domain and certificate conflicts | Verify ownership, custom domain mappings and TLS before DNS cutover |
| SPA fallback serves valid-looking pages with 404 or duplicate metadata | Generate real static route output; test status and HTML independently of JS |
| Unapproved public claims or ambiguous publication rights | Explicit review gate; no invented facts; establish licensing before distribution |
| Feature creep increases costs and data obligations | Static MVP; separate approval for backend, forms, membership, payments, and other future services |
| Shared tooling introduces premature coupling | Keep workflows local and consistent; extract only demonstrated common functionality |
| Organization plan does not support desired environment protections | Verify entitlements and document equivalent authorization controls before launch |

## 14. Reference implementations

- [nick-codes.github.io package.json](https://github.com/nick-codes/nick-codes.github.io/blob/master/package.json) — frontend stack and build scripts.
- [nick-codes.github.io CLAUDE.md](https://github.com/nick-codes/nick-codes.github.io/blob/master/CLAUDE.md) — content separation, semantic design tokens and static route checks.
- [M. Renee Designs package.json](https://github.com/nick-codes/mreneedesigns/blob/main/package.json) — separate development and production remotes and Pages publishing.
- [Notch deployment workflow](https://github.com/nick-codes/notch/blob/main/.github/workflows/deploy.yml) — main/staging, tag/production, approval and environment isolation.

## 15. Approval and change control

The owner has approved the PRD defaults and authorized implementation and backlog creation. Record changes in this document or linked architecture decisions. Production launch, actual DNS cutover and manuscript publication remain separately gated. Owner actions for infrastructure and editorial approvals are tracked independently.
