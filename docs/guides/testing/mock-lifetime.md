---
title: "Keep a mock alive"
description: "Choose a mock's lifetime when you create it, set template defaults, extend a running mock, and recover when one has expired."
type: guide
prerequisites: [/concepts/mocks]
related: [/reference/limits, /reference/cli/, /concepts/templates]
---

# Keep a mock alive

Every [mock](/concepts/mocks) has a lifetime, its [TTL](/concepts/glossary#ttl). When it runs out
the mock stops answering, so a long test suite or a demo can lose its backend halfway. This guide
shows how to pick a lifetime, change it later, and what to do when a mock has expired.

## Choose the lifetime at creation

| Where | How | Default |
| --- | --- | --- |
| Web app | **Lifetime** in the last step of **Create new mock**: 1 hour, 1 day, 7 days or 30 days | 1 day |
| CLI | `mocklet mock create <har> --ttl-seconds N` | 86400 (1 day) |
| CLI, from a template | `mocklet template spawn <template-id> --ttl-seconds N` | the template's default |
| MCP server | `ttl_seconds` argument of `mocklet_create_mock` | 3600 (1 hour) |
| API | `ttl_seconds` query parameter | required |

Any value from 1 second to one year is accepted; see [Limits](/reference/limits). The response, and
`mocklet mock get <mock-id>`, show the end of the lifetime as `expires_at`.

Pick a lifetime a little longer than what needs the mock: the length of a CI job, a working day for
local development, the length of a demo. A short lifetime cleans up after itself; you do not have
to remember to delete the mock.

## Set a default for a template

Mocks spawned from a [template](/concepts/templates) without a TTL get the template's default,
3600 seconds unless you change it:

```sh
mocklet template update <template-id> --default-ttl 604800   # 7 days
```

## Extend a running mock

In the [web app](https://app.mocklet.io), open the page of an active mock and choose **Extend**, or
choose **⋮ → Extend lifetime…** next to it in the list. Pick **1 day**, **7 days**, **30 days** or **Custom** for 1 to 365 days, then choose **Extend**.

![The Extend mock dialog with Duration set to 1 day](/screenshots/web/extend-mock.webp)

From the CLI, to keep an active mock for another 30 days, replace `abc123` with its ID. Use either `--ttl`
or `--ttl-seconds`. With [MCP](/reference/mcp#mocks), call `mocklet_extend_mock` with the same
ID and a lifetime in seconds. For the [Management API](/reference/api/), set `$MOCKLET_TOKEN`
to your [service token](/guides/teams/service-tokens).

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

The CLI prints the mock ID and the new `expires_at`. Choose a lifetime from 1 second to 365 days.

- The new value counts **from now** and replaces the time that was left. It is not added: sending
  7 days twice still leaves 7 days. A smaller value shortens the life of the mock.
- The change applies at once. The mock URL, its stats and its [sequence](/concepts/sequences)
  state stay the same.
- In a [cross-domain](/concepts/cross-domain) or [browser replay](/guides/extension/replay) group,
  all mocks get the new expiry.
- In a workspace, owners and editors can extend any mock; viewers only the mocks they created.

::: tip Keep a demo mock running
For a mock that must stay up for weeks, extend it from a scheduled CI job once a day with a value of
a few days. If the job stops running, the mock still expires on its own.
:::

## When a mock has expired

After `expires_at` the mock's status is `expired` and every request gets:

```http
HTTP/1.1 410 Gone

{"code": "mock_gone", "message": "Mock is expired or deleted"}
```

An expired or deleted mock cannot be extended (the API answers `409 mock_not_active`). Create a
new one from the same [HAR file](/concepts/glossary#har) or template; it gets a new URL. To make that painless:

- Save recordings you reuse as a [template](/concepts/templates), and spawn a fresh mock when you
  need one.
- Read the mock URL from configuration (an environment variable, a CI variable) rather than writing
  it into code, so a new mock means changing one value.

See [Runtime errors](/reference/runtime#errors) for the other answers a mock URL can give.
