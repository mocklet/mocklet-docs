---
title: "Network faults"
description: "Make a mock drop connections, hang, cut or slow down bodies, or answer with an error on chosen calls, to test retries, timeouts and idempotency."
type: guide
prerequisites: [/concepts/mocks, /concepts/sequences]
related: [/guides/web/latency-failures, /reference/mcp, /concepts/matching, /guides/web/stats]
---

# Network faults

A recorded error response tests what your client does with a `503`. Real outages also break the
connection itself: the server resets it, never answers, or sends half a body. Fault rules make a mock do
that on the calls you choose, so you can test retries, timeouts and idempotency without a proxy of your
own.

Fault rules belong to one mock. They are not stored in [templates](/concepts/templates): set them when
you create or spawn the mock, or change them on a running mock.

## A first rule

The classic double-charge bug: the client sends `POST /pay`, the server processes it, but the answer
never arrives. A client that retries without an idempotency key pays twice. This rule reproduces it on
the first call only:

```json
[
  {
    "match": { "method": "POST", "path": "/pay", "nth": [1] },
    "action": { "type": "reset", "phase": "on_response" }
  }
]
```

The first `POST /pay` is matched and its recorded response is selected, as usual, then the connection is
dropped instead of delivering it. The retry, the second call, gets the recorded answer.

