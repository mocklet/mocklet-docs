---
title: "Export to HAR, Postman, OpenAPI"
description: "Download a template as a HAR file or a Postman collection, or view and download the OpenAPI document generated from its traffic."
type: guide
prerequisites: [/guides/web/templates]
related: [/concepts/templates, /guides/testing/export-import, /guides/migrate/postman]
---

# Export to HAR, Postman, OpenAPI

A [template](/concepts/templates) can leave Mocklet in three formats:

| Format | Use it to |
| --- | --- |
| HAR | Keep the recording in a repository, use it as a [drift baseline](/guides/testing/drift-ci), or replay it locally with `mocklet mock serve` |
| Postman collection | Explore and call the recorded requests in Postman or a compatible client |
| OpenAPI | Document the API as it behaves, seed a [contract](/guides/web/contracts-create), or generate a client |

To move whole templates between Mocklet servers, use [Export and import](/guides/testing/export-import)
instead.

## From the web app

On **Templates**, open **⋮** at the end of the template's row:

| Menu item | Result |
| --- | --- |
| **Download HAR** | Saves `template-<id>.har.json`: the HAR of the current revision |
| **Postman** | Saves `template-<id>.postman_collection.json` |
| **OpenAPI** | Opens the generated OpenAPI document in a viewer in a new tab |

For an older revision, choose **Revisions** and then **OpenAPI** next to the revision. That downloads
`template-<id>-v<N>-openapi.yaml`.

## What the OpenAPI document contains

The document is inferred from the recorded traffic of the revision:

![The OpenAPI viewer showing the Coffee shop template](/screenshots/web/openapi-viewer.webp)

- Paths that differ only in an ID are merged into one templated path: `/products/1` and `/products/3`
  become `/products/{productId}`.
- Operations are grouped into tags by the first path segment, such as `orders` and `products`.
- Each recorded status gets a response with a schema inferred from the recorded bodies. In the
  example, `/products/{productId}` has a `404` response from `/products/3` and a `503` response
  from the edited `/products/1`.
- The server is the mock host, `https://{mockId}.mocklet.io`, with `mockId` as a variable. Set it to a
  running mock's ID to try requests from the viewer.

The inference sees only what was recorded. Fields that never appeared, statuses that never happened
and query parameters nobody sent are not in it. Review the document before you publish it.

### Very large templates

- A template with more than 20,000 endpoints has no OpenAPI document and no Postman collection, and one whose
  Postman collection would become too large is refused too: `413 request_too_complex`. Its HAR can still be
  downloaded.
- Of a template with very many different fields or very large bodies, the OpenAPI document describes a part: up to
  1,000 fields of one object, 100 examples of one response and 50,000 fields in all. A warning in the document says when something is
  left out. A [contract patch](/guides/web/contract-proposals) from such a request is refused.

These limits apply in Mocklet Cloud.

## Secrets

Exported HAR files contain what the revision stores. If the revision kept secrets (no
**Secrets redacted** tag), the HAR has the real tokens and cookies. Generated OpenAPI documents and
Postman collections always have secrets replaced. See
[Secrets in templates](/concepts/templates#secrets-in-templates).

## From the CLI

The same exports, for scripts and CI:

```sh
mocklet template export har <template-id> -o coffee-shop.har
mocklet template export postman <template-id> -o coffee-shop.postman_collection.json
mocklet template export openapi <template-id> -o openapi.yaml
mocklet template export openapi <template-id> --format json --revision 1 -o openapi-v1.json
```

See the [CLI reference](/reference/cli/#mocklet-template-export).

## Share the documentation without signing in

By default, exports need a signed-in user or a [service token](/guides/teams/service-tokens). To let
anyone with the template ID read the generated OpenAPI, Postman collection and API docs page, make the
template's docs public:

```sh
mocklet template update <template-id> --docs-public
```

The **⋮** menu then also offers **Docs**, which opens the rendered API documentation. Only do this for
templates without secrets and without anything you would not publish.
