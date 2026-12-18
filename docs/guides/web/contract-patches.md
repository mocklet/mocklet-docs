---
title: "Contract patches"
description: "Keep a shared OpenAPI contract in a workspace, propose changes from recorded traffic, review breaking changes and apply accepted patches in the web app."
type: guide
prerequisites: [/concepts/drift]
related: [/guides/testing/drift-ci, /guides/web/export, /concepts/workspaces]
---

# Contract patches

A [contract](/concepts/drift#contracts) is the OpenAPI document a team agrees on. When the API starts
returning something the contract does not describe, a contract patch proposes the change from one
recorded request, shows whether it would break clients, and lets a reviewer accept or reject it. This
guide walks through it in the web app with a small example.

You need a [workspace](/concepts/workspaces): contracts are not available in **Personal**. Owners and
editors can import, review and apply; viewers can only read.

Download the two example files:

- [coffee-shop-openapi.yaml](https://docs.mocklet.io/examples/coffee-shop-openapi.yaml), a contract
  with one operation, `GET /products`;
- [products-with-roast.har](https://docs.mocklet.io/examples/products-with-roast.har), one recorded
  `GET /products?page=1` whose products have a new field, `roast`.

## 1. Import a starting contract

Select the workspace in the switcher at the top and open **Contracts**.

Under **1. Import a starting contract**, enter a **Name** such as `Coffee shop catalog`, choose the
**Contract file** and choose **Import contract**. Mocklet detects the format: OpenAPI in YAML or JSON,
or a Postman collection, which is converted to OpenAPI. If detection picks the wrong one, set it under
**Advanced: Override format**.

No contract yet? Export the OpenAPI document of a template and start from that; see
[Export to HAR, Postman, OpenAPI](/guides/web/export).

## 2. Choose the current contract

**2. Choose the current contract** lists the contracts of the workspace with their version, for example
`Coffee shop catalog · v1`. Below it, **Current normalized OpenAPI** shows the document as Mocklet
stores it, with keys sorted and indentation made uniform.

## 3. Propose a patch from traffic

A proposal is made from a HAR with exactly one entry: the request whose behaviour you want in the
contract. Choose the file under **3. Propose a patch from traffic** and choose **Propose patch**.

To cut one entry out of a larger recording, use [jq](https://jqlang.org/):

```sh
jq '.log.entries |= [.[] | select(.request.method == "GET" and (.request.url | endswith("/products?page=1")))][:1]' \
  recording.har > one-entry.har
```

The page asks for a redacted HAR. Mocklet also [redacts](/concepts/redaction) the HAR before it
infers anything, so secrets never reach the contract. Nothing in the contract changes until a
patch is applied.

## 4. Review the patch

![A proposed patch with one breaking change, the unified diff and one pending change](/screenshots/web/contract-review.png)

**4. Review and apply** shows:

- a badge, **NON-BREAKING PATCH** or **BREAKING CHANGES DETECTED**;
- the patch status line: base version, `draft`, `reviewed`, `applied` or `stale`, and how many
  changes are accepted, rejected and pending;
- **Breaking-change analysis**: each rule that fired, using the same rules as
  [oasdiff](https://github.com/oasdiff/oasdiff);
- **Unified diff** between the current contract and the proposal;
- **Stable changes**: each change with its operation and location, such as
  `REPLACE /paths/~1products/get`, and **Accept change** / **Reject change**.

Read the diff, not only the badge. The proposal describes the operation as that one response shows
it, and replaces the whole operation in the contract. In the example it:

- adds `roast` as a nullable string, which is what you wanted;
- adds an example, an `operationId` and a tag;
- replaces the hand-written summary and description with generated ones, such as `GET /products`
  and `OK`;
- drops `required: [items]`, because one response cannot prove a field is required. This is the
  breaking change the analysis reports: `response-property-became-optional`.

A request to a path the contract does not have yet is proposed as `ADD`. Such a patch is usually
non-breaking. The path is taken literally from the request: a recorded `/products/1` is added as
`/products/1`, not as `/products/{id}`.

## 5. Accept and apply

Choose **Accept change** or **Reject change** for each change. When every change has a decision, the
patch is `reviewed`. **Apply accepted changes** is available once at least one change is accepted; it
writes the accepted changes as the next version of the contract, for example `v2`.

If someone applies another patch to the contract first, your patch becomes `stale` and cannot be
applied. Propose it again against the new version. **Refresh patch** loads the latest state of the
patch you are looking at.

::: tip Keep hand-written parts
When a proposal would replace documentation you care about, reject it, add the new field to your
contract file by hand, and import or review that change in the repository where the contract lives.
Use proposals for what they are good at: noticing that the API changed and showing exactly how.
:::

## Check contracts in CI

To notice API changes without anyone recording by hand, run
[drift checks in CI](/guides/testing/drift-ci): they compare live responses with a recording on a
schedule and fail the pipeline when the API changes. Then propose the change to the contract here.