Check in the [stats](/guides/web/stats) history that the faulted call shows `matched: true` with
`fault_phase: on_response`. A request that matches no recording is faulted too, but only its `404` is
lost, so the test would prove nothing about a processed payment.

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [API: running mock]
curl -X PUT "https://api.mocklet.io/api/v1/mocks/abc123/fault_rules" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fault_rules":[{"match":{"method":"POST","path":"/pay","nth":[1]},"action":{"type":"reset","phase":"on_response"}}]}'
```

```sh [API: spawn with rules]
curl -X POST "https://api.mocklet.io/api/v1/templates/01hxyztemplateid/mocks" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fault_rules":[{"match":{"method":"POST","path":"/pay","nth":[1]},"action":{"type":"reset","phase":"on_response"}}]}'
```

```text [AI assistant (MCP)]
Spawn a mock from my Payments template where the first POST /pay is processed
but its answer is lost, then run the checkout tests against it.
```

:::

Mock creation takes the same list: `fault_rules` in the JSON body of `POST /api/v1/mocks`, or a
`fault_rules` part (`application/json`) of the multipart upload. Through the
[MCP server](/integrations/mcp), `mocklet_create_mock` and `mocklet_spawn_mock` take `fault_rules`, and
`mocklet_set_fault_rules` changes them on a running mock.

## How rules are applied

Rules are checked in order. For each request, the **first** rule whose `match` selects it counts the
call, and fires on the calls that `nth` or `every` choose. Later rules are not considered for that
request, even when the first one does not fire.

| `match` field | Selects |
| --- | --- |
| `method` | HTTP method, any case |
| `path` | Exact path, without the query |
| `path_prefix` | Paths that start with it, for example `/api/` |
| `path_glob` | A pattern where `*` matches within one segment, for example `/api/*/tx` |
| `query` | Query parameters that must all be present with these values |
| `nth` | The calls (1-based, counted by this rule) on which it fires, for example `[1]` or `[2, 3]` |
| `every` | Every Nth call: `3` fires on calls 3, 6, 9 |

Omitted fields match any request. Use at most one of `path`, `path_prefix` and `path_glob`, and `nth`
or `every`, not both. Without `nth` and `every` the rule fires on every call it counts.

Paths are compared decoded, as the runtime routes them; the query as the client sent it, before
[ignore rules](/concepts/matching#ignore-rules) and redaction.

### Before or after the service: the phase

`phase` says what the mock did before the fault, which decides what your test proves:

| Phase | The mock | Models | Stats |
| --- | --- | --- | --- |
| `before_match` | Does not match the request, selects no response, does not advance the [sequence](/concepts/sequences) | The request never reached the service. Retrying is always safe. | A miss with `fault` and `fault_phase` |
| `on_response` | Matches as usual; when the request matches a recording, selects its response and advances the sequence. Then breaks the delivery | The service did the work, but the answer was lost or damaged. Retrying repeats the work. | A hit with `fault` and `fault_phase`; a request without a match stays a miss and its `404` is damaged |

Each action has a default phase, below. Choose `on_response` for `reset`, `close` and `hang` when the
question is idempotency; keep `before_match` when it is plain retry logic.

## Actions

| `type` | What the client gets | Parameters | Phase |
| --- | --- | --- | --- |
| `reset` | The connection is reset (TCP RST), no bytes | none | `before_match` (default) or `on_response` |
| `close` | The connection is closed without an answer | none | `before_match` (default) or `on_response` |
| `hang` | Nothing, until the hold ends; then the connection is closed | `duration_ms` (default: up to the 300 s cap) | `before_match` (default) or `on_response` |
| `truncate` | Status, headers and part of the body, then a closed connection | `bytes` (default half the body), `declare_full_length` (default `true`; `false` uses chunked encoding) | `on_response` |
| `drip` | The full body, slowly | `duration_ms` (default 10000), `chunk_bytes` (default 1) | `on_response` |
| `delay` | The full response, late | `duration_ms` (required) | `on_response` |
| `status` | Another status, headers and body instead of the recording | `status` (required, 200 to 599), `headers`, `body`, `body_from` (`literal` or `base64`) | `on_response` |

Every action also takes `delay_ms`, a wait before the action runs. Parameters an action does not take
are rejected with `400 invalid_fault_rules`.

More examples:

```json
[
  { "match": { "path_prefix": "/api/", "every": 3 },
    "action": { "type": "status", "status": 503, "headers": { "Retry-After": "1" }, "body": "{\"error\":\"busy\"}" } },
  { "match": { "method": "GET", "path": "/quote", "nth": [2, 3] },
    "action": { "type": "hang", "duration_ms": 30000 } },
  { "match": { "path": "/report" },
    "action": { "type": "truncate", "bytes": 100 } }
]
```

The `status` override replaces the whole recorded response: only the headers you give are sent, plus
`Content-Length`. Its body is sent as given and is never redacted.

## What a client sees through Mocklet Cloud

A cloud mock is reached through a CDN and reverse proxies that end TLS and HTTP before the mock
runtime. Faults on the socket reach your client as those proxies translate them:

| Action | Direct to the runtime (self-hosted, no proxy) | Through Mocklet Cloud |
| --- | --- | --- |
| `reset`, `close` | Reset or closed connection, no bytes | `502` from the edge |
| `hang` | No bytes, then a closed connection | No bytes; `502` when the hold ends, or `524` after about 100 seconds |
| `delay` | The response, late | The response, late; `524` past about 100 seconds |
| `truncate` | A short body and a closed connection | A short body, then an aborted response |
| `drip` | The body, slowly | The body, slowly |
| `status` | The status you set | The same |

So to test a real connection reset or a raw hang, run the mock locally with the
[CLI](#local-cli) or reach a [self-hosted](/self-hosting/) runtime directly. Exact codes
depend on CDN and proxy settings. Each client request counts once: the edge does not retry it.

## TLS handshake failures

`tls_handshake_fail` (a server that breaks the TLS handshake) is **not available on Mocklet Cloud**:
TLS ends at the edge, before the mock runtime, so a cloud mock cannot fail it. The API rejects it with
`400 fault_action_unsupported`, and the MCP tools refuse it before calling the API. Use the local CLI,
below.

## Faults in the local CLI {#local-cli}

The [`mocklet` CLI](/integrations/cli) (the release after v0.12.0; until then build it from source)
applies the same rules to its local runtimes, from a file:

```sh
mocklet mock serve checkout.har --fault-rules-file faults.json
mocklet replay e2e.har --fault-rules-file faults.json -- npm run e2e
```

The file holds a JSON array of rules, or the body of the cloud call, `{"fault_rules": [...]}`. It is
checked when the command starts; an invalid rule stops it with exit code 11. `mocklet replay` takes
it in every mode: with a command, `--listen`, `--transparent` and the `--upstream` reverse proxy. A
replay of a cloud mock (`--mock`) takes no file: set the rules on the cloud mock.

Locally there is no edge in between, so every fault is what the action says: `reset` is a TCP reset (a
stream reset for a cleartext HTTP/2 client), `hang` is a silent connection, not a `502`. Two more things work only locally:

- **`match.host`**: an exact host name or IP, or `*.example.com` for any subdomain. With `mock serve`
  it is the host the client addressed; with `replay`, the host of the recorded request (the
  `--upstream` host for the reverse proxy).
- **`tls_handshake_fail`**, where the CLI terminates TLS: `mocklet mock serve HAR --tls` (HTTPS with
  a certificate from the local CA of `mocklet record`), and `mocklet replay` with a command, `--listen`
  or `--transparent`, for the HTTPS of the hosts it replays. It is rejected on `mock serve` without
  `--tls` and on the `--upstream` reverse proxy, whose clients speak plain HTTP.

A `tls_handshake_fail` rule is matched against handshakes, not requests, so its `match` takes only
`host`, `nth` and `every`. Its `mode` is `close` (the connection closes right after the ClientHello;
the default) or `alert` (a fatal `handshake_failure` alert first):

```sh
echo '[{"match":{"every":3},"action":{"type":"tls_handshake_fail","mode":"alert"}}]' > tls.json
mocklet mock serve pay.har --tls --listen 127.0.0.1:8443 --fault-rules-file tls.json
curl --cacert "$(mocklet record ca path)" https://127.0.0.1:8443/pay
```

Trust the CA with `mocklet record ca trust`, or export it with `mocklet record ca export` and install it
in the client; see
[Record traffic from any app](/guides/cli/record#trust-the-ca).

Local counters live as long as the process: restart the command to reset them. Each fault that fires
prints a line on standard error (hidden by `--quiet`), such as `fault rule 1: reset (before_match) GET /pay`, and the
`replay` summary counts them as `faulted`. With HTTP fault rules, `replay` offers only HTTP/1.1 to the HTTPS
clients it decrypts, and `mock serve --tls` always serves HTTP/1.1.

## Counters and test runs

Each rule counts the calls it selects. Counters belong to the mock, are shared by all its runtime
instances and start at zero when the rules are set.

- Replacing the rules resets the counters.
- `POST /api/v1/mocks/{mock_id}/fault_rules/reset_counters` (MCP: `mocklet_reset_fault_counters`) resets
  them and keeps the rules, so `nth: [1]` fires again.
- [Restarting](/concepts/mocks#restart-and-delete) the mock resets response sequences but **not** fault
  counters. Between test runs, do both, or spawn a new mock per run.

`GET /api/v1/mocks/{mock_id}/fault_rules` returns the rules with `calls`, the count per rule;
`GET /api/v1/mocks/{mock_id}` includes them as `fault_rules` and `fault_rule_calls`. In the
[stats](/guides/web/stats) history, a faulted request carries `fault` (the action) and `fault_phase`.

## Limits

- At most 50 rules per mock.
- `delay_ms` plus `duration_ms` is at most 300,000 ms (5 minutes). A held connection never outlives
  the mock: it is closed when the mock expires or is deleted.
- Each runtime instance holds at most 256 connections per mock for `hang`, `drip`, `delay` and
  `delay_ms`; beyond that the connection is closed at once.
- [Recorded latency](/guides/web/latency-failures#latency) is applied first; fault timing adds to it.
- [Hybrid runners](/self-hosting/hybrid-runner) and [browser replay](/guides/extension/replay) do not
  apply fault rules.
- Setting rules on an expired or deleted mock fails with `409 mock_not_active`.
