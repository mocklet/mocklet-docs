---
title: "Secret redaction"
description: "What Mocklet replaces with [REDACTED] before storing a HAR, when it does so, and how redacted mocks still match."
type: concept
prerequisites: [/concepts/how-it-works]
related: [/help/security, /get-started/recording-har, /concepts/matching]
---

# Secret redaction

A HAR records everything your browser sent and received: tokens, cookies, passwords, email addresses.
Mock URLs are public, so Mocklet can replace such values with the placeholder `[REDACTED]` before it
stores the HAR.

Redaction is a safety net, not a guarantee. It finds secrets mostly by field names, so a secret that
appears only in a field with an ordinary name stays. The safest HAR is one recorded with a test account and test data. See
[Recording a good HAR](/get-started/recording-har).

## What is replaced

| Where | What |
| --- | --- |
| Headers | `Authorization` and `Proxy-Authorization` (a `Bearer` or `Basic` scheme is kept: `Bearer [REDACTED]`), `Cookie`, `Set-Cookie`, and any header with a sensitive name |
| Cookies | Every cookie value, in requests and responses |
| Query string | Values of parameters with a sensitive name |
| Form fields | Values of fields with a sensitive name |
| JSON bodies | String values of keys with a sensitive name, at any depth, in requests and responses |
| The same body | Further copies of a [replaced credential](#repeated-credentials), whatever the name |
| Anywhere | Values shaped like a [JSON Web Token](#json-web-tokens), whatever the name |
| Headers you name | Every header in [`redact_headers`](#more-headers) |

Only bodies with a JSON content type (`application/json` or a `+json` type) are searched by name. HTML,
XML and plain text bodies are stored as recorded, except for JSON Web Tokens in them.

### JSON values that are kept

In a JSON body only strings are replaced. A number, `true`, `false` or `null` under a sensitive name is
kept, so `"max_tokens": 256` stays a number and a client that reads it still works. An object or an
array under a sensitive name keeps its structure: every string in it, at any depth, is replaced, and its
keys, numbers, booleans and `null` are kept.

```json
{"token": {"value": "abc123", "expires_in": 3600}, "session_id": 42}
```

is stored as

```json
{"token": {"value": "[REDACTED]", "expires_in": 3600}, "session_id": 42}
```

### Sensitive names

Names are compared after dropping everything except letters and digits and lower-casing them, so
`X-Api-Key`, `api_key` and `apiKey` are the same name.

- **Exact names:** `accesstoken`, `address`, `apikey`, `clientsecret`, `credential`, `csrf`, `email`,
  `emailaddress`, `firstname`, `fullname`, `idtoken`, `key`, `lastname`, `password`, `passwd`, `phone`,
  `phonenumber`, `pwd`, `refreshtoken`, `secret`, `sessionid`, `socialsecuritynumber`, `ssn`, `token`,
  `xsrf`.
- **Any name containing:** `password`, `secret`, `token`, `apikey`, `credential` or `sessionid`.
- **Any name ending in:** `authorization`, `authorizationcode` or `authorizationheader`, such as
  `sdk_authorization`. `authorization_endpoint` and `authorization_status` are kept.

Some names are never sensitive:

- **CORS headers:** the standard `Access-Control-*` headers (`Access-Control-Allow-Credentials`,
  `Access-Control-Allow-Headers`, `Access-Control-Allow-Origin` and the others of the CORS standard)
  are kept, also as JSON keys or query names.
- **Token counts and prices:** names that count or price tokens of a language model keep a value that
  is a number or a duration (`256`, `0.00001`, `6m0s`). Such a name has `tokens` after a word like
  `max`, `total`, `prompt`, `completion`, `input`, `output`, `cached`, `remaining` or `limit`
  (`max_tokens`, `maxOutputTokens`, `x-ratelimit-remaining-tokens`, `totalTokenCount`), or after
  `ratelimit` and `reset` (`x-ratelimit-reset-tokens`), or reads `cost_per_token` or `price_per_token`. Any other value under such a name is replaced. The words
  must be separated: `maxtokens` is still sensitive, and so are `access_tokens`, `id_tokens`,
  `pageToken` and a bare `tokens`.

For example, `{"user": {"email": "ann@example.com", "plan": "pro"}}` is stored as
`{"user": {"email": "[REDACTED]", "plan": "pro"}}`.

### Names that depend on their neighbors {#neighbors}

Two names mean different things in different objects:

- **`key` next to `value`** is the name of an attribute, as in OpenTelemetry data, and is kept. The name it
  holds decides about `value`:

  ```json
  [{"key": "service.name", "value": "shop"}, {"key": "db.password", "value": "hunter2"}]
  ```

  is stored as

  ```json
  [{"key": "service.name", "value": "shop"}, {"key": "db.password", "value": "[REDACTED]"}]
  ```

  Any other `key` is replaced.
- **`code` and `code_verifier` next to `grant_type=authorization_code`** are the credentials of an OAuth
  token request and are replaced, in JSON and in forms. Any other `code` is kept.

### Repeated credentials {#repeated-credentials}

A server often repeats a credential under an ordinary name, for example in a message or a debug field.
When a value was replaced under the name of a credential, further copies of it in the same body are
replaced too, also inside longer text and in base64:

```json
{"api_key": "demo-key-12345", "message": "created demo-key-12345 for you"}
```

is stored as

```json
{"api_key": "[REDACTED]", "message": "created [REDACTED] for you"}
```

This covers values of 8 to 8,192 characters. It does not cover personal data (`email`, `phone`, `address`,
names), a bare `key` and the `value` of an [attribute](#neighbors): copies of them stay. A copy in another request, or in a body
that is not JSON or a form, stays.

### Public identifiers in responses

`address` and `token` are ambiguous: in a crypto API they hold wallet and contract addresses that a
client must get back intact. In **response** JSON bodies only, they keep values that are public
identifiers:

- `address`, and names that contain `token` and end in `address` (`token_address`), keep an on-chain
  address: `0x` and 40 hex digits, a bech32 or bech32m string with a valid checksum, a base58check
  address with a valid checksum, or a base58 32-byte public key (Solana). A postal or e-mail address,
  free text, a number or an object is still redacted.
- `token`, and names that contain both `token` and `contract`, keep only `0x` and 40 hex digits.

A name that also contains `password`, `secret`, `apikey`, `credential`, `session`, `csrf`, `access`,
`refresh`, `auth`, `bearer`, `jwt`, `private`, `mnemonic` or `seed` (among others) is always redacted, so
`access_token` and `reset_token` never pass. Requests keep the strict rules, because live requests are
redacted the same way before matching.

### JSON Web Tokens {#json-web-tokens}

A value shaped like a JSON Web Token (`eyJ…` followed by two or four more dot-separated segments) is a
credential whatever its name, for example in a custom header such as `X-Grafana-Id`. It is replaced in
every header, query value, form field and JSON string, in requests and responses. Only the token is
replaced; the rest of the value stays, so `Bearer eyJhbGciOi…` becomes `Bearer [REDACTED]`. The
[report](#what-was-replaced) lists it under the name of the header, parameter or key that held it.

### More headers {#more-headers}

Some APIs send credentials or personal data in headers with ordinary names, such as `X-Tenant` or
`X-User`. Name them in `redact_headers`, and request and response headers with those names get the
value `[REDACTED]` as well:

| Client | How |
| --- | --- |
| API, mock creation | Query parameter, comma-separated: `POST /api/v1/mocks?redact_headers=X-Tenant,X-User` |
| API, template creation and revision upload | A `redact_headers` form field (comma-separated) in a multipart upload, or a JSON array in a JSON body |
| MCP server | `redact_headers` (a list) on `mocklet_create_mock`, `mocklet_create_template` and `mocklet_upload_template_revision` |
| CLI | `mocklet record --redact-header X-Tenant` (repeatable or comma-separated; also on `record android` and `record recover`) |

Names are compared exactly, ignoring case and surrounding spaces: `X-Tenant` does not match
`X_Tenant`. The list applies to headers only, not to query parameters or body fields. It takes at most
50 names, each 1 to 256 characters of a valid header name. It needs redaction on: with
`redact_secrets=false` the API answers `400`. On the CLI, `--redact-header` turns `--redact-secrets` on.

The list is applied to the HAR of that one call and is not stored: a later
[entry patch](/concepts/templates#change-one-response) or revision upload does not apply it again, so
pass it with every upload.

## When it runs

| Client | Default |
| --- | --- |
| API, CLI and the other integrations | On. In the API, pass `redact_secrets=false` to keep the values |
| MCP server | On. The HAR tools take `redact_secrets: false` |
| Web app and browser extension | Off. Turn on **Settings → Privacy → Redact secrets before upload** |

With the web app setting on, the HAR is also redacted in your browser before it is uploaded. If a HAR
already contains `[REDACTED]`, the web app and the extension ask the server to redact it whatever the
setting, so that the placeholders and live values are treated alike.

`mocklet record` writes its local HAR file as recorded; add `--redact-secrets` to redact it too. See
[Record traffic from any app](/guides/cli/record#keep-secrets-out-of-the-file).

Some outputs are always redacted, whatever you chose:

- OpenAPI documents and Postman collections generated from a [template](/concepts/templates);
- HARs from which an [API contract](/concepts/contracts) is created or a
  [change of it](/guides/web/contract-proposals#propose-from-recorded-traffic) is proposed.

Each mock and template revision reports what happened as `secrets_redacted`.

## What was replaced {#what-was-replaced}

The call that stores a HAR with redaction on (mock creation, template creation, revision upload and
[entry patch](/concepts/templates#change-one-response)) returns `redaction_report`, so redaction is never
silent:

```json
"redaction_report": {
  "total": 3,
  "entries_affected": 2,
  "response_values": 1,
  "fields": [
    { "location": "request_header", "name": "Authorization", "count": 2 },
    { "location": "response_body", "name": "email", "count": 1 }
  ],
  "fields_truncated": false
}
```

`total` counts replaced values, `entries_affected` the HAR entries that changed, and `response_values`
the values replaced in responses, which are the ones a client of the mock will see as `[REDACTED]`.
`fields` lists them by location and name; `fields_truncated` is `true` when the list was cut. Values
that were already `[REDACTED]` are not counted. The report is not stored, and it is absent with
`redact_secrets=false`.

If a replaced response value breaks your client, record with test data and upload with
`redact_secrets=false`.

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [curl: keep values]
curl -X POST "https://api.mocklet.io/api/v1/mocks?ttl_seconds=3600&redact_secrets=false" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @test-account.har
```

:::

## How redacted mocks still match

A recorded body with `"password": "[REDACTED]"` would never equal a live request with a real password.
So for a mock with `secrets_redacted: true` the runtime redacts the query and body of each live request
the same way before [matching](/concepts/matching) it. Fields with sensitive names then never decide
whether a request matches. Mocks and templates stored under earlier rules keep matching: the runtime also
tries the rules of their time.

`Authorization` needs nothing extra: matching only checks whether the header is present.

## Misses and stats

Stored [unmatched requests](/guides/web/stats) mask credentials in headers whatever the mock's setting:
`Authorization` keeps its scheme and the first 4 and last 3 characters, for example `Bearer eyJh…Q2s`,
and cookie values are masked.
