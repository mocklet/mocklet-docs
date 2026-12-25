---
title: "Response sequences"
description: "How a mock returns different recorded responses to the same request, and how to keep tests independent."
type: concept
prerequisites: [/concepts/matching]
related: [/guides/testing/state, /guides/testing/parallel-sessions, /concepts/mocks]
---

# Response sequences

A recording often has the same request more than once with different answers: a job that reports
`pending`, then `running`, then `done`; a cart that grows with each item. Mocklet keeps every answer.
Requests that [match](/concepts/matching) the same recorded request walk through them in the order
they were recorded.

## How the next response is chosen

Each recorded request with several responses has a counter. Every matching request increases it by one
and gets the response at that position. What happens after the last response depends on the mock's
`sequence_mode`:

| Mode | After the last response | Example with responses A, B, C |
| --- | --- | --- |
| `cycle` (default) | Starts again from the first | A, B, C, A, B, C, … |
| `stick_last` | Keeps returning the last | A, B, C, C, C, … |

`stick_last` suits polling: once the job reports `done`, it stays done. Mocks spawned for
[browser replay](/guides/extension/replay) use `stick_last` unless you choose otherwise.

A sequence counts calls of one request. When the answer depends on another request, such as an order that is paid after
`POST /pay`, use the rule `after`: see [Mocks that keep state](/guides/testing/state).

Set `--sequence-mode` to `cycle` or `stick_last` when you create or spawn the mock. With
[MCP](/reference/mcp), pass the same value as `sequence_mode` to `mocklet_create_mock` or
`mocklet_spawn_mock`. Omit the option to use the server default.

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [CLI]
mocklet mock create job-polling.har --ttl-seconds 3600 --sequence-mode stick_last
```

```sh [CLI: spawn]
mocklet template spawn 01hxyztemplateid --sequence-mode stick_last
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/mocks?ttl_seconds=3600&sequence_mode=stick_last" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @job-polling.har
```

```sh [curl: spawn]
curl -X POST "https://api.mocklet.io/api/v1/templates/01hxyztemplateid/mocks" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"sequence_mode": "stick_last"}'
```

:::

## Starting over

[Restarting](/concepts/mocks#restart-and-delete) a mock sets every counter back to the first response.
Restart before a test run that expects the recorded order from the start: `mocklet mock restart`,
`POST /api/v1/mocks/{mock_id}/restart`, or the MCP tool `mocklet_restart_mock`. Restarting does not
reset the call counters of [fault rules](/guides/testing/network-faults#counters-and-test-runs).

## Sessions: one counter per test

A single counter is shared by everyone who calls the mock. Two tests running at the same time take
responses from each other: one gets A and C, the other gets B.

To give each test its own counters, send a session header:

```http
GET /api/jobs/42 HTTP/1.1
Host: abc123.mocklet.io
X-Mocklet-Session: checkout-test-7
```

- Each session value has its own counter for every recorded request. A new session starts at the
  first response.
- The value is 1 to 64 characters: ASCII letters, digits, `-` and `_`. In Mocklet Cloud, any other value returns
  `400 invalid_session_header`.
- The header is not part of the [request key](/concepts/matching#the-request-key), so it never
  causes a miss.
- A session that receives no requests for one hour is forgotten. If it comes back, it starts again
  from the first response.
- Requests without the header share the mock's common counter.
- A mock keeps up to 10,000 sessions at a time in Mocklet Cloud, and up to 1,000 in a
  [hybrid runner](/self-hosting/hybrid-runner) or a self-hosted server without Redis. Requests from sessions beyond
  the limit use the common counter. A mock with the rule [`after`](/guides/testing/state) answers them with
  `429 too_many_sessions` instead.
- Local `mocklet mock serve` keeps up to 1,000 sessions. Invalid IDs use the common counter.
- Browsers may send the header from other origins: the runtime allows it in CORS preflight.

Restarting a mock resets session counters too, and what the rule `after` waits for. [Parallel tests on one mock](/guides/testing/parallel-sessions)
shows how to set the header in Playwright, pytest and plain HTTP clients.

## Seeing where a sequence is

The mock's [stats](/guides/web/stats) show, for each request in the history, which response position
it received, and for each endpoint how many times its sequence completed.
