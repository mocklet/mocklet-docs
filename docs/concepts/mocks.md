---
title: "Mocks"
description: "What a mock is, how long it lives, how to extend it and what happens when it expires."
type: concept
prerequisites: [/concepts/how-it-works]
related: [/guides/web/create-mock, /guides/testing/mock-lifetime, /reference/runtime]
---

# Mocks

A mock is a running copy of recorded traffic. It has its own URL, answers the requests that were
recorded and stops answering when its lifetime ends.

## What a mock has

| Field | Meaning |
| --- | --- |
| `mock_id` | Identifier, also the first label of the mock's host name |
| `base_url` | Where the mock answers, for example `https://abc123.mocklet.io` |
| `expires_at` | When the mock stops answering (RFC 3339, UTC) |
| `ttl_seconds` | The lifetime that was last applied, at creation or by a later change |
| `status` | `active`, `expired` or `deleted` |
| `workspace_id` | The [workspace](/concepts/workspaces) that owns the mock; empty for a personal mock |
| `sequence_mode` | How repeated requests walk through recorded responses; see [Response sequences](/concepts/sequences) |
| `secrets_redacted` | Whether secrets were replaced at creation; see [Secret redaction](/concepts/redaction) |
| `parent_mock_id` | Set on the child mocks of a [cross-domain](/concepts/cross-domain) group |

The full list is in the [API reference](/reference/api/).

## Creating a mock

A mock is built from a [HAR](/concepts/glossary#har) or from an [API contract](/concepts/contracts). You can:

- upload a HAR in the [web app](/guides/web/create-mock) or with the [CLI](/integrations/cli);
- spawn a mock from a [template](/concepts/templates), which keeps the HAR for reuse;
- send a HAR to the API;
- start a version or a proposal of a contract, see [Mocks from a contract](/reference/contract-mocks).

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [CLI]
mocklet mock create checkout.har --ttl-seconds 86400
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/mocks?ttl_seconds=86400" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @checkout.har
```

:::

The mock answers at `base_url` as soon as the call returns.

## Settings chosen at creation

| Setting | Default in the API | What it does |
| --- | --- | --- |
| `ttl_seconds` | none, required | Lifetime in seconds, from 1 to 31,536,000 (one year) |
| `ssl_enabled` | `true` | Return an `https://` URL in `base_url`. The mock answers over HTTPS either way; pass `ssl_enabled=false` for an `http://` URL |
| `latency_emulation` | `false` | Wait about as long as the recorded response took; see [Latency, SSL and failures](/guides/web/latency-failures) |
| `sequence_mode` | `cycle` | `cycle` or `stick_last`; see [Response sequences](/concepts/sequences) |
| `redact_secrets` | `true` | Replace secrets with `[REDACTED]`; see [Secret redaction](/concepts/redaction) |
| `replace_links` | `false` | Rewrite links in responses to point at the mock |
| `cross_domain_main_domain` | none | Make one mock per host; see [Cross-domain mocks](/concepts/cross-domain) |

Clients may choose other defaults. The web app, for example, keeps secrets unless you turn redaction on.

## Lifetime

A mock lives for `ttl_seconds` from the moment it is created. When `expires_at` passes, the status
becomes `expired` and the runtime answers every request with `410 mock_gone`. An expired mock cannot
be brought back: create a new one from the same HAR or template.

You can reset an active mock's lifetime with the CLI or the [MCP tool](/reference/mcp#mocks)
`mocklet_extend_mock`. The new lifetime runs **from now** and replaces the time left, so a
shorter value brings the expiry forward. For a [cross-domain](/concepts/cross-domain) or
[browser replay](/guides/extension/replay) group, all mocks get the same new expiry.

::: code-group

```sh [CLI]
mocklet mock extend abc123 --ttl 30d
```

```sh [CLI in seconds]
mocklet mock extend abc123 --ttl-seconds 2592000
```

```json [MCP arguments]
{"mock_id": "abc123", "ttl_seconds": 2592000}
```

```sh [curl]
curl -X PATCH "https://api.mocklet.io/api/v1/mocks/abc123" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ttl_seconds": 2592000}'
```

:::

The runtime reads `expires_at` on every request, so the change takes effect at once. Extending an
expired or deleted mock returns `409 mock_not_active`. For a mock that needs to live for weeks, see
[Keep a mock alive](/guides/testing/mock-lifetime).

## Restart and delete

- **Restart** sets every response sequence of the mock back to the first recorded response. Use it
  before a test run that expects the same order every time. A
  [hybrid runner](/self-hosting/hybrid-runner) keeps its own sequences and is not reset.
- **Delete** stops the mock at once and removes it from your lists. Deleting the parent of a
  cross-domain group deletes its children too.

::: code-group

```sh [CLI]
mocklet mock restart abc123
mocklet mock delete abc123
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/mocks/abc123/restart" \
  -H "Authorization: Bearer $MOCKLET_TOKEN"
curl -X DELETE "https://api.mocklet.io/api/v1/mocks/abc123" \
  -H "Authorization: Bearer $MOCKLET_TOKEN"
```

:::

In a workspace, owners and editors can extend, restart and delete any mock. Viewers can do that only
with the mocks they created.

## Stats and misses

Every mock counts the requests it received, how many matched a recorded endpoint and how many missed.
It keeps a recent request history and the last 500 requests that missed, each with the difference
from the closest recorded request. See [Stats and unmatched requests](/guides/web/stats).
