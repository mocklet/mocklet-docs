# Mocklet documentation

Source of [docs.mocklet.io](https://docs.mocklet.io), built with [VitePress](https://vitepress.dev).

## Run locally

```sh
git clone --recurse-submodules https://gitlab.com/keystr0ke/mocklet-docs.git
cd mocklet-docs
npm ci
npm run dev        # syncs external pages, then serves http://localhost:5173
npm run build      # production build into docs/.vitepress/dist
npm run check      # frontmatter, sidebar and markdown checks (run after sync)
```

If you cloned without `--recurse-submodules`, run `git submodule update --init`.

## Where things live

| Path | What |
| --- | --- |
| `docs/` | Pages. One Markdown file per sidebar entry. |
| `docs/.vitepress/sidebar.ts` | The site structure. Every page must be listed here. |
| `docs/.vitepress/theme/` | Theme: brand styles, `PageMeta` (Before you begin / See also). |
| `external/self-hosted` | [mocklet-self-hosted](https://gitlab.com/keystr0ke/mocklet-self-hosted), pinned to a release tag. |
| `external/contract` | [mocklet-contract](https://gitlab.com/keystr0ke/mocklet-contract): the OpenAPI document. |
| `scripts/sync-external.mjs` | Copies the self-hosting guides and the OpenAPI document into `docs/` (git-ignored). |
| `scripts/check-pages.mjs` | Checks the frontmatter contract, the sidebar and orphan pages. |
| `examples/` | Code examples, Apache-2.0. |
| `deploy/` | nginx config and Nomad job for docs.mocklet.io. |

Self-hosting pages are maintained in mocklet-self-hosted: change them there, then
move the submodule to the new tag here.

## Page frontmatter

Every page starts with:

```yaml
---
title: Create a mock from a HAR
description: One or two sentences for search results and link previews.
type: guide            # tutorial | guide | concept | reference | integration
prerequisites: [/get-started/recording-har]   # optional: "Before you begin"
related: [/guides/web/endpoints, /concepts/mocks]  # required: "See also"
---
```

`npm run check` fails when a page is missing from the sidebar, links to a page
that does not exist, or no other page links to it.

## No secrets

Never commit tokens, passwords, keys or real customer data, and do not show them
in screenshots. Use placeholders such as `mk_live_...` or `$MOCKLET_TOKEN`.
The `secret_scan` CI job (gitleaks) fails the pipeline when a commit contains a secret.

## Demo mocks

Run `npm run gen:api-har` after updating the contract. To provision or renew
both mocks locally, set `MOCKLET_API_URL` to your management server (defaults
to `https://api.mocklet.io`), export `MOCKLET_DEMO_EMAIL` and
`MOCKLET_DEMO_PASSWORD`, then run `npm run demo-mocks`. Active mocks keep
their existing recordings and get another 30 days.

For an offline check, temporarily put
`{"mocks":[{"name":"mocklet-api","mock_id":"fake","base_url":"https://demo.invalid"}]}`
in `docs/.vitepress/docs-mocks.json`. Run `npx playwright install chromium`,
`npm run build` and `npm run test:demo-session`, then restore the file.
The test intercepts demo traffic and skips when the list is empty.

Schedule a weekly GitLab pipeline on the protected default branch (`master`) with `REFRESH_DEMO_MOCKS=true`.
Store the credentials and `DOCS_BOT_TOKEN` as masked, protected CI variables.
The bot needs API access and permission to commit to the default branch.
If URLs change and the token is missing, the refresh job fails and saves the
updated JSON as an artifact. You can also run the job manually on `master`.

## Deploy

Every merge to `master` builds the site, pushes an image to this project's
container registry and deploys it to Nomad (`deploy/nomad/docs.nomad.hcl`).

## License

Documentation text: [CC BY 4.0](LICENSE). Code examples in `examples/` and code
snippets in the pages: [Apache-2.0](examples/LICENSE).
