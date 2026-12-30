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

On the **Mocks** page, choose **Stats** next to the mock, or open the mock: **Stats** is the first tab of its page. Four tiles
sum up what happened: **Requests** with the time of the last one, **Matched**, **Unmatched** and **Average latency**.

A matched request, a **hit**, got a recorded response. An unmatched one, a **miss**, got `404 endpoint_not_found`.
**Refresh** loads the latest numbers.

::: info Stats lag by up to 5 seconds
Requests are written to the stats in batches, every 5 seconds. A request can take up to about 5 seconds
to appear in counters and history. This is by design. In a test, read the stats about 5 seconds after
the last request, or poll until the count you expect appears, before you assert on them.
:::

![The Stats tab with endpoints, top unmatched reasons and recent requests](/screenshots/web/mock-stats.webp)

## Endpoints

One row per recorded request:

| Column | Meaning |
| --- | --- |
| **Endpoint** | Method and path |
| **Recorded query** | The query string that was recorded, or **No query parameters** |
| **Hits** / **Misses** | Requests that matched this endpoint / requests that missed and whose closest recording is this endpoint |
| **Avg ms** | Average time to answer; includes [emulated latency](/guides/web/latency-failures) |
| **Match activity** | **Won’t match live traffic** when the endpoint has no hits and requests to its path have missed |

**Won’t match live traffic** is the row to look at first, and a message above the tables tells how many there are: your app calls that path, but something in
its requests differs from the recording every time.

A miss to a path that was never recorded has no closest endpoint, so it counts in
**Unmatched** but on no row. **Test a request** checks a request against the recording without sending it.

## Top unmatched reasons

Misses grouped by reason, with the fields involved. Common ones:

| Reason in the app | What differs | Usual fix |
| --- | --- | --- |
| Endpoint not found | The path was never recorded | Record it, or fix the URL your app calls |
| Query parameter values differ | Same parameters, other values | Ignore the parameter, or record the other value |
| Request JSON body mismatch | Top-level fields of the JSON body | Ignore the volatile field, or record the request |
| JSON body formatting differs | Only spaces, key order or the spelling of a value | Turn off **Compare the exact bytes of the JSON body** for the entry, or create a mock from before December 25, 2026 again |

The full list of reasons, with their API names, is in
[Request matching](/concepts/matching#when-a-request-misses).

## Recent requests

The latest requests, newest first, each with its result: **Hit**, or the reason for the miss. Choose
**Inspect miss** to see one miss in detail.

## Inspect a miss

![An unmatched POST /orders: the quantity in the body differs from the recording](/screenshots/web/inspect-miss.webp)

The detail view shows:

- the request, when it came, and the reason;
- **Closest endpoint**, the recorded request it came nearest to, if there is one;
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

## Hints

Two misses surprise almost everyone, so the stats name them with a fix. In the API and MCP results they
are in `hints`, most frequent first, each with a `code`, a `count` and a `message`:

| Code | When | Fix |
| --- | --- | --- |
| `authorization_presence` | Misses are `header_mismatch`: the requests and the recording differ in whether an `Authorization` header is present, for example because the recorder dropped it | An ignore rule for the `Authorization` header |
| `body_rules_skipped` | The entry has `body_parameters` rules, but the request bodies are not a JSON object or a form | For a JSON list, name the fields in [`body_paths`](/concepts/matching#nested-json-fields). Otherwise send a JSON object or a form, or record the body as the client sends it |

A message says "All N misses" only when it explains every miss of the mock.

## Without the web app

The CLI prints the same per-endpoint table, with `FAULTS` and `ERRORS` columns (CLI v0.14.0 or later):

```sh
mocklet mock stats <mock-id>
mocklet mock stats <mock-id> --endpoints problems
```

`--endpoints problems` lists only endpoints with misses, faults or errors, and says how many it left
out; `--endpoints none` lists none. The default is `all`.

`GET /api/v1/mocks/{mock_id}/stats` in the [Management API](/reference/api/) returns the stats as JSON:
`mock`, `endpoints`, `unmatched_top`, `hints` and `history`, the latest requests, newest first. Query
parameters keep the answer small:

| Parameter | Default | Effect |
| --- | --- | --- |
| `summary_only` | `false` | `history` comes back empty and is not read; the other parts are unchanged. The cheapest call for "is anything missing?" |
| `history_limit` | `100` | Requests to read into `history`, at most 500, counted before grouping |
| `group_misses` | `false` | Merges identical misses (same method, path, reason and closest endpoint) into one entry with `count` and `first_occurred_at`; it keeps the newest request's `unmatched_request_id` |
| `include_body` | `false` | Adds `request_body_snippet`, the first 256 bytes of each request body, so you can see which request got which response. Misses with different snippets are not merged |
| `endpoints` | `all` | Which rows `endpoints` lists: `all`, `problems` (only endpoints with `misses`, `faults` or `errors` above zero) or `none`. Counters in `mock`, `unmatched_top` and `hints` do not change |

`summary_only=true&endpoints=problems` gives the smallest answer that still shows what went wrong.

`$MOCKLET_TOKEN` in the example is your API token: see
[Service users and tokens](/guides/teams/service-tokens).

```sh
curl "https://api.mocklet.io/api/v1/mocks/abc123/stats?summary_only=true&endpoints=problems" \
  -H "Authorization: Bearer $MOCKLET_TOKEN"
```

The answer always has `endpoints_filter`, for example `{"applied": "problems", "total": 3, "omitted": 2}`:
the filter used, the number of recorded endpoints and how many were left out. An endpoint that is not
listed is not necessarily one that nobody called.

Each endpoint has these counters:

| Field | Counts |
| --- | --- |
| `hits` | Requests that matched the endpoint |
| `misses` | Requests that missed and whose closest recorded entry is this endpoint. Misses with no close entry, such as an unknown path, count on no endpoint, only in `mock.requests_miss`, `unmatched_top` and `history` |
| `faults` | Matched requests on which a [fault rule](/guides/testing/network-faults) fired in the `on_response` phase. `before_match` faults happen before matching and count on no endpoint |
| `errors` | Matched requests whose recorded response has a status of 500 or above, whatever a fault then did. A request can count in both `faults` and `errors`; a `status` fault alone counts only in `faults` |

Endpoint `misses`, `faults` and `errors` are counted since December 22, 2026. For mocks that existed
before, they started at zero on that day.

Body snippets of JSON (whatever the `Content-Type`) and form bodies are redacted like a HAR before they
are cut. Other text is kept only for mocks stored with `secrets_redacted: false`. Multipart and binary
bodies, and bodies over 64 KB, have no snippet.

A history entry of a miss carries `unmatched_request_id`;
`GET /api/v1/mocks/{mock_id}/unmatched/{unmatched_request_id}` returns that request with its field
differences, as **Inspect miss** shows them. A request hit by a
[fault rule](/guides/testing/network-faults) carries `fault` and `fault_phase`.

The [MCP server](/reference/mcp#mocks) offers the same through `mocklet_get_mock_stats`, with smaller
defaults for AI assistants (20 grouped entries), and `mocklet_get_unmatched_request`. See
[Limits](/reference/limits) for how much history is kept.
