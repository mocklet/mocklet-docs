---
title: "Contracts and drift"
description: "How Mocklet notices that a real API no longer answers like its recording, and how contracts track API changes."
type: concept
prerequisites: [/concepts/templates]
related: [/guides/testing/drift-ci, /guides/web/contract-patches, /guides/migrate/optic]
---

# Contracts and drift

A mock answers the way the API answered on the day you recorded it. The real API keeps changing. Drift
is the difference between the two. If nobody notices it, your tests pass against a mock while the
product fails against the real API.

Mocklet has two tools for this:

- **Drift checks** compare a live response with the recording and fail when the shape differs.
- **Contracts** keep a reviewed OpenAPI description of an API in a [workspace](/concepts/workspaces) and
  update it from recorded traffic, one reviewed change at a time.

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

A contract is an OpenAPI 3 document owned by a workspace. You import it from OpenAPI (YAML or JSON) or
from a Postman collection, and Mocklet stores it as normalized OpenAPI YAML. Each change produces a new
version; old versions never change.

```mermaid
flowchart LR
    v1["Contract v1"] --> p["Patch proposal<br/>from one recorded request"]
    p --> r["Review<br/>accept or reject each change"]
    r --> a["Apply"] --> v2["Contract v2"]
```

### Patches

A patch proposes changes to the contract. You create it from a HAR with exactly one request, or from
an OpenAPI document. From a HAR, Mocklet infers the path, parameters, request schema and response
schema, compares them with the current version and lists:

- each change as `add`, `replace` or `remove` at a [JSON pointer](https://www.rfc-editor.org/rfc/rfc6901) in the document, with the before and
  after fragments;
- whether the result is `breaking` or `non_breaking`, using the same rules as
  [oasdiff](https://github.com/oasdiff/oasdiff), with each rule that fired.

The HAR is always [redacted](/concepts/redaction) before anything is inferred or stored.

### Review and apply

Owners and editors accept or reject each change separately. A patch is `reviewed` when every change has
a decision. Applying it writes the accepted changes as the next version. At least one change must be
accepted.

A patch is made against a specific version. If the contract moves on first (another patch was applied),
the patch becomes `stale` and has to be proposed again. This keeps two reviewers from overwriting each
other's work.

| Patch status | Meaning |
| --- | --- |
| `draft` | Proposed, some changes have no decision yet |
| `reviewed` | Every change is accepted or rejected |
| `applied` | Written as a new contract version |
| `stale` | The contract changed before this patch was applied |

All workspace members can read contracts and patches. Viewers cannot change them. Contracts exist only
in workspaces, not in personal accounts. The web app walkthrough is in
[Contract patches](/guides/web/contract-patches).
