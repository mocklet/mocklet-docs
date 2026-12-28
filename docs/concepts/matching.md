---
title: "Request matching"
description: "How the runtime decides which recorded response answers a request, and how to ignore volatile fields."
type: concept
prerequisites: [/concepts/mocks]
related: [/concepts/sequences, /guides/testing/state, /guides/testing/conditions, /guides/web/stats, /reference/runtime]
---

# Request matching

When a request reaches a [mock](/concepts/mocks), the runtime looks for a recorded request that is
the same in the parts that matter. This page explains which parts matter, how to make Mocklet ignore
fields that change on every call, and how to read a miss.

## The request key

The runtime reduces every request, recorded or live, to a request key. Two requests match when their
keys are equal. The key is built from:

| Part | How it is used |
| --- | --- |
| Method | Upper-cased: `get` and `GET` are the same |
| Path | Exactly as sent, for example `/api/users/42` |
| Query | Parameters sorted by name, then by value, so their order does not matter. Recorded entries use the HAR `queryString`; see [below](#url-and-querystring) |
| `Authorization` | Only whether the header is present. Its value is not compared |
| Body | Up to 10 MB, [decoded](#compressed-bodies) when the request is compressed. JSON is compared [by its meaning](#json-bodies), any other body byte for byte. An empty body counts as no body |

Everything else is left out: the host, the scheme, cookies and all other headers. So a recording made
against `https://staging.example.com` matches requests sent to the mock's own host, and a new session
cookie does not cause a miss.

### JSON bodies {#json-bodies}

JSON is compared by what it means, not by how it is written. These are the same:

- white space: `{"a":1}` and `{ "a": 1 }`;
- the order of names: `{"a":1,"b":2}` and `{"b":2,"a":1}`;
- the spelling of numbers and strings: `1.50` and `1.5`, `"\u0061"` and `"a"`.

Every value counts, and so do types and the order of a list: `1` and `"1"` are different, `[1,2]` and `[2,1]` too.

A body with a JSON `Content-Type` is compared this way, and any other body that is a JSON object or list,
except forms and `multipart/*`. An entry with exactly the bytes of the request wins. When a recording holds the same data in
several spellings, these entries answer together, [in turn](/concepts/sequences) and in the order of the recording.
Up to 100 spellings of one body count.

To compare the bytes after all, for example because your API signs the body, set `exact_body` for the entry:

```json
{
  "ignore": {
    "0": { "exact_body": true }
  }
}
```

It cannot be combined with other rules about the body. In the web app it is **Compare the exact bytes of the JSON
body** on the [Match tab](/guides/web/endpoints#make-the-mock-ignore-volatile-fields).

A mock that was started before December 25, 2026 compares bytes until you create it again. Local mocks need CLI
v0.19.0 or later. A self-hosted server or [hybrid runner](/self-hosting/hybrid-runner) up to 1.3.0 compares bytes.

### Compressed bodies {#compressed-bodies}

A request body with a `Content-Encoding` of `gzip`, `deflate`, `br`, `zstd` or `snappy` (block or framed), or
up to three of them in a row, is decoded before anything reads it: matching, ignore rules,
[redaction](/concepts/redaction) and the `body_parameters` of [fault rules](/guides/testing/network-faults). So a
recording that holds the readable body matches whatever the client's compression makes of it. When the decoded
body matches nothing, the bytes are compared as sent, for recordings that hold the compressed body.

As with any body, only the first 10 MiB of the decoded body are compared. A body that grows to more than 100
times its compressed size (256 KiB are always allowed), that is broken, or that uses another encoding is
compared only as sent, and its miss reads `body_undecodable`.

The CLI decodes request bodies in `mocklet mock serve` and `mocklet replay` from v0.17.0. Self-hosted servers up
to 1.3.0 compare compressed bodies as sent. The **Match** tab of
the web app and the extension compares bodies as recorded.

### Large bodies

Mocks in the cloud share the memory of one server, so a mock limits what large bodies take:

- `413 request_too_complex`: the body has too many JSON values or form fields. Ordinary records fit up to
  10 MB. Send a body with an extreme number of values in smaller parts.
- `429 too_many_requests`: too many large or compressed bodies, or large responses, are handled at the same time. Try again after the
  time in `Retry-After`, or send fewer at once.

Small requests to a mock are answered while large ones wait. These limits apply in Mocklet Cloud, not in the CLI.

## Ignore rules

Some fields change on every call: timestamps, nonces, request IDs, CSRF tokens. If they are part of the
key, a replayed request never matches. Ignore rules remove such fields from the key. They are set per
recorded request and can name:

- query parameters, by name (`query_parameters`);
- the whole query (`query: true`), see [Accept any query](#accept-any-query);
- headers, by name (`headers`; useful for `Authorization`, the only header in the key);
- top-level fields of a JSON object body or of a form body (`application/x-www-form-urlencoded`)
  (`body_parameters`);
- fields of a JSON body at any depth, also inside lists (`body_paths`), see [Nested JSON fields](#nested-json-fields);
- fields of a `multipart/form-data` body (`multipart_parameters`);
- the whole body (`body: true`), see [Accept any body](#accept-any-body).

When only a few fields select the response, name these instead (`match_on`), see
[Compare only chosen fields](#chosen-fields).

An entry can also answer more paths than its own (`path_pattern`), see [Path patterns](#path-patterns). It can wait until
another entry has answered (`after`), see [Mocks that keep state](/guides/testing/state), or answer only requests that
meet a condition such as `request.json.amount > 1000` (`when`), see
[Responses by condition](/guides/testing/conditions).

One rule changes the answer instead of the key: `set` computes fields of the recorded response, only in the CLI, see
[Computed response fields](/guides/testing/computed-fields).

When a rule names a body field, the body is parsed and normalized before hashing: JSON loses the
ignored top-level keys, form bodies (`application/x-www-form-urlencoded` and multipart) lose the ignored
fields and are written in a canonical order. Two requests that differ only in ignored fields then match.
For example, `body_parameters: ["nonce"]` makes `amount=10&nonce=81723` and `nonce=99102&amount=10`
match.

A body counts as JSON when it parses as a JSON object, whatever its `Content-Type` (`text/plain`, none,
or a wrong one), unless the type is a form or `multipart/*`. Many RPC clients post JSON as `text/plain`;
their `body_parameters` rules apply all the same. A body that is not a JSON object or a form (a JSON
array, plain text) has no top-level fields: the rules are skipped, the whole body is compared, and a miss
reads `body_rules_skipped`. For a JSON array, use `body_paths`.

Rules are sent as `matching_rules`, a map from the index of the entry in the HAR (starting at 0) to the
fields to ignore:

```json
{
  "ignore": {
    "0": { "query_parameters": ["_ts"] },
    "3": { "body_parameters": ["nonce", "requested_at"], "headers": ["Authorization"] }
  }
}
```

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [CLI]
mocklet mock create checkout.har --ttl-seconds 3600 --matching-rules-file rules.json
```

```sh [curl + jq]
jq -n --slurpfile har checkout.har --slurpfile rules rules.json \
  '{har: $har[0], matching_rules: $rules[0]}' |
curl -X POST "https://api.mocklet.io/api/v1/mocks?ttl_seconds=3600" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @-
```

:::

An unknown field is refused with `400` and its name, so a typo cannot leave a rule without effect.

In the web app you choose ignored fields per endpoint when you
[choose endpoints and hosts](/guides/web/endpoints). [Templates](/concepts/templates) store the rules
with each revision.

### Nested JSON fields {#nested-json-fields}

`body_paths` names fields of a JSON body wherever they are. An alert webhook sends a list with new times and ids on
every call:

```json
{ "status": "firing", "alerts": [{ "name": "DiskFull", "startsAt": "2026-12-25T08:00:00Z", "labels": { "id": 81 } }] }
```

This rule keeps the rest of the body in the comparison:

```json
{
  "ignore": {
    "0": { "body_paths": ["alerts[].startsAt", "alerts[].labels.id"] }
  }
}
```

- `.` goes into an object, `[]` into every element of a list. A body that is a list itself starts with `[]`: `[].id`.
- A path ends with the name of a field, which is left out with everything in it. There are no indexes and no `*`.
- Names are case-sensitive, unlike those in `body_parameters`.
- A name with a special character such as a dot or a space is written as a JSON string in brackets:
  `labels["app.kubernetes.io/name"]`.
- A field that a body does not have is no problem.
- An entry can have up to 32 paths of at most 16 steps. A path that is not valid is refused with `400`.

In the web app, fill in **Ignored JSON fields** on the [Match tab](/guides/web/endpoints#make-the-mock-ignore-volatile-fields).
Local mocks need CLI v0.19.0 or later. A [hybrid runner](/self-hosting/hybrid-runner) up to 1.3.0 refuses a mock
with this rule and does not serve it: update the runner. A self-hosted server up to 1.3.0 ignores the rule.

### Compare only chosen fields {#chosen-fields}

Sometimes a few fields decide about the response, and the rest of the request is different on every call.
`match_on` names the fields that count. Everything else in the query and the body is left out:

```json
{
  "ignore": {
    "0": { "match_on": ["json.order.customer.country", "query.page"] },
    "1": { "match_on": ["json.order.customer.country", "query.page"] }
  }
}
```

If entry 0 was recorded with the country `DE` and entry 1 with `FR`, both with `?page=1`, then any order from
France with `?page=1` gets the response of entry 1, whatever else it contains.

| Field | What is compared |
| --- | --- |
| `json.<path>` | A field of a JSON body, by [its meaning](#json-bodies). The path is written as in [`body_paths`](#nested-json-fields), but without `[]`: `json.order.total`, `json.labels["a.b"]`. The value can be an object or a list, which is compared as a whole |
| `query.<name>` | All values of a query parameter, in any order |
| `form.<name>` | All values of a field of an `application/x-www-form-urlencoded` body, in any order |

- Names are case-sensitive. The name after `query.` or `form.` is taken as it is: `query.filter[a.b]`.
- An entry can have 1 to 16 fields. The recorded request must have all of them, otherwise the rule is refused with `400`.
- A request that lacks one of the fields does not match the entry. `null` is a value.
- The method, the path and `Authorization` still have to match.
- `match_on` can stand with `headers` and `path_pattern`, but not with the other rules about the query or the
  body.
- [Redaction](/concepts/redaction) replaces values such as passwords, tokens and postal addresses with
  `[REDACTED]`, so they cannot tell entries apart. A rule that names such a field is refused with `400`: name another
  field, or create the mock without redaction.

The [OpenAPI and Postman exports](/guides/web/templates) leave the query of such an entry out, so a request made from
them can miss when `query.` fields are compared.

Entries that compare the whole body are tried first, then those with `match_on`, the ones with more fields before the
others (with as many fields, the one recorded first), and last those that [accept any body](#accept-any-body). Entries with the same fields and values answer
[in turn](/concepts/sequences).

In the web app, fill in **Compare only these fields** on the [Match tab](/guides/web/endpoints#make-the-mock-ignore-volatile-fields).
Local mocks need CLI v0.20.0 or later. A [hybrid runner](/self-hosting/hybrid-runner) up to 1.4.0 refuses a mock
with this rule and does not serve it: update the runner. A self-hosted server 1.4.0 refuses the rule, earlier ones
ignore it.

### Accept any body {#accept-any-body}

A webhook receiver or a log collector gives the same answer whatever it is sent. `"body": true` leaves the
request body out of the key, whatever its type, so one recorded request answers all of them, also a request
without a body:

```json
{
  "ignore": {
    "0": { "body": true }
  }
}
```

Such an entry is tried last: entries of the same method and path that compare the body win. The query and
`Authorization` still have to match. Several entries with `body: true` on one path answer
[in turn](/concepts/sequences).

In the web app, turn on **Accept any body** on the [Match tab](/guides/web/endpoints#make-the-mock-ignore-volatile-fields). Local mocks need CLI
v0.17.0 or later. A [hybrid runner](/self-hosting/hybrid-runner) up to 1.3.0 refuses a mock with this rule and
does not serve it: update the runner. A self-hosted server up to 1.3.0 ignores the rule and compares the body.

### Accept any query {#accept-any-query}

`"query": true` leaves the whole query out of the key, so one recorded request answers any query, also none:

```json
{
  "ignore": {
    "0": { "query": true }
  }
}
```

Entries of the same path that compare the query are tried first, so a recorded `?page=2` still gets its own answer. The
method, path, body and `Authorization` still have to match. For any query and any body, set `body: true` too.
`query: true` cannot stand with `match_on` (`400`), and `query_parameters` do nothing next to it.

The [Match tab](/guides/web/endpoints#make-the-mock-ignore-volatile-fields) of the web app shows the rule. It has no
switch for it: set `"anyQuery": true` in the **JSON** view. Extension versions up to 0.17.0 remove the rule when they
save the matching rules of a template. Local mocks need CLI v0.23.0 or later. A [hybrid
runner](/self-hosting/hybrid-runner) up to 1.6.1 refuses a mock with this rule and does not serve it: update the
runner. Self-hosted servers have the rule from 1.7.0.

### Path patterns {#path-patterns}

A path can contain a value that changes on every run, such as the id of a new order. `path_pattern` lets one
recorded request answer all of these paths:

```json
{
  "ignore": {
    "2": { "path_pattern": "/orders/*/items" }
  }
}
```

- `*` stands for any characters except `/`, also none. `/orders/*` matches `/orders/17` and `/orders/`, but not
  `/orders/17/items`. All other characters stand for themselves.
- Write the pattern with decoded characters: `/my files/*`, not `/my%20files/*`. A `%2F` in a request path counts
  as `/`.
- The pattern starts with `/`, has 1 to 16 `*` and at most 2,048 bytes, and matches the recorded path of its entry. Otherwise the request
  is refused with `400`. `matching_rules` can have up to 100 different patterns.

Entries with exactly the path of the request win. Then the patterns are tried, the one with the most other
characters first: `/orders/new-*` before `/orders/*`. The method, query, body and `Authorization` still have to
match. Entries with the same pattern that agree in all of these answer [in turn](/concepts/sequences), whatever
their recorded paths are.

The response is sent as recorded: the id of the recorded order stays in the body.

[Browser replay](/guides/extension/replay) in extension versions up to 0.13.1 compares only the part before the first
`*`. A pattern such as `/*/comments` for `POST` then blocks other `POST` requests to the same site.

In the web app, fill in **Path pattern** on the [Match tab](/guides/web/endpoints#make-the-mock-ignore-volatile-fields).
Local mocks need CLI v0.18.0 or later. A [hybrid runner](/self-hosting/hybrid-runner) up to 1.3.0 refuses a mock
with a pattern and does not serve it: update the runner. A self-hosted server up to 1.3.0 ignores the pattern and
compares the recorded path.

## JSON-RPC

JSON-RPC clients send every call to one URL, usually `POST /`, and put the method in the body. The body
hash keeps the calls apart, so each recorded call answers its own request. Two things differ between a
recording and a later run:

- **The request `id`.** Clients number their calls, so the ids of a new run rarely equal the recorded
  ones and change the body. Ignore `id` in every JSON-RPC entry:
  `{"ignore": {"0": {"body_parameters": ["id"]}, "1": {"body_parameters": ["id"]}}}`. Add other fields
  that change per call, such as nonces, the same way.
- **The response `id`.** When a matched request is a single JSON-RPC 2.0 request (`jsonrpc`, `method`
  and `id`) and the recorded response is a single JSON-RPC 2.0 response, the mock puts the live
  request's `id` into the response, as a real server would. Nothing else in the response changes.
  Notifications and batches (arrays) are served as recorded, with the recorded ids. To match a batch whose ids
  change, use `body_paths: ["[].id"]`; `body_parameters` does not reach into an array.

Local replay with the [CLI](/integrations/cli) (`mocklet mock serve`, `mocklet replay`, CLI v0.13.0 or
later) echoes the id the same way, except for ids longer than 1 KiB.

## URL and queryString {#url-and-querystring}

A HAR entry stores the query twice: in `request.url` and in `request.queryString`. When
`queryString` is not empty, Mocklet matches on it; only an empty `queryString` falls back to the query
in the URL. If you edit a HAR by hand and change only the URL, the mock keeps answering the old query.
Validation and mock creation warn when a non-empty `queryString` and the URL disagree, for example
`entries[3]: request.queryString (a=1) does not match the query in request.url (a=2); matching uses request.queryString`.
The warnings are in `warnings` of the create response and of `POST /api/v1/har/validate`.

## Redacted mocks

If a mock was created with [secret redaction](/concepts/redaction), the runtime redacts the query and
body of each live request the same way before it builds the key. A recorded `"password": "[REDACTED]"`
then matches any password, so fields with secrets never cause a miss.

## When a request misses

A request with no matching key gets `404 endpoint_not_found`. The mock stores it, up to 500 per mock,
with the reason and the difference from the closest recorded request:

| Reason | Meaning |
| --- | --- |
| `endpoint_not_found` | No recorded request has this path |
| `method_mismatch` | The path was recorded, but with another method |
| `query_missing_params` | The request lacks query parameters that were recorded |
| `query_extra_params` | The request has query parameters that were not recorded |
| `query_value_mismatch` | Same parameter names, different values |
| `header_mismatch` | `Authorization` is present in one and absent in the other |
| `body_json_diff` | Top-level JSON body fields differ |
| `body_format_only` | The JSON means the same, but its bytes differ, and the entry has `exact_body` or the mock was started before December 25, 2026 |
| `body_rules_skipped` | The recorded entry has `body_parameters` rules, but the request body is not a JSON object or a form, or it has `body_paths` rules and the body is not JSON. The rules could not apply, and the whole body differs |
| `after_not_reached` | The request matches, but the recorded entry answers only [after another one](/guides/testing/state), which has not answered yet in this session |
| `when_false` | The request matches, but the [condition](/guides/testing/conditions) of the recorded entry is not true for it |
| `match_on_mismatch` | The recorded entry has [`match_on`](#chosen-fields), and a field that it names is missing or has another value |
| `body_undecodable` | The request body has a `Content-Encoding` that could not be [undone](#compressed-bodies), and its bytes as sent match nothing |
| `body_hash_mismatch` | The bodies differ and cannot be compared field by field. A body over 512 KiB (decoded), sent or recorded, or one with very many values, is not compared field by field |

The usual fix for `query_value_mismatch` and `body_json_diff` on a volatile field is an ignore rule.
For `body_format_only`, remove `exact_body` from the entry, or create an older mock again. The stats also give
[hints](/guides/web/stats#hints) for the two most common surprises: an `Authorization` header present on
one side only, and skipped body rules. See [Stats and unmatched requests](/guides/web/stats) to find
these misses.
