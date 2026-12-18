---
title: "Stats and unmatched requests"
description: "See which requests a mock answered, find the ones that missed, and read why each miss did not match the recording."
type: guide
prerequisites: [/guides/web/create-mock]
related: [/concepts/matching, /reference/runtime, /guides/web/endpoints]
---

# Stats and unmatched requests

A mock answers only what was recorded. When your app gets a `404 endpoint_not_found` from a mock, the
stats tell you which request it was and how it differs from the closest recording.

## Open the stats

In **My Mocks**, choose **Stats** next to the mock. The header shows the mock URL, whether its secrets
were kept or redacted, and a summary:

```text
Status: active · Hits: 3 · Misses: 3 · Last seen: Dec 18, 03:24 AM
```

A **hit** is a request that got a recorded response. A **miss** got `404 endpoint_not_found`. Requests
are counted a few seconds after they arrive, so reload the stats if a call you just made is missing.

![Mock stats with endpoints, top unmatched reasons and recent requests](/screenshots/web/mock-stats.webp)

## Endpoints

One row per recorded request:

| Column | Meaning |
| --- | --- |
| **Endpoint** | Method and path |
| **Recorded query** | The query string that was recorded, or **No query parameters** |
| **Hits** / **Misses** | Requests that matched this endpoint / requests to its path that missed |
| **Avg ms** | Average time to answer; includes [emulated latency](/guides/web/latency-failures) |
| **Match activity** | **Won’t match live traffic** when the endpoint has no hits and requests to its path have missed |

**Won’t match live traffic** is the row to look at first: your app calls that path, but something in
its requests differs from the recording every time.

## Top unmatched reasons

Misses grouped by reason, with the fields involved. Common ones:

| Reason in the app | What differs | Usual fix |
| --- | --- | --- |
| Endpoint not found | The path was never recorded | Record it, or fix the URL your app calls |
| Query parameter values differ | Same parameters, other values | Ignore the parameter, or record the other value |
| Request JSON body mismatch | Top-level fields of the JSON body | Ignore the volatile field, or record the request |
| JSON body formatting differs | Only spaces or key order | Ignore any body field so the body is parsed instead of compared byte by byte |

The full list of reasons, with their API names, is in
[Request matching](/concepts/matching#when-a-request-misses).

## Recent requests

The latest requests, newest first, each with its result: **Hit**, or the reason for the miss. Choose
**Inspect miss** to see one miss in detail.

## Inspect a miss

![An unmatched POST /orders: the quantity in the body differs from the recording](/screenshots/web/inspect-miss.webp)

The detail view shows:

- the request, when it came, and the reason;
- **Closest endpoint**, the recorded request it came nearest to;
- **Field differences**, the recorded value next to the value the request sent. Above, the recording
  ordered 2 cups and the request ordered 3;
- **Stored request**, the request as it arrived: query, headers, content type, body size and body.

From the difference you can tell what to do:

- A value that changes on every call (a timestamp, an ID, a nonce): add an ignore rule. In a mock
  spawned from a template, **Open template editor** takes you to its template, where you
  [edit the entry](/guides/web/templates#edit-entries) and save a new revision; otherwise create the mock
  again and ignore the field while you
  [choose endpoints](/guides/web/endpoints#make-the-mock-ignore-volatile-fields).
- A request the recording does not cover, like a different quantity: record that case too, or change
  the test to send what was recorded.
- A path your app should not call at all: fix the app.

::: warning Stored requests contain what the client sent
Up to 500 unmatched requests are kept per mock. Credentials in headers are masked, but bodies and other
headers are stored as sent. The client's IP address and CDN headers are not stored. Do not send real
personal data to a mock. See [Secret redaction](/concepts/redaction).
:::

## Without the web app

The CLI prints the same per-endpoint table:

```sh
mocklet mock stats <mock-id>
```

The [Management API](/reference/api/) returns stats and recent requests as JSON; see
[Limits](/reference/limits) for how many it returns.
