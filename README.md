# Flock of Wonder

The website project for Flock of Wonder, a church exploring curiosity, wonder, compassionate participation, and community.

This project will provide a public introduction to the church and, as publications are approved for release, a home for its theology books and companion resources.

**Status:** Planning and requirements review. The website is not yet launched.

## Project documentation

- [Product Requirements Document](docs/product-requirements.md) — proposed scope, architecture, launch criteria, and open decisions.
- [Issue tracker](https://github.com/nick-codes/flock-of-wonder/issues) — implementation work will be tracked here following requirements approval.

## Planned environments

| Environment | Address | Release policy |
| --- | --- | --- |
| Staging | https://flockofwonder.nick.codes | Pushes to main |
| Production | https://flockofwonder.org | Approved version tags |
| Alternate domain | https://flockofwonder.com | Permanent redirect to production |

The addresses above describe intended configuration, not currently verified live services.

## Technical direction

React 19, Vite 7, Tailwind CSS 4, React Router 7, Markdown-based content, npm, and GitHub Actions. Static hosting will use GitHub Pages with separate staging and production publishing destinations. Cloudflare will handle domain configuration and redirects.

The implementation will follow the conventions of [nick.codes](https://github.com/nick-codes/nick-codes.github.io), [M. Renee Designs](https://github.com/nick-codes/mreneedesigns), and [Notch](https://github.com/nick-codes/notch), as applicable.

## Content and contributions

This repository is public. Do not commit unpublished manuscripts, private church or member information, or credentials. Publication of theological content requires explicit editorial approval. Public visibility does not itself grant permission to reuse the church's writing or artwork; licensing terms will be established before publication.

Implementation and contribution instructions will be added after the project requirements are approved.
