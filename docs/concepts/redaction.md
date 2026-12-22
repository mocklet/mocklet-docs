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

Redaction is a safety net, not a guarantee. It finds secrets by field names, so a secret in a field
with an ordinary name stays. The safest HAR is one recorded with a test account and test data. See
[Recording a good HAR](/get-started/recording-har).

## What is replaced

| Where | What |
| --- | --- |
| Headers | `Authorization` and `Proxy-Authorization` (a `Bearer` or `Basic` scheme is kept: `Bearer [REDACTED]`), `Cookie`, `Set-Cookie`, and any header with a sensitive name |
| Cookies | Every cookie value, in requests and responses |
| Query string | Values of parameters with a sensitive name |
| Form fields | Values of fields with a sensitive name |
| JSON bodies | Values of keys with a sensitive name, at any depth, in requests and responses |

Only bodies with a JSON content type (`application/json` or a `+json` type) are searched. HTML, XML and
plain text bodies are stored as recorded.

### Sensitive names

Names are compared after dropping everything except letters and digits and lower-casing them, so
`X-Api-Key`, `api_key` and `apiKey` are the same name.

- **Exact names:** `accesstoken`, `address`, `apikey`, `clientsecret`, `credential`, `csrf`, `email`,
  `emailaddress`, `firstname`, `fullname`, `idtoken`, `key`, `lastname`, `password`, `passwd`, `phone`,
  `phonenumber`, `pwd`, `refreshtoken`, `secret`, `sessionid`, `socialsecuritynumber`, `ssn`, `token`,
  `xsrf`.
- **Any name containing:** `password`, `secret`, `token`, `apikey`, `credential` or `sessionid`.

For example, `{"user": {"email": "ann@example.com", "plan": "pro"}}` is stored as
`{"user": {"email": "[REDACTED]", "plan": "pro"}}`.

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
- HARs used to propose [contract patches](/concepts/drift#contracts).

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
whether a request matches.

`Authorization` needs nothing extra: matching only checks whether the header is present.

## Misses and stats

Stored [unmatched requests](/guides/web/stats) mask credentials in headers whatever the mock's setting:
`Authorization` keeps its scheme and the first 4 and last 3 characters, for example `Bearer eyJh…Q2s`,
and cookie values are masked.
