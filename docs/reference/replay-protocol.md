---
title: "Browser replay protocol"
description: "Wire protocol between the Mocklet extension and the runtime for replaying a template on a live site: group model, manifest, request and response headers, outcomes."
type: reference
prerequisites: [/guides/extension/replay]
related: [/reference/runtime, /concepts/cross-domain, /concepts/sequences, /reference/api/]
---

# Browser replay protocol

Browser replay lets the Mocklet extension answer requests of a live page from a [template](/concepts/templates) [revision](/concepts/glossary#revision).
The extension intercepts matching page requests and sends them to the runtime mock that owns the
request origin. This page describes protocol version `1.0`: the contract between the extension and
the runtime. You need it only if you build your own replay client or debug one; the extension
implements all of it.

The management calls (spawn, manifest, restart, delete) are part of the [Management API](/reference/api/).

## Replay group

Spawning a template with `mode: browser_replay` creates a replay group:

```http
POST /api/v1/templates/{template_id}/mocks
Authorization: Bearer <token>
Content-Type: application/json

{
  "mode": "browser_replay",
  "origin_bindings": [
    {"recorded_origin": "https://api.example.com", "live_origin": "https://api.staging.example.com"}
  ]
}
```

- The server builds one mock per origin of the revision, as [cross-domain](/concepts/cross-domain)
  mock creation does. The first origin is the root; its id is `mock_id` in the response, and
  `domain_map` lists the rest.
- `origin_bindings` maps recorded origins to the live origins where the scenario runs. An origin
  without a binding is replayed at its recorded address.
- At spawn time the server rewrites `Location`, `Link`, `Access-Control-Allow-Origin` and cookie
  `Domain` to the live origins. Text bodies are rewritten too, unless the request sets
  `replace_links: false`.
- `revision_version` pins a revision. By default the current revision is used.
- `sequence_mode` defaults to `stick_last` in this mode: after the last recorded response the mock
  keeps returning it, so polling ends in its final state. See [Sequences](/concepts/sequences).

Lifecycle:

| Call | Effect on the group |
| --- | --- |
| `POST /api/v1/mocks/{mock_id}/restart` on any mock of the group | Resets the sequences of the whole group and increments `generation`. |
| `DELETE /api/v1/mocks/{mock_id}` on the root | Deletes the whole group. |
| Switching scenarios | Two independent calls: spawn the new group, then delete the old root. |

## Manifest

```http
GET /api/v1/mocks/{mock_id}/replay-manifest
Authorization: Bearer <token>
```

The manifest is the routing map the extension uses to decide which page requests go to the
runtime. It needs the same credentials as other mock reads. Any mock of the group can be
addressed; the manifest always describes the whole group. Only `generation` changes during the
group's life.

```json
{
  "protocol_version": "1.0",
  "mock_id": "<root-mock-id>",
  "generation": 1,
  "expires_at": "2026-12-19T10:00:00Z",
  "template": {
    "id": "<template-id>",
    "revision_id": "<revision-id>",
    "revision_version": 3,
    "secrets_redacted": true
  },
  "sequence_mode": "stick_last",
  "origins": [
    {
      "origin": "https://api.staging.example.com",
      "recorded_origin": "https://api.example.com",
      "mock_id": "<root-mock-id>",
      "runtime_url": "https://<root-mock-id>.mocklet.io"
    }
  ],
  "routes": [
    {"origin": "https://api.staging.example.com", "method": "GET", "path": {"exact": "/products"}}
  ],
  "settings": {"clean_start": false}
}
```

| Field | Meaning |
| --- | --- |
| `generation` | Current generation of the group. Every replay request carries it. |
| `template.secrets_redacted` | `false` when the revision was uploaded with `redact_secrets: false`. See [Request](#request). |
| `origins[]` | Live origins the extension intercepts, each with the mock and `runtime_url` that serve it. |
| `routes[]` | Every recorded `(live origin, method, canonical path)`. `path` has exactly one of `exact`, `prefix` or `any`; the current server emits `exact`. |
| `settings.clean_start` | The scenario author asked the extension to clear site data of the scenario origins before start, reset and scenario switch. |

Paths are canonical: split by `/`, percent-decode each segment, then re-encode it per RFC 3986 with
upper-case `%XX`. The extension canonicalizes the page request path the same way before it looks
up a route.

## Request

A replay request goes to `runtime_url` of the mock bound to the request origin, with the original
method, canonical path, query and body. The runtime enters replay mode only when
`X-Mocklet-Replay-Mode` is present; without it the mock behaves as described in
[Runtime behavior](/reference/runtime).

| Header | Required | Value |
| --- | --- | --- |
| `X-Mocklet-Replay-Mode` | yes | `envelope` (the extension background fetches and returns the result to the page) or `native` (the request is redirected inside the browser). Any other value returns `400`. |
| `X-Mocklet-Generation` | yes | The generation the extension had when the page request started. Positive integer. |
| `Content-Type` | with a body | The original content type. |
| `Authorization` | if the page sent one | A redacted value. The matcher only checks that the header is present. |

No other page headers are sent: in particular no `Cookie`, `X-CSRF-*` or API keys. The live URL of
the request is not sent either. The runtime derives it from the mock's live origin plus the
request path and query.

### Redaction

The extension redacts the query and body with the recorder profile, so secrets do not leave the
browser. Before matching, the runtime applies the server HAR redaction to the body again: the
server stores a recorded JSON body with a redacted field re-encoded (sorted keys), and the live
body has to hash the same way. Only JSON bodies are redacted; form and multipart bodies are
matched as sent.

When the manifest says `secrets_redacted: false`, the extension sends the query and the JSON body
as they are, and the runtime matches the body without redaction. `Authorization` stays redacted in
both cases.

## Response

| Header | Meaning |
| --- | --- |
| `X-Mocklet-Outcome` | `match`, `no_match`, `stale_generation`, `mock_gone` or `error`. |
| `X-Mocklet-Generation` | Current generation of the group, when known. |
| `X-Mocklet-Status` | The recorded status. `match` only. |
| `X-Mocklet-Set-Cookie` | One header per recorded `Set-Cookie`. The extension applies it to the live origin. Redacted cookies are not sent; a revision that keeps secrets sends the recorded ones. |
| `X-Mocklet-Variant` | `{request_key_hash}:{seq_index}/{responses_count}`: which recorded response was served. |
| `X-Mocklet-Body` | `complete`, or `missing` when the recording has no body where one was expected. |

On `match` the runtime returns the recorded headers except hop-by-hop headers, `Content-Encoding`
and `Content-Length`. Recorded `Access-Control-*` headers are kept, and the runtime CORS handling
does not run for replay requests. A relative `Location` is resolved against the live URL. In
`native` mode, when the recording has no `Access-Control-Allow-Origin` (the request was same-origin
when it was recorded), the runtime allows the mock's live origin with credentials.

### Status by outcome

| Outcome | `envelope` | `native` | Body |
| --- | --- | --- | --- |
| `match` | `200` | recorded status | recorded body |
| `no_match` | `200` | `502` | diagnostics JSON |
| `stale_generation` | `409` | `409` | `{"outcome": …}` |
| `mock_gone` | `410` | `410` | `{"outcome": …}` |
| `error` | `500` | `500` | `{"outcome": …}` |
| invalid replay headers | `400` | `400` | `{"outcome": "error", "message": …}` |

In `envelope` mode the real status of a match travels in `X-Mocklet-Status`, so the HTTP status
only separates protocol failures from answers.

### No match diagnostics

```json
{
  "outcome": "no_match",
  "reason": "body_mismatch",
  "candidates": [
    {
      "request_key_hash": "9f…",
      "method": "POST",
      "differs": ["body"],
      "ignore_rules": {"body_parameters": ["timestamp"]}
    }
  ]
}
```

`reason` is one of `no_endpoint_for_path`, `method_mismatch`, `query_mismatch`,
`auth_presence_mismatch` or `body_mismatch`. `candidates` are the recorded endpoints on the same
path, closest first, with the parts that differ and the ignore rules that applied. Compared values
are redacted on both sides, unless the revision keeps secrets. See [Matching](/concepts/matching)
for how requests are compared.

## Ordering

1. The runtime checks the group first. A mock that is missing, deleted, expired or not in a replay
   group gives `mock_gone`. A generation that differs from the group's gives `stale_generation`.
   Neither touches sequences.
2. Every admitted request advances the mock sequence exactly as a normal request does, in arrival
   order and before latency is applied.

The extension does not retry requests: a transport error fails the page request. On
`stale_generation` it reloads the manifest and follows the new generation, because another client
restarted the group. On `mock_gone` it stops replaying in that tab.

::: info Known limitation
A request that passed the generation check right before a restart can still take a sequence
index after the reset. The window is a few milliseconds.
:::
