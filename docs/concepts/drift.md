---
title: "Contracts and drift"
description: "How Mocklet notices that a real API no longer answers like its recording, and how contracts track API changes."
type: concept
prerequisites: [/concepts/templates]
related: [/concepts/contracts, /guides/testing/drift-ci, /guides/web/contract-proposals, /guides/migrate/optic]
---

# Contracts and drift

A mock answers the way the API answered on the day you recorded it. The real API keeps changing. Drift
is the difference between the two. If nobody notices it, your tests pass against a mock while the
product fails against the real API.

Mocklet has two tools for this:

- **Drift checks** compare a live response with the recording and fail when the shape differs.
- **[Contracts](/concepts/contracts)** keep the OpenAPI description that people agreed on, and can be updated from
  recorded traffic.

## Drift checks

`mocklet drift check` takes a response body you just got from the real API and compares it with the
recorded responses of the same endpoint. The recording, called the baseline, is a local HAR file or the
current HAR of a [template](/concepts/templates).

From the baseline it infers a shape: which fields exist, their types, whether they can be `null`, the
format of strings. It then reports every place where the live response does not fit:

```sh
status=$(curl -s -o response.json -w '%{http_code}' https://api.example.test/users/1)
mocklet drift check --template 01hxyztemplateid \
  --method GET --url /users/1 --status "$status" --actual response.json
```

```text
- response.status: expected one of [200]
+ response.status: actual 500
- response.body.id: expected integer
+ response.body.id: actual string
- response.body.profile.email: expected string
+ response.body.profile.email: missing
```

Lines starting with `-` describe the baseline, lines with `+` the live response. The command exits with
`0` when there is no drift and `3` when there is, so a CI job fails on drift. See
[Drift checks in CI](/guides/testing/drift-ci) for a complete pipeline.

When drift is expected because the API really changed, record the endpoint again and upload a
new [template revision](/concepts/templates#revisions).

## Contracts

A [contract](/concepts/contracts) is an OpenAPI document with versions, proposals and approvals. When a drift check fails
because the API changed on purpose, one recorded request can propose the change:

1. You give Mocklet a [HAR](/concepts/glossary#har) with exactly one request. It is [redacted](/concepts/redaction) before
   anything is inferred or stored.
2. Mocklet infers the path, parameters and schemas, compares them with the current version and adds what is missing. The
   change is listed as `add` or `replace` of the endpoint at a [JSON pointer](https://www.rfc-editor.org/rfc/rfc6901), and as
   `breaking` or `non_breaking`. A changed type or a field that is gone is not taken from a recording: change it by hand.
3. People review the proposal. With enough approvals it becomes the next version.

The steps in the web app are in [Propose and approve changes](/guides/web/contract-proposals), and the rules for approvals in
[API contracts](/concepts/contracts#approvals).
