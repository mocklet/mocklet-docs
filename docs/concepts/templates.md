---
title: "Templates and revisions"
description: "Templates keep a HAR for reuse; revisions track how it changes; mocks are spawned from them."
type: concept
prerequisites: [/concepts/mocks]
related: [/guides/web/templates, /guides/extension/save-template, /guides/web/export]
---

# Templates and revisions

A template is a [HAR](/concepts/glossary#har) that Mocklet keeps for you. A [mock](/concepts/mocks) expires, a template does not.
Use a template when you need the same fake API again: for each test run, for each teammate, or for
each branch.

## What a template holds

- **A name and a description.**
- **Revisions.** Each upload of a HAR creates a new revision with the next version number. The
  current revision is the latest one.
- **[Matching rules](/concepts/matching#ignore-rules)** stored with each revision. A revision made
  by uploading a HAR starts without rules unless you upload rules with it; a
  [patched entry](#change-one-response) keeps them.
- **Defaults for spawned mocks:** lifetime (3,600 seconds unless you set another), HTTPS (on) and latency emulation
  (on). The API, the CLI and the web app use the same defaults.
- **Public docs switch.** With `docs_public` on, the generated OpenAPI file, Postman collection and
  docs page can be read without signing in.
- **Replay settings** used by the [browser extension](/guides/extension/replay).

A template belongs to you or to a [workspace](/concepts/workspaces).

## Creating a template

Save a recording as a template in the [web app](/guides/web/templates), from the
[browser extension](/guides/extension/save-template), or with the CLI. The command prints the template ID
that the other commands take:

```sh
mocklet template create checkout.har --name checkout
```

## Spawning a mock

Spawning creates a new mock from the current revision. You can override the lifetime, HTTPS, latency
emulation and the [sequence mode](/concepts/sequences) for that mock. The template does not change.

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [CLI]
mocklet template spawn 01hxyztemplateid
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/templates/01hxyztemplateid/mocks" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ttl_seconds": 7200}'
```

:::

In a workspace every member can spawn mocks from the workspace's templates, viewers included.

To let people without an account start a mock, [share the template](/guides/web/share-template).

There are two spawn modes:

- `standard` (the default) creates one mock.
- `browser_replay` creates one mock per recorded host, for the extension to
  [replay on a live site](/guides/extension/replay). It can use an older revision instead of the
  current one.

## Revisions

Upload a new HAR to a template when the real API changes. Mocks you already spawned keep the revision
they were built from; new mocks use the new revision.

```sh
mocklet template revisions upload 01hxyztemplateid checkout-v2.har
mocklet template revisions list 01hxyztemplateid
```

`upload` makes the new file the whole HAR of the next revision. To grow the template instead, `accumulate` downloads the current HAR,
merges a new recording into it and uploads the result as the next revision:

```sh
mocklet template revisions accumulate 01hxyztemplateid new-session.har
```

## Change one response

To make one recorded answer fail, slow down or return other data, patch that entry instead of
uploading the whole HAR again. The patch creates the next revision from the current one with only the
response of entry `index` (zero-based, in `log.entries` order, as in
[matching rules](/concepts/matching#ignore-rules)) changed:

```sh
curl -X PATCH "https://api.mocklet.io/api/v1/templates/01hxyztemplateid/entries/3" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"base_version": 2, "status": 503, "status_text": "Service Unavailable",
       "body": "{\"error\":\"overloaded\"}", "mime_type": "application/json"}'
```

| Field | Changes |
| --- | --- |
| `status`, `status_text` | The status line |
| `headers` | All response headers, replaced by this list of `{"name", "value"}` |
| `body` or `body_base64` | The body, as text or as base64 for binary or deliberately broken bytes (not both) |
| `mime_type` | `content.mimeType`, and an existing `Content-Type` header when `headers` is omitted |
| `time_ms` | The recorded duration, replayed by mocks with [latency emulation](/guides/web/latency-failures#latency) |
| `base_version` | Optional guard: when the template's current version differs, the call fails with `409` and changes nothing |

Omitted fields keep the recorded value. The answer is the new revision (`201`). Unlike an upload, a
patch keeps the matching rules of the current revision, and the revision keeps its `secrets_redacted`
setting: a redacted template redacts the new response too and reports it in
[`redaction_report`](/concepts/redaction#what-was-replaced). Running mocks are not changed; spawn a new
mock to use the revision. Patching a workspace template needs the owner or editor role.

The MCP tool `mocklet_patch_template_entry` takes the same fields. The template editor in the web app
does the same by hand: [Edit entries](/guides/web/templates#edit-entries).

## Exports

A template can be downloaded as:

- the HAR of the current revision;
- an OpenAPI document inferred from the traffic, in YAML or JSON, for the current or any revision;
- a Postman collection of the current revision.

Generated OpenAPI and Postman exports always have secrets replaced, even when the revision kept them.
See [Export to HAR, Postman, OpenAPI](/guides/web/export).

## Secrets in templates

Whether secrets were replaced is decided when a revision is stored and is shown as `secrets_redacted`.
Mocks spawned from a revision inherit it. See [Secret redaction](/concepts/redaction).
