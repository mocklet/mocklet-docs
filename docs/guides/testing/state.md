---
title: "Mocks that keep state"
description: "Make a recorded response depend on what was called before: an order that is paid only after the payment."
type: guide
prerequisites: [/concepts/matching, /concepts/sequences]
related: [/guides/testing/parallel-sessions, /guides/web/endpoints, /reference/runtime]
---

# Mocks that keep state

A test reads an order, pays it, and reads it again. The recording has both answers to `GET /orders/17`: `unpaid` and
`paid`. A [sequence](/concepts/sequences) returns them in turn, so an extra read before the payment already gets `paid`.
With the rule `after`, the second answer waits for the payment, however often the order is read.

## Record both states

Record the flow once: read, change, read again. The HAR has these entries:

| Index | Request | Response |
| --- | --- | --- |
| 0 | `GET /orders/17` | `{"status":"unpaid"}` |
| 1 | `POST /orders/17/pay` | `{"ok":true}` |
| 2 | `GET /orders/17` | `{"status":"paid"}` |

## Say what each answer waits for

`after` is the index of the entry that has to answer first:

```json
{
  "ignore": {
    "2": { "after": 1 }
  }
}
```

Create the mock with this file:

```sh
mocklet mock create order.har --ttl-seconds 3600 --matching-rules-file rules.json
```

```sh
MOCK='https://<mock-id>.mocklet.io'
curl -s $MOCK/orders/17           # unpaid
curl -s $MOCK/orders/17           # unpaid
curl -s -X POST $MOCK/orders/17/pay
curl -s $MOCK/orders/17           # paid
curl -s $MOCK/orders/17           # paid
```

In the web app and the extension, open the entry, go to the [Match tab](/guides/web/endpoints) and choose the other entry
in **Answer only after**. **Test a request** then names what answers now and what answers later.

## How the answer is chosen

- Until entry 1 has answered, entry 2 does not take part. Without entry 0 the request misses, and the
  [stats](/guides/web/stats) give the reason `after_not_reached`.
- Among entries that wait for different ones, the last event decides. If `GET /orders/17` was recorded a third time after
  `POST /orders/17/refund`, then pay → refund → pay leads back to `paid`.
- Entries that wait for the same entry and match the same request answer [in turn](/concepts/sequences).
- An entry with exactly the path of the request still comes before a [path pattern](/concepts/matching#path-patterns).
- The rule can stand with every other [matching rule](/concepts/matching#ignore-rules).
- When a [network fault](/guides/testing/network-faults) in the phase `on_response` loses the answer to the payment, the
  order is paid all the same, as on a real server. A fault in the phase `before_match` prevents the payment.

## Sessions and test runs

What has answered is kept per [session](/concepts/sequences#sessions-one-counter-per-test). Send a different
`X-Mocklet-Session` in each test, and a payment in one does not change the order in another. Requests without the header
share one state. A session without requests for one hour is forgotten and starts again.

[Restarting](/concepts/mocks#restart-and-delete) the mock clears the state of all sessions.

When a mock has as many sessions as it can keep (see [Limits](/reference/limits)), a new one gets
`429 too_many_sessions`: with the shared state it would get wrong answers. Reuse sessions, or restart the mock.

## Limits

- The state is one per session, not one per order. When the entries have path patterns such as `/orders/*`, paying one order makes
  all orders of the session paid. Use one session per order, or entries without a pattern.
- An entry can wait for one other entry. It cannot wait for itself or for an entry that is left out: such a rule is
  refused with `400`. The rules of one mock can name up to 100 different entries.
- [Browser replay](/guides/extension/replay) and mocks with [one mock per domain](/concepts/cross-domain) refuse the rule.
- Local mocks need CLI v0.20.0 or later. A [hybrid runner](/self-hosting/hybrid-runner) up to 1.4.0 refuses a mock with
  this rule and does not serve it: update the runner. A self-hosted server 1.4.0 refuses the rule, earlier ones ignore it.
