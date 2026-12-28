---
title: "Mocks from a contract"
description: "How a contract becomes a mock: which response it answers, the Prefer header, generated data, strict and lenient validation, and the 422 format."
type: reference
prerequisites: [/concepts/contracts]
related: [/reference/runtime, /reference/limits, /concepts/mocks]
---

# Mocks from a contract

A mock that is started from a [contract](/concepts/contracts) answers every operation of one version, or of the open
proposal. This page says what it answers and what it checks. In everything else it is an ordinary
[mock](/concepts/mocks): it has a lifetime, statistics and [fault rules](/guides/testing/network-faults).

## Start one

Choose **Spawn Mock** on the page of the contract, or:

::: code-group

```sh [CLI]
mocklet contract spawn 01hcontractid --version 3 --ttl-seconds 86400
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/contracts/01hcontractid/mocks" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"version": 3, "validation": "strict", "ttl_seconds": 86400}'
```

:::

| Field | Default | Meaning |
| --- | --- | --- |
| `version` | the current one | Version to start |
| `patch_id` | none | The open proposal to start instead of a version |
| `validation` | `strict` | `strict` or `lenient`, see [Validation](#validation) |
| `ttl_seconds` | 1 hour | [Lifetime](/concepts/mocks#lifetime) of the mock |

If you can read the contract, you can start a mock of it. The mock belongs to the workspace of the contract if you are a
member, and is your personal mock otherwise. It is a copy: a later version of the contract does not change it.

### Without an account

A **public** contract can also be started without an account:

- The mock runs for 5 minutes, whatever `ttl_seconds` says, and one IP address can have one at a time.
- The answer has a `run_token`. With it you can see the requests of the mock and stop it early, as with a mock from a
  [share link](/guides/web/share-template#see-what-your-mock-received).
- Attempts count together with those of share links.
- On a self-hosted server this is off until the administrator turns it on with `CONTRACT_ANON_SPAWN_ENABLED`.

## Addresses

`base_url` takes the place of the whole server URL of the document, its path included. With
`servers: [{url: https://api.example.com/v1}]`, the mock answers `https://<mock-id>.mocklet.io/orders`, not
`/v1/orders`. A path that the contract does not have gets `404 endpoint_not_found`, as in any mock.

## Which response it answers

- Without a `Prefer` header: the lowest `2xx` status of the operation, or its lowest status if it has no `2xx`.
- With `Prefer: code=404`, written exactly so: that status, if the operation has it. Any other value gets the usual
  answer.
- A range such as `4XX` answers with its first status (`400`). `default` answers with `500`, or with `200` when it is the
  only response.
- An operation without responses answers `200` without a body.

```sh
curl https://abc123.mocklet.io/orders/7 -H "Prefer: code=404"
```

The body is the example of the response in the document. Without an example it is made up from the schema: the same
schema always gives the same data, so tests can rely on it. Data for a `pattern` is a best effort; give an example where
the exact text matters.

## Validation

The mock compares every request to an operation of the contract with its parameters and its body.

- **Strict**, the default: a request that differs from the contract gets `422` with the differences, whatever `Prefer`
  says.
- **Lenient**: it gets the usual answer.

Both count the differences in the statistics of the mock. The web app shows them in the table **Contract violations**. In
the answer of `GET /mocks/{mock_id}/stats` they are in `contract`: `requests_with_violations` counts the requests, and
`violations_top` has the ten most frequent differences. Values are never stored, and a field that the contract does not
have appears as `*`.

```http
HTTP/2 422
content-type: application/json
x-mocklet-contract-violation: true

{
  "error": "contract_violation",
  "violations": [
    {"at": "body.amount", "problem": "type", "expected": "integer", "got": "string"},
    {"at": "body.currency", "problem": "required"}
  ]
}
```

The header tells this answer from a `422` that the contract itself describes.

| Field | Meaning |
| --- | --- |
| `at` | `path.<name>`, `query.<name>`, `header.<name>`, or `body` with the path of a field, such as `body.items[0].amount` |
| `problem` | `required`: missing. `type`: another type. `value`: breaks a rule such as `enum`, `format` or `minimum`. `unexpected`: a field that the schema does not allow. `content_type`: the contract has no such type for the body |
| `expected` | What the contract asks for, for people. The wording can change |
| `got` | For `type`, the type that came; for `content_type`, the content type that came. Otherwise the field is absent. Never the value |

A body that is not valid JSON is reported as `type` at `body`, with `expected` set to `JSON`. The answer has at most 20
differences: path, query and headers first, then the body.

### What is not checked

Mocklet refuses a request only when it is sure. These never cause a violation:

- credentials and cookies, and query parameters and headers that the contract does not have;
- the body of an operation without `requestBody`;
- a missing `readOnly` field in a request;
- the value of a parameter that is an object, or whose style is `label` or `matrix`: at most its presence is checked;
- the fields of bodies that are not JSON: only their content type is compared;
- a `format` other than `date`, `date-time`, `time`, `email`, `uuid`, `uri`, `ipv4`, `ipv6` and `hostname`;
- `unevaluatedProperties`, `$dynamicRef`, references to other files, and patterns with lookahead.

Of a very large body, or one with very large schemas, only a part is compared. A lenient mock does not compare requests to an
operation whose schemas are over the [limit](/reference/limits#contracts); a strict mock of such a contract does not start.

In OpenAPI 3.0, `nullable: true` allows `null`. OpenAPI 3.1 has no `nullable`: write `type: [string, "null"]`.

A JSON body needs a `Content-Type` that the contract has. A client that sends JSON without that header gets
`content_type` from a strict mock.

### Where validation works

Only in Mocklet Cloud and on a self-hosted server from version 1.7.0. A
[hybrid runner](/self-hosting/hybrid-runner), also from version 1.7.0, serves such a mock too, but always as a lenient
one and without counting differences.

## Errors when starting

| Status | `code` | When |
| --- | --- | --- |
| `400` | `bad_request` | `version` together with `patch_id`, an unknown field, or a value out of range |
| `401` | `unauthorized` | You are not signed in, and the contract is not public or does not exist |
| `404` | | The contract, the version or the proposal does not exist, or you cannot read the contract |
| `409` | `patch_not_open` | The proposal is no longer open |
| `422` | `contract_not_mockable` | The contract has no operations, or is beyond the [limits](/reference/limits#contracts). For a strict mock also when the schemas of an operation are too large to compare requests with them; a lenient one starts |
| `403` | `anonymous_mocks_disabled` | You are not signed in, and the server does not allow mocks without an account |
| `429` | `anonymous_mock_running`, `contract_mocks_busy`, `too_many_requests` | You are not signed in, and a mock from your address is still running, the contract has its maximum of such mocks, or there were too many attempts. `Retry-After` says when to try again |
| `429` | `too_many_requests` | Also with an account: the server is busy with other large documents |
