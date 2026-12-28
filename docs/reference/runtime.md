---
title: "Runtime behaviour"
description: "How the mock runtime answers requests: headers, CORS, sessions, errors."
type: reference
prerequisites: [/concepts/matching]
related: [/concepts/sequences, /reference/limits]
---

# Runtime behaviour

The runtime is the public server behind every mock URL, `https://<mock-id>.mocklet.io`. This page lists
what it does with a request and what it sends back. How a request is matched to a recording is
explained in [Request matching](/concepts/matching).

## Addressing

- The first label of the host name is the [mock ID](/concepts/glossary#mock-id). Everything after the
  host (path and query) is matched against the recording.
- The runtime needs no authentication. An `Authorization` header is used only for
  [matching](/concepts/matching#the-request-key): whether it is present, not its value.
- A [hybrid runner](/self-hosting/hybrid-runner) can also serve a mock at `/_m/<mock-id>/<path>` when
  path routing is on, for networks without wildcard DNS.

## Responses

For a matched request the runtime sends the recorded response:

- **Status** as recorded.
- **Headers** as recorded, except connection-level headers (`Connection`, `Keep-Alive`,
  `Transfer-Encoding`, `Upgrade`, `TE`, `Trailers`, `Proxy-Authenticate`, `Proxy-Authorization`),
  `Content-Encoding` and `Content-Length`. A HAR stores bodies already decoded, so the body is sent
  uncompressed and its length is computed again.
- **`Content-Type`** from the recorded body when the recorded headers have none.
- **Body** as recorded.
- **`X-Request-Id`**, a new ID for each request.

With [latency emulation](/guides/web/latency-failures) on, the runtime first waits until the recorded
time of the response has passed since the request arrived. The wait is capped (see
[Limits](/reference/limits)), and too many waiting responses at once return `429 too_many_requests`.

If the recording has several responses for the request, the next one in the
[sequence](/concepts/sequences) is sent.

## CORS

Browsers can call any mock from any origin ([CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)).

- A preflight request (`OPTIONS` with `Origin` and `Access-Control-Request-Method`) is answered by the runtime itself with
  `204`, allowing the request's origin, the methods `GET`, `POST`, `PUT`, `PATCH`, `DELETE`,
  `OPTIONS`, every header that the page asks for, and cookies, for 24 hours.
  Recorded `OPTIONS` responses are not used for preflights. Any other `OPTIONS` request is matched like the rest.
- Other requests with an `Origin` header get `Access-Control-Allow-Origin` set to that origin and
  `Access-Control-Allow-Credentials: true`, so requests with cookies work too.
  Of the response headers that browsers hide, a script can read only `X-Mocklet-Contract-Violation`; recorded
  `Access-Control-*` headers are not sent.
- Every answer has `Vary: Origin`, besides a recorded `Vary`, so a browser does not reuse a cached answer for a page of another
  origin.

```http
OPTIONS /products/1 HTTP/1.1
Host: abc123.mocklet.io
Origin: https://app.example.org
Access-Control-Request-Method: GET
Access-Control-Request-Headers: prefer,x-api-key

HTTP/2 204
access-control-allow-origin: https://app.example.org
access-control-allow-credentials: true
access-control-allow-methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
access-control-allow-headers: prefer,x-api-key
access-control-max-age: 86400
```

## Request headers the runtime reads

| Header | Effect |
| --- | --- |
| `Authorization` | Its presence is part of the request key |
| `Content-Type` | Decides how the body is normalized when [ignore rules](/concepts/matching#ignore-rules) name body fields |
| `Content-Encoding` | The request body is [decoded](/concepts/matching#compressed-bodies) before it is compared |
| `X-Mocklet-Session` | Gives the caller its own [sequence counters](/concepts/sequences#sessions-one-counter-per-test) |
| `Prefer` | `Prefer: code=404` selects a response of a [mock from a contract](/reference/contract-mocks#which-response-it-answers) |
| `Origin` | Turns on the CORS headers above |

The extension uses further `X-Mocklet-*` headers for [browser replay](/reference/replay-protocol).

## Errors

Errors have a JSON body with a machine-readable `code` and a `message`:

```json
{"code":"endpoint_not_found","message":"No matching endpoint found"}
```

| Status | `code` | When |
| --- | --- | --- |
| `404` | `mock_not_found` | No mock has this ID |
| `410` | `mock_gone` | The mock expired or was deleted |
| `404` | `endpoint_not_found` | The mock has no recorded request that matches. The request is stored for [stats](/guides/web/stats) |
| `400` | `invalid_session_header` | `X-Mocklet-Session` is not 1 to 64 letters, digits, `_` or `-` |
| `429` | `too_many_sessions` | The mock has the rule [`after`](/guides/testing/state) and as many sessions as it can keep |
| `429` | `too_many_requests` | Too many responses are waiting on emulated latency, or too many large or [compressed](/concepts/matching#compressed-bodies) requests, or large responses, are handled at the same time. `Retry-After` says when to try again |
| `413` | `condition_too_complex` | The [conditions](/guides/testing/conditions#limits) of the mock take too much work for this request, or need a JSON body above 1 MiB |
| `413` | `request_too_complex` | The request body has too many JSON values or form fields to compare, see [Large bodies](/concepts/matching#large-bodies) |
| `422` | `contract_violation` (in `error`) | The request differs from the contract of a [strict mock](/reference/contract-mocks#validation) |
| `408` | `request_timeout` | The request body did not arrive completely, or comparing it took too long |

The local runtime of the CLI (`mocklet mock serve`, 0.8.0 or later) answers an unmatched request
with the same `404 endpoint_not_found` body, so tests can handle both runtimes the same way. It
does not store the request.

The runtime accepts request bodies up to the size given in [Limits](/reference/limits).

## Reserved path

A recorded `GET` or `HEAD /health` is replayed on the mock host like any other request. The runtime
answers `/health` itself, with `{"status":"ok"}`, only when no recording matches.

## Stats

Each request, matched or not, is counted in the mock's stats after a short delay. Stats never slow down
or fail the response.
