---
title: "Responses by condition"
description: "Choose the recorded response by a range or a combination of values: a payment above a limit is declined."
type: guide
prerequisites: [/concepts/matching]
related: [/guides/testing/state, /guides/testing/computed-fields, /guides/web/endpoints, /concepts/matching]
---

# Responses by condition

A payment service declines amounts above 1000. The recording has one small payment and one large one, but a test sends
other amounts. With the rule `when`, each recorded response answers all requests that meet its condition.

## Record one request for each case

| Index | Request | Response |
| --- | --- | --- |
| 0 | `POST /payments` with `{"amount":1500,"currency":"EUR"}` | `402`, `{"error":"limit_exceeded"}` |
| 1 | `POST /payments` with `{"amount":25,"currency":"EUR"}` | `201`, `{"status":"ok"}` |

## Give the entry a condition

```json
{
  "ignore": {
    "0": { "when": "request.json.amount > 1000", "body": true },
    "1": { "body": true }
  }
}
```

The other rules of an entry still apply. Without `"body": true` the first entry would answer only the recorded body with
the amount 1500. Create the mock with this file:

```sh
mocklet mock create payments.har --ttl-seconds 3600 --matching-rules-file rules.json
```

```sh
MOCK='https://<mock-id>.mocklet.io'
curl -s $MOCK/payments --json '{"amount":4999,"currency":"USD"}'   # limit_exceeded
curl -s $MOCK/payments --json '{"amount":7}'                       # ok
```

In the web app and the extension, open the entry, go to the [Match tab](/guides/web/endpoints), fill in **Answer only
when** and turn on **Accept any body**. The mock checks the condition, so **Test a request** shows the text of the
condition, not its result.

## How the answer is chosen

- Entries whose condition is true come first, in the order of the recording. Then come the entries without `when`, so
  they answer everything else.
- When only the condition keeps an entry from answering, the request misses, and the [stats](/guides/web/stats) give the
  reason `when_false`.
- With [`after`](/guides/testing/state), the entries that waited for the last event come first, and the conditions decide
  among them.
- An entry with exactly the path of the request still comes before a [path pattern](/concepts/matching#path-patterns).
- The rule can stand with every other [matching rule](/concepts/matching#ignore-rules).

## What a condition can use

Conditions are written in a small part of the [Common Expression Language](https://cel.dev).

| Value | Example |
| --- | --- |
| Method and path | `request.method == 'POST'`, `request.path.startsWith('/v2/')` |
| A part of the path | `request.segments[1] == '17'`: the second part of `/orders/17` |
| A query parameter | `request.query.page == '2'`, `int(request.query.page) > 10` |
| A header, its name in lower case | `request.headers['x-plan'] in ['pro', 'team']` |
| A field of the JSON body | `request.json.order.total >= 99.5`, `request.json.items[0].sku == 'A1'` |
| Whether a field exists | `has(request.json.coupon)` |
| The elements of a list | `request.json.items.exists(i, i.sku == 'A1')`, `request.json.items.all(i, i.qty < 10)` |

Join them with `&&`, `||` and `!`. One side of a comparison is always a constant. Query parameters and headers are
texts: use `int(...)` to compare a number. Arithmetic, regular expressions and other functions are not available.

**A missing field is an error, and a condition that ends in an error is not true.** So `request.json.country != 'DE'`
does not match a request without `country`. Write `!has(request.json.country) || request.json.country != 'DE'` when it
should.

## Limits

- A condition has at most 1024 bytes. A recording has at most 100 different ones, with 16 KiB of text in total.
- The condition must be true for the recorded request of its entry, otherwise it is refused with `400`.
- [Redaction](/concepts/redaction) replaces passwords, tokens and similar values with `[REDACTED]`. A condition that
  depends on such a value is refused with `400`: use another field, or create the mock without redaction.
- A request gets `413 condition_too_complex` when its conditions take more than 20 ms or go through a very long list, or
  when they need a JSON body above 1 MiB. The time limit can also be reached because the server is
  busy; then the same request can succeed later.

Local mocks need CLI v0.21.0 or later. A self-hosted server from 1.4.0 to 1.5.1 refuses the rule, earlier ones
ignore it. A [hybrid runner](/self-hosting/hybrid-runner) up to 1.5.1 does not serve a mock with it: update the runner.
