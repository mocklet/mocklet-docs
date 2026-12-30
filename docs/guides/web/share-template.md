---
title: "Share a template"
description: "Give anyone a link that starts their own short-lived mock of your recording, without an account: for bug reports, support and code review."
type: guide
prerequisites: [/guides/web/templates]
related: [/concepts/templates, /guides/web/stats, /help/security]
---

# Share a template

A share link lets anyone start their own [mock](/concepts/mocks) of a [template](/concepts/templates)
with one command and without a Mocklet account. Put it in a bug report, and whoever works on the bug
gets the same answers from the API that you got.

Each start creates a separate mock, so people do not disturb each other. The mocks are temporary, and so
is the link.

::: warning The recording becomes public
Anyone with the link can see the recorded requests and responses, including any tokens, cookies or
personal data in them. Check the recording first, especially when it was saved with
[secret redaction](/concepts/redaction) turned off. Revoking a link does not take back what somebody has
already read.
:::

## Create a link

1. Open **Templates**, then **⋮ → Share link** next to the template.
2. Choose when the link expires (7, 30 or 90 days) and how long each mock lives (15 minutes, 1 hour or
   24 hours). **More options** sets the recorded latency, what a mock answers after the last recorded
   response, and [network faults](/guides/testing/network-faults#web-app).
3. Choose **Create link**, then **Copy command**.

The link is tied to the current revision. Later revisions do not change it; to share a new revision,
create a new link.

In a [workspace](/concepts/workspaces), owners and editors can share templates; viewers cannot.

## Use a link

Run the copied command. It needs no token (the ID is an example):

```sh
curl -X POST https://api.mocklet.io/api/v1/shares/k7x2m9q4w8e6r1t5y3u7i2o9pa/spawn
```

```json
{
  "mock_id": "abc123",
  "base_url": "https://abc123.mocklet.io",
  "expires_at": "2026-12-23T16:00:00Z",
  "run_token": "mrun_..."
}
```

Point your app at `base_url`. It is an `https://` URL unless the template had **SSL enabled by default**
turned off when the link was created. In a bug report, a script can do both steps. This one needs
[jq](https://jqlang.org):

```sh
#!/bin/sh
set -eu
mock=$(curl -fsS -X POST https://api.mocklet.io/api/v1/shares/k7x2m9q4w8e6r1t5y3u7i2o9pa/spawn)
API_URL=$(echo "$mock" | jq -r .base_url) npm test
```

Replace the last line with whatever shows the bug in your project.

## See what your mock received

`run_token` belongs to whoever started the mock and works only for that mock, until it expires or is
deleted. It is shown once.

Keep the answer of the command that starts the mock, then use the token with its ID:

```sh
mock=$(curl -fsS -X POST https://api.mocklet.io/api/v1/shares/k7x2m9q4w8e6r1t5y3u7i2o9pa/spawn)
RUN_TOKEN=$(echo "$mock" | jq -r .run_token)
RUN=https://api.mocklet.io/api/v1/runs/$(echo "$mock" | jq -r .mock_id)
API_URL=$(echo "$mock" | jq -r .base_url) npm test

# Hits, misses and recent requests
curl -H "Authorization: Bearer $RUN_TOKEN" "$RUN/stats"
# How one missed request differs from the recording
curl -H "Authorization: Bearer $RUN_TOKEN" "$RUN/unmatched/42"
# Start again from the first response
curl -X POST -H "Authorization: Bearer $RUN_TOKEN" "$RUN/reset"
# Delete the mock
curl -X DELETE -H "Authorization: Bearer $RUN_TOKEN" "$RUN"
```

`42` stands for the `unmatched_request_id` of a missed request in the stats, which show a request
about 5 seconds after it was made. The fields are the same as in
[Stats and unmatched requests](/guides/web/stats). The mock's lifetime cannot be extended; start a new
mock instead.

## What the owner of the link sees

**Share link** lists the links of the template: the revision, when the link expires, how many mocks were
started, when the last one was, and how many are running. The number counts starts, not people.

You do not see the mocks themselves or anything that was sent to them. They do not appear
on the **Mocks** page, in stats or in a [hybrid runner](/self-hosting/hybrid-runner).

## Extend or revoke a link

- **Extend to 90 days** makes the link expire 90 days from now. It also revives an expired link.
- **Revoke** ends the link and stops all mocks started from it. It cannot be undone.

When a link just expires, nobody can start new mocks, and those already running live until their own
expiry.

Deleting the template or its workspace revokes its links in the same way.

## Limits

| Limit | Value |
| --- | --- |
| Lifetime of a link | 30 days by default, 1 hour to 90 days, can be extended |
| Lifetime of a mock | 1 hour by default, 1 minute to 24 hours |
| Mocks of one link running at once | 20, then `429 share_busy` |
| Attempts to start a mock from one IP address (IPv6: one /64 network), over all links | up to 20 at once, then `429 too_many_requests`; the allowance refills evenly over an hour |
| Links of one template | 50, expired ones included, revoked ones not |

A self-hosted server can change the limits on running mocks and on attempts. A `429` answer has a `Retry-After` header with the number of seconds to wait. An expired link answers
`410 share_expired`, a revoked one `410 share_revoked`.

## Create links with the API

`$MOCKLET_TOKEN` is your API token: see [Service users and tokens](/guides/teams/service-tokens).

```sh
curl -X POST "https://api.mocklet.io/api/v1/templates/01hxyztemplateid/shares" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"expires_in_seconds": 604800, "mock_ttl_seconds": 1800,
       "fault_rules": [{"match": {"path": "/orders", "nth": [2]}, "action": {"type": "reset"}}]}'
```

All fields are optional; send `{}` for the defaults. The answer has the `spawn_url` to share.
`sequence_mode` and `latency_emulation` work as when [spawning a mock](/concepts/templates#spawning-a-mock).
Every mock started from the link gets the [fault rules](/guides/testing/network-faults), which helps when the bug appears on a failing connection. Through Mocklet Cloud, clients see a
dropped connection as `502`.

`GET` on the same address lists the links, `PATCH .../shares/{share_id}` with `expires_in_seconds`
changes when a link expires, and `DELETE .../shares/{share_id}` revokes it.
