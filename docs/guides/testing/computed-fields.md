---
title: "Computed response fields"
description: "Fill fields of a recorded JSON response from the request: a new id for each payment, the same id for a repeated key."
type: guide
prerequisites: [/concepts/matching, /integrations/cli]
related: [/guides/testing/conditions, /guides/testing/state, /integrations/cli]
---

# Computed response fields

A payment service gives every payment its own id, and the same id again when a client repeats its `Idempotency-Key`. A
recording has one id for everyone. With the rule `set`, the CLI computes fields of the recorded response for each request.

::: warning Only in the CLI
Only `mocklet mock serve` and `mocklet replay` compute fields, from CLI v0.22.0. Mocklet Cloud and
self-hosted servers from 1.6.1 store a [template](/concepts/templates) with `set`, but do not start a mock from it.
:::

## Compute fields of a response

The recording has one request, `POST /payments`, with this response:

```json
{
  "id": "pay_1",
  "amount": 1500,
  "created_at": "2026-01-10T09:00:00Z",
  "links": [{ "href": "https://api.example.com/payments/pay_1" }]
}
```

Name the fields to compute in `rules.json`:

```json
{
  "ignore": {
    "0": {
      "body": true,
      "set": {
        "id": "'pay_' + stableId(request.headers['idempotency-key'])",
        "amount": "request.json.amount",
        "created_at": "now",
        "links[0].href": "baseUrl + '/payments/pay_' + stableId(request.headers['idempotency-key'])"
      }
    }
  }
}
```

`"body": true` accepts any request body, see [Accept any body](/concepts/matching#accept-any-body). Start the mock:

```sh
mocklet mock serve payments.har --matching-rules-file rules.json --listen 127.0.0.1:8080
```

```sh
curl -s http://127.0.0.1:8080/payments -H 'Idempotency-Key: order-17' --json '{"amount":25}'
```

```json
{"id":"pay_bf67a4dd437696dd","amount":25,"created_at":"2026-12-26T16:32:44Z","links":[{"href":"http://127.0.0.1:8080/payments/pay_bf67a4dd437696dd"}]}
```

The digits of the id depend on your HAR file. Send `order-17` again and the id stays the same; `order-18` gets another
one.

## Fields

- A name is the path of a field that the recorded response has: `id`, `order.total`, `data[0].id`. `[0]` is the first
  element of a list. Write a name with a dot in quotes: `["a.b"].c`.
- Only the value of the field changes. All other bytes of the response stay as recorded.
- The result is a text, a number, `true`, `false` or a time. A list or an object cannot be computed.
- The headers `ETag`, `Digest`, `Content-MD5`, `Content-Digest` and `Repr-Digest` are left out, because they describe
  the recorded bytes. Other headers, such as `Location`, stay as recorded.
- The `id` of a JSON-RPC response cannot be computed: it already
  [repeats the `id` of the request](/concepts/matching#json-rpc).

## Expressions

An expression can use everything that a [condition](/guides/testing/conditions#what-a-condition-can-use) can, and also:

| Value | Result |
| --- | --- |
| `now` | The time of the request in UTC. `int(now)` gives seconds since 1970 |
| `baseUrl` | The address of the mock, without a slash at the end; `mock serve --base-url` sets another one. In `replay` without `--upstream`, the address of the recorded server |
| `stableId(text)` | 16 hex digits, the same for the same text and HAR file. Not a secret: do not use it as a password |
| `string(value)`, `size(value)` | The value as a text; the length of a text or a list |
| `+`, `-`, `*` | Arithmetic; `+` also joins texts |
| `a ? b : c` | `request.json.amount > 1000 ? 'review' : 'paid'` |

Expressions see the request as the client sent it. A computed field can therefore repeat a password or a token from the
request.

## When an expression fails

The command does not start when an expression is wrong, when the response is not JSON or does not have the field, or when
one field is inside another.

When an expression fails for one request, the answer is `500` and names the entry and the field. The recorded value is
never sent instead:

```json
{"code":"dynamic_response_failed","message":"The field \"id\" of the response of entry 0 could not be computed (set): the expression failed: no such key: idempotency-key"}
```

For a field of the body that can be missing, give another value: `has(request.json.note) ? request.json.note : 'none'`.
This is not possible for a header with a dash in its name: the client has to send it.

## Keep the rules in a template

Store the recording with its rules once, in the web app, through [MCP](/integrations/mcp) or with the API.
`$MOCKLET_TOKEN` is your [API token](/guides/teams/service-tokens):

```sh
curl https://api.mocklet.io/api/v1/templates/file -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -F name=payments -F file=@payments.har -F 'matching_rules=<rules.json;type=application/json'
```

Then start it on any machine where the [CLI has a token](/integrations/cli):

```sh
mocklet mock serve --template <template-id>
```

For a self-hosted server, use its address in the `curl` command, and
[set it up in the CLI](/integrations/cli#self-hosted-servers). Otherwise the CLI looks for the template in Mocklet Cloud.

The command downloads the current [revision](/concepts/templates#revisions) at the start. The latency setting of the
template does not apply here; use `--latency-emulation`.

In the web app and the extension, such a template has **Copy command** in place of **Spawn Mock**, and it cannot be
shared. The API answers `400` with the code `local_only_rules` to every attempt to start it in the cloud.

::: warning Templates of other people
Expressions cannot open connections, read files or run commands. But they can put parts of your request, such as a
token, into the response, also into a link to another server. Use test credentials with a template that you do not trust.
:::

## Limits

- An entry has at most 20 computed fields, and an expression at most 1024 bytes.
- A computed text has at most 4 KiB. A longer text from the request gives `500`, and so does a field of a request body
  above 1 MiB.
- All expressions of one request have one second.
- CLI v0.17.0 to v0.21.0 and self-hosted servers from 1.4.0 to 1.6.0 refuse the rule. Earlier ones ignore it and send
  the recorded values.
- An extension older than 0.17.0 removes the rule when you save the matching rules of a template with it.
