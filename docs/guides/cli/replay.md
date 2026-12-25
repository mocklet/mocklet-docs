---
title: "Replay a recording to a program"
description: "Use mocklet replay to run a CLI tool, test suite or service against a HAR file or a cloud mock without changing its base URLs, and catch requests the recording does not cover."
type: guide
prerequisites: [/get-started/cli, /guides/cli/record]
related: [/guides/cli/record, /reference/cli/, /reference/runtime, /guides/testing/drift-ci]
---

# Replay a recording to a program

[`mocklet record`](/guides/cli/record) writes what a program sends to the real servers.
`mocklet replay` runs the same program behind the same recorder, but answers its requests from that
recording instead. The program keeps its base URLs: it does not need to know it talks to a mock. Replayed from
a HAR file, the requests the recording answers never reach the network.

`mocklet replay` needs CLI v0.11.0 or later; the log, summary, request history, several upstreams,
replay without a recording and `--mock` with a URL need v0.14.0 or later. To install the CLI, see
[Quick start: CLI](/get-started/cli).

## Replay a HAR file

Record a run once against the real API, then run it again from the file:

```bash
mocklet record -o e2e.har -- npm run e2e
mocklet replay e2e.har -- npm run e2e
```

The command gets the same proxy and CA variables as with `mocklet record`, and each request is
answered from `e2e.har`. A request matches a recorded one like on a cloud mock: host, method, path,
query (in any order), whether an `Authorization` header is present, and the body (CLI v0.13.0 or
later; older versions ignored bodies). See [Request matching](/concepts/matching). When a request was
recorded several times, the recorded responses are returned in turn; a client that sends
`X-Mocklet-Session` gets its own turn per session.

From a HAR file, the cloud mock settings work locally too (CLI v0.13.0 or later):

