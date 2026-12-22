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

`mocklet replay` needs CLI v0.11.0 or later. To install the CLI, see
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

To answer from a [mock](/concepts/mocks) instead of a file, give its ID:

```bash
mocklet replay --mock mk_123 -- npm run e2e
```

When the program talks to several hosts and each has its own mock (a
[cross-domain group](/concepts/cross-domain)), give one `--mock HOST=ID` per host:

```bash
mocklet replay --mock api.example.com=mk_123 --mock cdn.example.com=mk_456 -- ./app
```

`HOST` covers every port of the host; `HOST:PORT` only that port, with `443` and `80` standing for
URLs without a port. Each request goes to the mock, which picks the response by its own
[rules](/reference/runtime). `--mock` reads the mock's address through the API, so it needs a
[token](/integrations/cli#sign-in-and-store-the-token).

A mock's `404` with the code `endpoint_not_found` is a miss (see below). Any other answer, a
recorded `404` included, is replayed as it is.

## Decide what happens to a miss {#on-miss}

A request that the recording cannot answer is a miss. `--on-miss` decides what to do with it:

| `--on-miss` | The request | Exit code |
| --- | --- | --- |
| `strict` (default) | Gets `502` with `{"code":"replay_miss",...}` and the header `X-Mocklet-Miss: 1`; nothing reaches the network | `4` when there was a miss, else the command's |
| `passthrough` | Goes to the real server; nothing is written | The command's |
| `record` | Goes to the real server, and the exchange is added to the HAR file | The command's |

`strict` lets CI tell a test that failed from an app that started sending new requests: exit code `4`
means the recording no longer covers the app (unless the command itself exits with `4`). Update the recording with `record`:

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

## Read the result

Every response carries the header `X-Mocklet-Replay`, and the live log shows the same label:

| Label | Meaning |
| --- | --- |
| `har`, `mock` | Answered from the recording |
| `miss` | A miss with `--on-miss strict` |
| `net` | A miss sent to the real server (`passthrough`) |
| `rec` | A miss sent to the real server and added to the recording (`record`) |

Requests that bypass the recording (see [Replay only some hosts](#replay-only-some-hosts)) carry no
label.

The summary at the end lists the misses by method, host and path (up to 100), and, for a HAR file,
counts recorded requests that nothing asked for. With `--output json`, the same summary is printed as
JSON.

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

HTTPS needs the recorder's CA, as when recording: see
[Trust the recorder's certificate](/guides/cli/record#trust-the-ca).

In `--transparent` mode the program still resolves host names through DNS before it connects, even
when the recording answers every request. On a machine without network, list the hosts in
`/etc/hosts` with any address outside loopback, such as `10.0.0.1`: connections to `127.0.0.0/8` and
`::1` are not redirected to the recorder. The command mode, with proxy variables, needs no DNS.

## Replay only some hosts

`--host` replays only the hosts you list; requests to other hosts go to the network untouched and
are not misses, also with `--on-miss strict`. Telemetry hosts of the noise filter, and WebSocket and
other upgrades (CLI v0.11.1 or later), go to the network too.

```bash
mocklet replay e2e.har --host api.example.com,*.cdn.example.com -- npm run e2e
```

## Limits

- Only HTTP and HTTPS are replayed. Other protocols pass through to the network.
- Before CLI v0.13.0, request bodies were not part of the match from a HAR file: two `POST`
  requests to the same URL with different bodies got the recorded responses in turn.
- A request body over 10 MiB is not read whole for matching; if it misses, it is streamed on
  according to `--on-miss`.
- A client that refuses the recorder's certificate (certificate pinning) cannot connect.
- `--transparent` and `--pid` work only on Linux.

All flags are listed under [`mocklet replay`](/reference/cli/#mocklet-replay) in the CLI reference.
