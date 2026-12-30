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

In the web app, open a running mock and its **Settings**; see
[Set the rules in the web app](#web-app). The [API](/reference/api/), the [CLI](/integrations/cli) and the
[MCP server](/integrations/mcp) take the same rules as JSON.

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

```sh [CLI: running mock]
mocklet mock faults set abc123 --fault-rules-file faults.json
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

In the CLI (v0.16.0 or later), `mocklet mock create` and `mocklet template spawn` take
`--fault-rules-file`, and `mocklet mock faults` manages a running mock:

| Command | Effect |
| --- | --- |
| `mocklet mock faults show abc123` | Prints the rules with their calls and how often each fired |
| `mocklet mock faults set abc123 --fault-rules-file faults.json` | Replaces all rules; `--clear` removes them |
| `mocklet mock faults reset abc123` | Starts the counters at zero and keeps the rules |

## Set the rules in the web app {#web-app}

**Fault rules** in the **Settings** of a mock shows its rules in the order in which they are tried, each with how many
requests it matched and how often it fired.

1. Choose **Add rule**. A new rule starts as the lost answer from above: the first `POST` is processed and its
   connection is reset. Fill in the path, or change the calls, the fault and what happened to the request.
2. Choose **Add rule** in the dialog. The rules of the mock apply from the next request on, and the counters start at zero. To
   change a rule later, choose **Edit** in its row, then **Save rule**.
3. Put the rules in order with **Move up** and **Move down** in the **⋮** menu of a rule. That applies at once too.
4. Run the test, then choose **Refresh** to see what fired. **Reset counters** makes the next matching request call
   1 again.

**Calls** takes `1`, `3-5` or `9-` (the 9th and all later ones), separated by commas. For a rule with more
conditions, such as headers or body fields, choose **Edit as JSON**.

**Fault rules → Edit rules** in the last step of a [new mock](/guides/web/create-mock), and **Network faults** under **More options**
of a [share link](/guides/web/share-template), set the rules before the mock exists. In a workspace, viewers can change the rules
only of mocks they created; for other mocks they see them.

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
| `entry_index` | Requests that match this recorded HAR entry (zero-based), see [Select one operation](#select-one-operation) |
| `body_parameters` | Requests whose body has these top-level fields with these values, see [Select one operation](#select-one-operation) |
| `headers` | Requests that have these headers with exactly these values, or do not have them, see [Select by a header](#select-by-a-header) |
| `nth` | The calls (1-based, counted by this rule) on which it fires: a number, a range, or a list of both, see [Choose the calls](#choose-the-calls) |
| `every` | Every Nth call: `3` fires on calls 3, 6, 9 |

`path`, `path_prefix` and `path_glob` start with `/`; a rule such as `"path": "_bulk"` is rejected with
`400 invalid_fault_rules` (exit code `11` in the CLI), because it could never match.

Omitted fields match any request. Use at most one of `path`, `path_prefix` and `path_glob`, and `nth`
or `every`, not both. Without `nth` and `every` the rule fires on every call it counts.

Paths are compared decoded, as the runtime routes them; the query as the client sent it, before
[ignore rules](/concepts/matching#ignore-rules) and redaction.

### Select one operation {#select-one-operation}

GraphQL, JSON-RPC and many search APIs send every call to one method and path, so `path` cannot pick
one operation. Two fields select by what the request is:

- **`body_parameters`** compares top-level body fields (at most 20). A form body
  (`application/x-www-form-urlencoded`) is compared field by field. Any other body must be a JSON
  object: a string field compares by its value, a number, `true`, `false` or `null` by its JSON text,
  so `{"id": "1"}` matches both `"id": 1` and `"id": "1"`. Objects and arrays never match, nor do
  multipart bodies or bodies over 10 MiB. The body is compared before redaction and ignore rules; a
  [compressed body](/concepts/matching#compressed-bodies) is decoded first.
- **`entry_index`** selects requests that match the recorded HAR entry with this zero-based index,
  the same index that [ignore rules](/concepts/matching#ignore-rules) and `mocklet mock validate` use. The request
  is matched as usual; when the same request was recorded several times, any of those entries selects
  every call of it, whichever recorded response would answer. A request that matches no entry is never
  selected.

To make one GraphQL operation fail while the others work:

```json
[
  {
    "match": { "method": "POST", "path": "/graphql", "body_parameters": { "operationName": "Checkout" } },
    "action": { "type": "status", "status": 503 }
  }
]
```

`entry_index` needs a recording stored with entry indexes. Mocks and template revisions stored before
entry indexes were introduced on December 22, 2026 reject a rule with `entry_index`
(`400 invalid_fault_rules`): create the mock again, or upload a new revision and spawn from it.

### Select by a header {#select-by-a-header}

`headers` compares request headers (at most 20 names, any case). A string is the exact value;
`{"absent": true}` selects requests without the header. This rule breaks only the first attempts of a client
that numbers its retries:

```json
[
  {
    "match": { "path_prefix": "/api/", "headers": { "X-Retry-Attempt": { "absent": true } } },
    "action": { "type": "status", "status": 503 }
  }
]
```

Through Mocklet Cloud the CDN adds headers (`X-Forwarded-For`, `CF-*`) and may change others, such as
`Accept-Encoding`. `Host` and the headers of the connection itself, such as `Connection`, cannot be used. The values are stored with
the mock and returned to everyone who may read its rules, so use test credentials. Logs and
summaries of the CLI show only the names.

### Choose the calls {#choose-the-calls}

`nth` takes a call, a range, or a list of both:

| `nth` | Fires on |
| --- | --- |
| `1` or `[1]` | The first call |
| `[2, 3]` | Calls 2 and 3 |
| `{"from": 3, "to": 5}` | Calls 3, 4 and 5 |
| `{"from": 9}` | The 9th call and every later one: the service works, then goes down |
| `[1, {"from": 9}]` | Call 1, and all calls from the 9th on |

### Different faults in turn {#different-faults-in-turn}

`actions` instead of `action` lists faults for successive calls. The first call that the rule fires on gets the
first one, the next call the second, and after the last one the requests get their normal answers:

```json
[
  {
    "match": { "method": "GET", "path": "/quote" },
    "actions": [
      { "type": "status", "status": 503 },
      { "type": "status", "status": 429, "headers": { "Retry-After": "1" } }
    ]
  }
]
```

A list has at most 100 actions, each with its own [phase](#before-or-after-the-service-the-phase). After the last
action the rule still counts calls and still hides later rules. `tls_handshake_fail` cannot be in a list.

`headers`, ranges in `nth` and `actions` need CLI v0.17.0 or later. An older CLI cannot show the rules of a cloud
mock that uses ranges. Self-hosted servers up to 1.3.0 refuse them with `400 invalid_fault_rules`.

### Before or after the service: the phase

`phase` says what the mock did before the fault, which decides what your test proves:

| Phase | The mock | Models | Stats |
| --- | --- | --- | --- |
| `before_match` | Does not match the request, selects no response, does not advance the [sequence](/concepts/sequences) | The request never reached the service. Retrying is always safe. | A miss with `fault` and `fault_phase` |
| `on_response` | Matches as usual; when the request matches a recording, selects its response and advances the sequence. Then breaks the delivery | The service did the work, but the answer was lost or damaged. Retrying repeats the work. | A hit with `fault` and `fault_phase`; a request without a match stays a miss and its `404` is damaged |

The same `503` in both phases, side by side:

| `"action": { "type": "status", "status": 503, … }` | `"phase": "before_match"` | `"phase": "on_response"` (default) |
| --- | --- | --- |
| What it models | A gateway or load balancer refuses the call: the service is down or overloaded | The service did the work, then reported an error |
| Response sequence | Stays where it is: the retry gets the first recorded answer | Moves on: the retry gets the next recorded answer |
| A live service behind `mocklet replay --on-miss passthrough` | Receives nothing | Receives and processes the request |
| What the test proves | The client retries at all | The client's retry does not repeat the work |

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
| `stall` | Status, headers and the first bytes of the body, then silence; then a closed connection or the rest of the body | `bytes` (default 0) or `after_events`, `duration_ms` (default: up to the 300 s cap), `then` (`close`, the default, or `continue`) | `on_response` |
| `delay` | The full response, late | `duration_ms` (required) | `on_response` |
| `status` | Another status, headers and body instead of the recording | `status` (required, 200 to 599), `headers`, `body`, `body_from` (`literal` or `base64`) | `before_match` or `on_response` (default) |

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

### Timing of drip and stall

`drip` writes the body on a fixed schedule: write `i` of `n` goes out `duration_ms × i / n` after the
headers. So the first bytes come after `duration_ms / n`, not at once. With `duration_ms: 6000` and
three chunks they come at 2, 4 and 6 seconds, and a client read timeout shorter than one interval fires
before any body byte arrives.

`stall` models a server or a stream that sends part of an answer and then goes silent. It sends the
status, the headers (with the `Content-Length` of the full body) and a prefix of the body at once,
sends nothing for `duration_ms`, and then closes the connection (`then: close`; the client sees a short
body) or sends the rest (`then: continue`; the answer completes late). The prefix is `bytes` long
(default 0: status and headers only) or, with `after_events: N`, the body up to the end of the N-th
[Server-Sent Event](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events). The prefix
never holds the whole body, so the answer cannot complete before the silence; an empty body is sent
unchanged. `stall` first reads the whole answer, so it is meant for recorded bodies: in front of a live
stream that stays open (the local CLI with `--on-miss passthrough`), it waits for the stream to end
before it sends the prefix. For example, an LLM stream that sends two events and then hangs for 30 seconds:

```json
[
  {
    "match": { "method": "POST", "path": "/v1/chat/completions" },
    "action": { "type": "stall", "after_events": 2, "duration_ms": 30000 }
  }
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
| `stall` | The prefix, silence, then a closed connection or the rest | The same; a silence over about 100 seconds may end the response early |
| `status` | The status you set | The same |

Exact codes depend on CDN and proxy settings. Each client request counts once: the edge does not
retry it. A `delay_ms` over about 100 seconds gives a `524` through the edge.

::: warning Test transport faults locally
A `502` from the edge is not what your client gets from a real outage. A client that handles a `502`
well can still mishandle a reset connection or a body that stops halfway, and a cloud test would not
show it. Test `reset`, `close`, `hang`, `truncate` and `stall` with the [local CLI](#local-cli) or a
[self-hosted](/self-hosting/) runtime reached directly, where each fault reaches the client as it is.
:::

## TLS handshake failures

`tls_handshake_fail` (a server that breaks the TLS handshake) is **not available on Mocklet Cloud**:
TLS ends at the edge, before the mock runtime, so a cloud mock cannot fail it. The API rejects it with
`400 fault_action_unsupported`, and the MCP tools refuse it before calling the API. Use the local CLI,
below.

## Check that the faults fired {#check-that-the-faults-fired}

A test with a fault rule that never fired passes and proves nothing. The cause is usually a typo in the
path, or an `nth` that the run never reached. Compare the two counters of each rule:

| Counter | Zero means |
| --- | --- |
| `calls`: requests that the rule's `match` selected | No request fits `match`: check the method and the path. An earlier rule may also have taken the requests |
| `fired`: how many of them the rule broke | The rule counted calls, but `nth` or `every` chose none of them |

- **On a cloud mock**, `GET /api/v1/mocks/{mock_id}/fault_rules` returns `calls` and `fired`, a number per
  rule. `GET /api/v1/mocks/{mock_id}` has them as `fault_rule_calls` and `fault_rule_fired`, and so has the MCP
  tool `mocklet_get_mock`.
- **In the CLI** (v0.15.0 or later), `mocklet replay` lists every rule in its summary, and names each rule
  that never fired on standard error. `mocklet mock serve` does so when it stops. Add `--require-faults` to
  make it an error with the exit code `5`:

```sh
mocklet replay e2e.har --fault-rules-file faults.json --require-faults -- npm run e2e
```

With `replay --config`, a shared rule counts as fired when it fired in front of any upstream. To require a
fault in front of each one, put the rule into the `fault_rules` of every upstream.

## Faults in the local CLI {#local-cli}

The [`mocklet` CLI](/integrations/cli) (v0.13.0 or later; `stall`, `entry_index` and `body_parameters`
need v0.14.0, `status` with `before_match` v0.15.0) applies the same rules to its local runtimes, from a file:

```sh
mocklet mock serve checkout.har --fault-rules-file faults.json
mocklet replay e2e.har --fault-rules-file faults.json -- npm run e2e
```

The file holds a JSON array of rules, or the body of the cloud call, `{"fault_rules": [...]}`. It is
checked when the command starts; an invalid rule stops it with exit code 11. `mocklet replay` takes
it in every mode: with a command, `--listen`, `--transparent` and the `--upstream` reverse proxy. A
replay of a cloud mock (`--mock`) takes no file: set the rules on the cloud mock. Without a HAR
file, `replay` puts the faults in front of a live service: see
[Faults in front of a live service](/guides/cli/replay#faults-in-front-of-a-live-service).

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

Local counters live as long as the process, or until the [rules change](#change-rules-while-running). `mock serve` prints a
line on standard error for each fault that fires (hidden by `--quiet`), such as
`fault rule 1: reset (before_match) GET /pay`. `replay` logs every request with the status actually
sent and the fault that fired, and its summary counts faulted requests as `faulted`; see
[Read the result](/guides/cli/replay#read-the-result). With HTTP fault rules, `replay` offers only HTTP/1.1 to the HTTPS
clients it decrypts, and `mock serve --tls` always serves HTTP/1.1.

### Change the rules while running {#change-rules-while-running}

Normal work, an outage, recovery: that test needs rules that change during the run. A restart of `mocklet`
would be a second outage. With `--control` (CLI v0.16.0 or later), `mocklet replay` and
`mocklet mock serve` take new rules over HTTP while they run; connections, sequences and the history file
go on. A replay of a cloud mock (`--mock`) refuses `--control`; use `mocklet mock faults set` there.

```sh
mocklet replay e2e.har --listen 127.0.0.1:8888 --control 127.0.0.1:9900
```

```sh
# The outage starts.
curl -X PUT http://127.0.0.1:9900/fault_rules \
  -d '[{"match":{"path_prefix":"/api/"},"action":{"type":"reset"}}]'
# The outage ends.
curl -X PUT http://127.0.0.1:9900/fault_rules -d '[]'
```

| Request | Effect |
| --- | --- |
| `GET /fault_rules` | Returns the rules with `calls` and `fired` |
| `PUT /fault_rules` | Replaces all rules, and starts their counters at zero |
| `POST /fault_rules/reload` | Reads the rules files given at the start again; `400` when there was none |
| `POST /fault_rules/reset_counters` | Keeps the rules and starts their counters at zero |

- A command after `--` finds the address in `MOCKLET_CONTROL`, such as `http://127.0.0.1:54321`, so
  `--control 127.0.0.1:0` can pick a free port. `mock serve --output json` prints it as `control`.
- Invalid rules get `400` with the reason, and the old rules stay in force.
- A request that a rule already holds goes on under that rule; the next request uses the new ones.
- With [`--config`](/guides/cli/replay#config), a change replaces the rules of every upstream, and
  `match.upstream` picks one.
- On Linux and macOS, `kill -HUP <pid>` also reads the rules files again, if a rules file was given at the
  start. Without one, the signal ends the process as usual.
- Each change is a line in the [history file](/guides/cli/replay#history) with `"event":"fault_rules"` and a
  number, `rule_set`. Faults and the summary carry the number too, unless it is 0, the rules at the start.
- `--require-faults` works without a rules file then, and fails when no rule was ever set.

The address has no password. It must be a loopback address, and `replay` refuses `--control` for a proxy
that takes clients from other machines (`--listen` with `--allow-remote`), as they could reach it through
the proxy.

## Counters and test runs

Each rule counts the calls it selects. Counters belong to the mock, are shared by all its runtime
instances and start at zero when the rules are set.

- Replacing the rules resets the counters.
- `POST /api/v1/mocks/{mock_id}/fault_rules/reset_counters` (MCP: `mocklet_reset_fault_counters`, CLI: `mocklet mock faults reset`) resets
  them and keeps the rules, so `nth: [1]` fires again.
- [Restarting](/concepts/mocks#restart-and-delete) the mock resets response sequences but **not** fault
  counters. Between test runs, do both, or spawn a new mock per run.

`GET /api/v1/mocks/{mock_id}/fault_rules` returns the rules with `calls` and `fired`, the counts per rule;
see [Check that the faults fired](#check-that-the-faults-fired). In the
[stats](/guides/web/stats) history, a faulted request carries `fault` (the action) and `fault_phase`.

## Limits

- At most 50 rules per mock.
- `delay_ms` plus `duration_ms` is at most 300,000 ms (5 minutes). A held connection never outlives
  the mock: it is closed when the mock expires or is deleted.
- Each runtime instance holds at most 256 connections per mock for `hang`, `drip`, `stall`, `delay` and
  `delay_ms`; beyond that the connection is closed at once.
- [Recorded latency](/guides/web/latency-failures#latency) is applied first; fault timing adds to it.
- [Hybrid runners](/self-hosting/hybrid-runner) and [browser replay](/guides/extension/replay) do not
  apply fault rules: they answer every request from the recording, and the counters stay at zero. Call the
  cloud mock's own address, or use the local CLI.
- Setting rules on an expired or deleted mock fails with `409 mock_not_active`.