| Flag | Effect |
| --- | --- |
| `--matching-rules-file rules.json` | The [ignore rules](/concepts/matching#ignore-rules) of `mocklet mock create`, for fields that change on every call |
| `--sequence-mode cycle\|stick_last` | What happens after the last recorded response of a [sequence](/concepts/sequences) |
| `--latency-emulation` | Wait each entry's recorded `time` before answering (at most 9 seconds) |

`mocklet mock serve` takes the same three flags. JSON-RPC responses get the live request `id`, as on
a [cloud mock](/concepts/matching#json-rpc).

A local HAR file needs no Mocklet account and no token.

## Replay a cloud mock

To answer from a [mock](/concepts/mocks) instead of a file, give its base URL, the `base_url` that
`mocklet mock get`, the web app and the [MCP tools](/integrations/mcp) show:

```bash
mocklet replay --mock https://mk123.mocklet.io -- npm run e2e
```

A base URL is used as it is: no sign-in, no token and no API call. So a mock that an AI assistant
created through MCP, or that someone shared with you, replays without a Mocklet account on your
machine. The mock's ID works too, but `replay` then reads the mock's address through the API and needs
a [token](/integrations/cli#sign-in-and-store-the-token):

```bash
mocklet replay --mock mk123 -- npm run e2e
```

When the program talks to several hosts and each has its own mock (a
[cross-domain group](/concepts/cross-domain)), give one `--mock HOST=URL` (or `HOST=ID`) per host:

```bash
mocklet replay --mock api.example.com=https://mk123.mocklet.io --mock cdn.example.com=https://mk456.mocklet.io -- ./app
```

`HOST` covers every port of the host; `HOST:PORT` only that port, with `443` and `80` standing for
URLs without a port. Each request goes to the mock, which picks the response by its own
[rules](/reference/runtime).

A mock's `404` with the code `endpoint_not_found` is a miss (see below). Any other answer, a
recorded `404` included, is replayed as it is.

## Decide what happens to a miss {#on-miss}

A request that the recording cannot answer is a miss. `--on-miss` decides what to do with it:

| `--on-miss` | The request | Exit code |
| --- | --- | --- |
| `strict` (default) | Gets `502` with `{"code":"replay_miss",...}` and the header `X-Mocklet-Miss: 1`; nothing reaches the network | `4` when a request was missed, else the command's |
| `passthrough` | Goes to the real server; nothing is written | The command's |
| `record` | Goes to the real server, and the exchange is added to the HAR file | The command's |

`strict` lets CI tell a test that failed from an app that started sending new requests: exit code `4`
means the recording no longer covers the app (unless the command itself exits with `4`). A request that
a [fault rule](/guides/testing/network-faults#local-cli) answered is not missed, even when the recording
does not have it (CLI v0.15.0 or later). Update the recording with `record`:

```bash
mocklet replay e2e.har --on-miss record -- npm run e2e
```

The previous file is kept as `e2e.har.bak`; `-o` writes the result to another file instead. With
`--mock`, `record` needs `-o`, and the file holds only the new requests: add them to the mock's
template with `mocklet template revisions accumulate`.

::: warning Misses go to the real server
With `passthrough` and `record`, a miss reaches the real API with whatever the program sends. Use
them only with a test account and test data, as when recording.
:::

### Find out why a request missed {#miss-reason}

From a HAR file, a miss names the nearest recorded request and what differs from it (CLI v0.16.0 or later).
The reason is in the `502` answer, in the [log](#the-log) and in the [history](#history) (`miss_reason`):

```json
{"code":"replay_miss","message":"mocklet replay has no recorded response for GET api.example.com/products: the nearest entry is 0: query parameters differ (only in the request: token)"}
```

It can point at a path segment, query parameters, the `Authorization` header, or body fields. It shows names and
entry indexes, never values, so it is safe in a CI log. When a query parameter or body field changes on every call, add an
[ignore rule](/concepts/matching#ignore-rules) for that entry, and a [path pattern](/concepts/matching#path-patterns) for a changing
id in the path.

A replay of a cloud mock (`--mock`) gives no reason: look at the mock's [stats](/guides/web/stats).

## Read the result {#read-the-result}

### The log

`replay` writes one line per received request to standard error (`--quiet` hides it):

```text
10:00:01  HAR   GET    200  https://api.example.com/products?page=1     0ms  171 B
10:00:01  FAULT GET    200  https://api.example.com/products/1   300ms  5 B  stall rule 0 (on_response)
10:00:02  MISS  GET    502  https://api.example.com/nope?token=%5BREDACTED%5D     0ms  147 B  miss: the recording has no request to this path
```

The columns are the time, a label, the method, the status the client actually got (`—` when none was
sent, as after a reset or a hang), the URL, the wall-clock time until the answer was done, and the
body bytes sent. Then, when they apply: the fault (`stall rule 0 (on_response)`: action, rule index,
[phase](/guides/testing/network-faults#before-or-after-the-service-the-phase)), `client closed` when
the client left early, `aborted` when the answer broke off, the [reason of a miss](#miss-reason), and an error.

When standard error is not a terminal (a CI log, a file), the URL is whole, with the values of secret
query parameters and signatures (`X-Amz-Signature`, `sig`, `code`) replaced by `[REDACTED]`. In a
terminal it is shortened to `host/path?…`.

The labels:

| Label | Meaning |
| --- | --- |
| `HAR`, `MOCK` | Answered from the recording or the cloud mock |
| `MISS` | A miss with `--on-miss strict` |
| `NET` | Sent to the real server (`passthrough`) |
| `REC` | Sent to the real server and added to the recording (`record`) |
| `FAULT` | A [fault rule](/guides/testing/network-faults#local-cli) fired |
| `ERR` | No answer could be had, for example from an unreachable cloud mock |

Responses also carry the label in the header `X-Mocklet-Replay`, in lower case (`har`, `mock`,
`miss`, `net`, `rec`). Requests that bypass the recording (see
[Replay only some hosts](#replay-only-some-hosts)) carry no label.

### The summary

When `replay` ends, it prints a summary to standard error:

```text
Received 3 requests: 1 answered, 1 missed, 1 faulted (on miss: strict). 3 recorded requests were not used.
Missed:
  GET api.example.com/nope
```

Each received request is counted once: received = answered + missed + faulted + passed through (+
failed, when a cloud mock could not be reached). A request hit by a fault counts only as faulted,
whatever its phase. The summary lists the misses by method, host and path (up to 100), the requests
sent to the real server, and, for a HAR file, counts recorded requests that nothing asked for. With
fault rules, it also has a line per rule with its calls and how often it fired; see
[Check that the faults fired](/guides/testing/network-faults#check-that-the-faults-fired).

With `--output json` the summary is one JSON object. Every field is described in
[Summary of `mocklet replay`](/reference/cli/output#replay-summary).

::: tip Scripts that read the summary
Before CLI v0.14.0 the summary began with `Replayed N requests`, and `answered` included faulted
requests. A script that reads the text should switch to `Received N requests` or, better, to
`--output json`.
:::

### Request history {#history}

To check what the program sent, such as which webhook arrived with which headers and body, write
every received request to a file with `--history-file`:

```bash
mocklet replay e2e.har --history-file requests.jsonl -- npm run e2e
```

The file has one JSON object per line ([JSON Lines](https://jsonlines.org/)), written as requests
finish. Each run replaces the history of the run before; from CLI v0.19.1 a run that cannot start leaves
it as it is:

```json
{"id":1,"time":"2026-12-22T10:00:01.5Z","method":"POST","url":"https://hooks.example.com/alert?access_token=%5BREDACTED%5D","host":"hooks.example.com","headers":{"Authorization":["[REDACTED]"],"Content-Type":["application/json"]},"body":"{\"status\":\"firing\"}","body_size":19,"source":"har","entry":3,"outcome":"answered","fault":null,"status":200,"response_bytes":2,"duration_ms":1.2,"client_closed":false,"redacted":true}
```

| Field | Meaning |
| --- | --- |
| `id` | The number of the request in this file (CLI v0.16.0 or later) |
| `time`, `method`, `url` | When the request arrived, its method and full URL |
| `host` | The `Host` header that the client sent; with `--upstream`, `url` has the real server's host instead (v0.16.0 or later) |
| `headers` | Request headers, each name with a list of values |
| `body` | The request body, decoded when it was compressed, up to `--history-max-body` (default `64KB`). `body_size` counts the bytes as they arrived, so for a compressed body it is the compressed size. `body_truncated` is `true` when `body` is not whole, `body_not_read` when nothing of it was read. A body that is not UTF-8 is in base64 with `"body_encoding": "base64"` |
| `source` | `har`, `mock`, `miss`, `net` or `rec`, as the label; `null` when nothing answered, as when a `before_match` rule reset the connection |
| `entry` | Zero-based index of the HAR entry that answered; `null` for misses, faults before matching and `--mock` |
| `outcome` | `answered`, `missed`, `faulted`, `passed_through` or `failed`; `pending` with [`--history-pending`](#history-pending) |
| `miss_reason` | [Why the recording had no answer](#miss-reason) |
| `fault` | `{"type", "rule", "phase"}` of the fault that fired, or `null` |
| `status` | The status the client got; `null` after a reset or a hang |
| `response_bytes`, `duration_ms` | Body bytes sent and the wall-clock time |
| `client_closed`, `aborted`, `error` | The client left early, the answer broke off, the error |
| `redacted` | Whether secrets were replaced |

Secrets are redacted by default, by the rules of `mocklet record --redact-secrets`: credential
headers, cookies, query parameters and JSON or form fields with
[sensitive names](/concepts/redaction#sensitive-names), and JSON Web Tokens. Plain text and XML bodies
are not searched for sensitive names; multipart bodies and bodies that cannot be decoded are left out
(`body_omitted`).
`--history-no-redact` writes everything as received. The file is created with mode `0600` and emptied
when `replay` starts; it cannot be the HAR file, its `.bak`, the `-o` file or a rules file. The summary
ends with `Wrote N requests to FILE` (`history_file` and `history` in JSON).

From CLI v0.16.0 the body is also there when nothing else read it: after a `reset`, or when the real server
could not be reached. To get it, `replay` with a history file sends a `reset` once the client has sent its
body up to the limit, or after 5 seconds. An answer that comes before the end of the body ends then too.
The body of a request with `Expect: 100-continue` that nothing asked for is not read (`body_not_read`).

#### Wait for a request that is still held {#history-pending}

A line is written when its request ends, so a request that a `hang` or `delay` rule holds is not in the
file yet. With `--history-pending` (CLI v0.16.0 or later) each request also gets a line with
`"outcome":"pending"` as soon as it arrives. The final line has the same `id`. A test can wait for the
first line, then stop the client or restart a service while the request is open. The pending line has no
body and no result: read them from the final line, and count only lines that are not `pending`.

## Faults in front of a live service {#faults-in-front-of-a-live-service}

`replay` can inject [network faults](/guides/testing/network-faults) without a recording. Leave out the
HAR file (or give one whose `entries` list is empty) and use `--on-miss passthrough`: every request then
goes to the real server, and the fault rules decide which ones fail on the way. For example, a local
service at `127.0.0.1:3000` whose client you point at `127.0.0.1:8080`:

```bash
echo '[{"match":{"method":"POST","path":"/api/orders","nth":[1]},"action":{"type":"reset","phase":"on_response"}}]' > faults.json
mocklet replay --upstream http://127.0.0.1:3000 --listen 127.0.0.1:8080 \
  --on-miss passthrough --fault-rules-file faults.json
```

The first `POST /api/orders` reaches the service and is processed, but the client sees a reset. A
`before_match` fault never reaches the service; an `on_response` fault does and then breaks the answer.
This works with every mode: `--upstream`, `--listen` as a proxy, `--transparent` and a command after
`--`. `--on-miss record -o new.har` does the same and also records what reached the server (`record`
without a HAR needs `-o`). `--on-miss strict` still needs a HAR.

The log labels requests that reached the server `NET` (or `REC`), and the summary counts them as
passed through and lists them under `Passed through (not in the recording):`, never as misses. When a
fault answered some of them, the list is headed `Not in the recording:`.

::: tip Test transport faults locally
Through Mocklet Cloud, a reset, a closed connection or a hang reaches the client as a `502` from the
edge (see [What a client sees through Mocklet Cloud](/guides/testing/network-faults#what-a-client-sees-through-mocklet-cloud)).
A client that handles a `502` well can still mishandle a real reset. Test `reset`, `close`, `hang`,
`truncate` and `stall` with the local CLI, where the fault reaches the client as it is.
:::

## Several upstreams in one process {#config}

A program with several HTTP dependencies (an API gateway with backends, a service with a database API
and a webhook receiver) needs one reverse proxy per dependency. `--config` starts them all in one
`replay` process, with one log, one summary and one history file:

```yaml
# replay.yaml (YAML or JSON); paths are relative to this file
fault_rules: faults.json          # optional; for every upstream (match.upstream picks one)
history_file: history.jsonl       # optional; as --history-file, for all upstreams
upstreams:
  - name: prometheus
    listen: 127.0.0.1:19090
    har: prometheus.har           # upstream defaults to the HAR's one origin
    matching_rules: prometheus.matching.json
    sequence_mode: stick_last
  - name: webhook
    listen: 127.0.0.1:19091
    upstream: http://alerts.internal:8080
    har: webhook.har
    fault_rules: webhook-faults.json
  - name: gitea                   # faults in front of a live service
    listen: 127.0.0.1:19092
    upstream: http://127.0.0.1:3000
    on_miss: passthrough
```

```bash
mocklet replay --config replay.yaml                     # until Ctrl+C
mocklet replay --config replay.yaml -- ./run-tests.sh   # until the command exits
```

| Key | Meaning |
| --- | --- |
| `upstreams[].name` | Letters, digits, `.`, `_` and `-`; shown in the log and the summary |
| `upstreams[].listen` | The address the client calls |
| `upstreams[].upstream` | The real server's base URL; may be left out when every HAR entry has one origin |
| `upstreams[].har` | The recording; optional with `on_miss: passthrough` or `record` |
| `upstreams[].on_miss` | `strict` (default), `passthrough` or `record`; `output` sets where `record` writes |
| `upstreams[].matching_rules`, `fault_rules`, `sequence_mode`, `latency_emulation`, `insecure_upstream` | As the flags of the same name |
| `fault_rules`, `history_file`, `history_max_body`, `history_no_redact`, `allow_remote` | Top level: for all upstreams |

From CLI v0.16.0 an upstream also takes `preserve_host` or `host` (see [The Host header](#host-header)), and
the top level takes `history_pending`.

Unknown keys are rejected. Every listener is bound before any is served: if one upstream is invalid or
its address is taken, nothing starts. From CLI v0.19.1 the same goes for upstreams that forward to each other,
since a request would go around between them without end. One Ctrl+C (or `SIGTERM`) stops them all.

Top-level fault rules apply to every upstream unless a rule's `match.upstream` names one; an
upstream's own `fault_rules` come after them. Counters (`nth`, `every`) count per upstream.
`tls_handshake_fail` is rejected, since the upstreams serve plain HTTP.

Each log line carries the upstream's name after the time, and history lines carry `"upstream"`. The
summary has a line per upstream and a `Total:` line; `--output json` prints `upstreams` (one object per
upstream) and `total` (see [the fields](/reference/cli/output#replay-summary)). A command after `--` starts once every upstream listens, with
`MOCKLET_UPSTREAM_<NAME>=http://<address>` set for each (the name in upper case, other characters as
`_`); its standard output stays clean. `replay` exits with the command's exit code, `4` after a
strict miss, or `5` when `--require-faults` finds a rule that never fired. The single-upstream flags (`--upstream`, `--listen`, `--on-miss`, `--fault-rules-file`,
`--matching-rules-file`, `--mock`, a HAR file argument) cannot be combined with `--config`;
`--history-*`, `--output` and `--quiet` can.

## Choose how requests reach the recording

`mocklet replay` captures traffic the same ways as `mocklet record`:

| Mode | Command |
| --- | --- |
| Command | `mocklet replay e2e.har -- <command>` |
| Transparent (Linux) | `mocklet replay e2e.har --transparent -- <command>` |
| Running process (Linux) | `mocklet replay e2e.har --transparent --pid <pid>` |
| Proxy | `mocklet replay e2e.har --listen 127.0.0.1:8888` |
| Reverse proxy (CLI v0.13.0 or later) | `mocklet replay e2e.har --upstream https://api.example.com --listen 127.0.0.1:8080` |

The reverse proxy suits a client with a configurable base URL that ignores `HTTP(S)_PROXY`, such as
aiohttp with `trust_env=False`: point its base URL at `http://127.0.0.1:8080`. It needs no proxy
variables, no trust in the recorder's CA and no sudo. Requests are matched as if they were sent to the
`--upstream` host, so record them with `mocklet record --upstream` and the same base URL; see
[Record traffic from any app](/guides/cli/record).

### Entries recorded at another address {#recorded-host}

A HAR recorded by calling the reverse proxy itself has its address, such as `127.0.0.1:8080`, instead of the
real host. `replay` accepts entries for the `--listen` address as if they were for the `--upstream` host, and
says so at the start (CLI v0.16.0 or later). When no entry has the host of the upstream, it warns that every
request will be a miss and lists the hosts of the recording.

### The Host header {#host-header}

With `passthrough` and `record`, the reverse proxy sends the host of `--upstream` as the `Host` header. A
server that builds links from it, checks a signature over it or picks a site by it may need another one (CLI
v0.16.0 or later):

| Flag | In a manifest | `Host` sent to the real server |
| --- | --- | --- |
| none | none | The host of `--upstream` |
| `--preserve-host` | `preserve_host: true` | The one the client sent |
| `--upstream-host social.example` | `host: social.example` | This one |

### HTTPS and DNS

HTTPS needs the recorder's CA, as when recording: see
[Trust the recorder's certificate](/guides/cli/record#trust-the-ca).

In `--transparent` mode the program still resolves host names through DNS before it connects, even
when the recording answers every request. On a machine without network, list the hosts in
`/etc/hosts` with any address outside loopback, such as `10.0.0.1`: connections to `127.0.0.0/8` and
`::1` are not redirected to the recorder. The command mode, with proxy variables, needs no DNS.

## Replay only some hosts

`--host` replays only the hosts you list; requests to other hosts go to the network untouched and
are not misses, also with `--on-miss strict`. Telemetry hosts of the noise filter go to the network too.

```bash
mocklet replay e2e.har --host api.example.com,*.cdn.example.com -- npm run e2e
```

## WebSocket and other upgrades {#websocket}

A recording holds no WebSocket messages, so a WebSocket connection to a replayed host is always a miss
(CLI v0.15.0 or later): `--on-miss strict` refuses it with `502`, `passthrough` and `record` connect it to
the real server. It appears in the log, the history file and the counts like any other request. To let
one host keep its live WebSocket in a strict run, leave the host out of `--host`.

Older versions connected WebSockets to the real server in every mode, also with `strict`.

A request that only offers HTTP/2 (`Upgrade: h2c`, sent by Java's `HttpClient` and `curl --http2`) is an
ordinary request: the offer is ignored, and the request is answered from the recording.

## Limits

- Only HTTP and HTTPS are replayed. Other protocols pass through to the network.
- Before CLI v0.13.0, request bodies were not part of the match from a HAR file: two `POST`
  requests to the same URL with different bodies got the recorded responses in turn.
- A request body over 10 MiB is not read whole for matching; if it misses, it is streamed on
  according to `--on-miss`.
- A client that refuses the recorder's certificate (certificate pinning) cannot connect.
- `--transparent` and `--pid` work only on Linux.

All flags are listed under [`mocklet replay`](/reference/cli/#mocklet-replay) in the CLI reference.
