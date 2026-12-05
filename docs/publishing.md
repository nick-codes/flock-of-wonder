# Editorial publishing

Only explicitly approved public content belongs in this repository. Forthcoming book metadata lives in src/content/books.js; stable slugs identify books independently of future title changes. No manuscripts, draft chapters, unpublished source files or private repository credentials belong here.

## Current pathway

1. The owner approves a title, description, publication status and rights.
2. Prepare a public-safe excerpt or outline from an approved source version. Record title, sourceVersion and approved: true in the book's excerpts list, with Markdown in markdown. An approval flag is a validation check, not authorization; the editor must actually approve the exact content before committing.
3. Open a PR containing only the approved export; review attribution, typography, citations, license and links. The restricted Markdown renderer treats content as text, never raw HTML.
4. Run CI and review staging. Publish on an approved release tag.

## Future private source repository

A separate private repository may hold versioned authoritative books and companion guides. Its export pipeline should produce a small reviewed allowlisted public payload (outline/excerpt/metadata, source version and provenance), never clone or synchronize the whole manuscript into this repository. Public CI must have no private source credentials. Agree on edition identifiers, copyright/licensing, export format, editorial approvers and revocation before implementing a cross-repository automation. Full online chapters, downloadable formats, search and donations are separate future work.
