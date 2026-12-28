---
title: "Propose and approve changes"
description: "Agree on the next version of an API contract: propose a change, see what breaks clients, approve, change the proposal, or withdraw it."
type: guide
prerequisites: [/guides/web/contracts-edit]
related: [/concepts/contracts, /guides/web/contracts-comments, /guides/testing/drift-ci]
---

# Propose and approve changes

A [contract](/concepts/contracts) that needs more than one approval changes only by agreement. This guide follows one change
from the proposal to the next version. How many approvals are needed is set in
[Share](/guides/web/contracts-share#set-how-many-approvals-a-version-needs).

## Propose

1. [Edit](/guides/web/contracts-edit) the contract.
2. Choose **Propose changes**, and say in a few words what changes.

Your proposal already has your own approval. The contract stays at its version, and everybody who opens it sees a line with
your name and **Review the proposal**. While a proposal is open, the agreed version cannot be edited: change the proposal, or
withdraw it.

## Review

**Review the proposal** opens the changed document. The tag at the top counts the approvals, for example
`Proposal for v7 · 1 of 2 approvals`.

- Changed endpoints and models are marked in the list on the left.
- In the page, each field that differs is marked as added, changed or removed.
- Endpoints that would break existing clients have the tag **breaking**, with the reason. This uses the rules of
  [oasdiff](https://github.com/oasdiff/oasdiff). A change that may break some clients has the tag **warning**. Neither
  blocks anything: people decide.

![A proposal in which total changed from integer to string and the field table was added](/screenshots/web/contract-proposal.webp)

Ask about a field with a [comment](/guides/web/contracts-comments), or try the change:
[**Spawn Mock**](/guides/web/contracts-spawn) starts a mock of the proposal.

## Approve

Choose **Approve v7**. The last approval that is needed makes the proposal the next version. Until then,
**Approved ✓** takes your approval back.

## Change the proposal

Edit the page of the proposal like the contract, and choose **Propose changes** again. The new proposal takes the place of the
old one and starts with your approval only: people approve exactly the document that they saw.

## Withdraw

The author, and those who manage the contract, can close a proposal with **Withdraw**. It stays in the history.

## History

**Comments · History** in the header opens the panel with the versions and proposals. For an earlier version you can:

- open it;
- **Compare with the current version**, which marks all changes since then;
- start a mock of it with **Spawn Mock**.

## Propose from recorded traffic {#propose-from-recorded-traffic}

When the real API returns something that the contract does not describe, one recorded request can propose the change.

1. Open **Contracts** in the main window of Mocklet, and select the workspace of the contract or **Personal**.
2. Under **Propose a change from a recorded request**, choose the contract and a HAR file with exactly one request. The list
   has the contracts that you can change and that have no open proposal.
3. Choose **Propose**. If the contract needs one approval, the change becomes the next version at once. If it needs more, the
   proposal opens for review.

To try it, create a contract from [coffee-shop-openapi.yaml](https://docs.mocklet.io/examples/coffee-shop-openapi.yaml) and
propose [products-with-roast.har](https://docs.mocklet.io/examples/products-with-roast.har), a recorded `GET /products/1`
whose product has a new field, `roast`. The new contract needs one approval, so version 2 opens with that field.

To cut one request out of a larger recording, use [jq](https://jqlang.org/):

```sh
jq '.log.entries |= [.[] | select(.request.method == "GET" and (.request.url | endswith("/products/1")))][:1]' \
  recording.har > one-entry.har
```

The recorded `/products/1` is matched to `/products/{id}` of the contract, and the texts that you wrote stay. Mocklet
[redacts](/concepts/redaction) the recording before it infers anything.

::: warning A recording only adds what is missing
Mocklet says that there is nothing to add from the recording, even if the recorded answer differs, when the difference is in:

- a type that is described already, for example a `string` that is now a number;
- a shared model (`$ref`), or a schema with `oneOf`, `anyOf` or `allOf`;
- a response that the contract describes only as `2XX` or `default`.

If the recording also has something new, only that is proposed, and Mocklet does not mention the rest.

Make such a change [by hand](/guides/web/contracts-edit). Contracts that were made from a recording describe most objects as
models, so this happens often with them.
:::

To notice that the API changed without recording by hand, run [drift checks in CI](/guides/testing/drift-ci).
