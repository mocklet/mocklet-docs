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

Your proposal already has your own approval. The contract stays at its version, and the endpoints and models that
you change say that there is a proposal, with **Review proposal**. While a proposal is open, the agreed version cannot be edited: change the proposal, or
withdraw it.

## Review

**Review proposal** opens the page of the proposal. So does the tab **Proposals** of the contract.

- **Fields** lists every field that differs, with its old and its new state. **Code diff** compares the text of the document.
- **Approvals** shows who has approved, whether your approval is missing, and the count, for example `1 of 2`.
- **Open endpoint** and **Open model** show the change in its place in the document.
- Changes that would break existing clients are counted at the top and named, with the reason. This uses the rules of
  [oasdiff](https://github.com/oasdiff/oasdiff). A change that may break some clients is listed as a **Warning**. Neither
  blocks anything: people decide.

![A proposal that changes the amount from integer to number, with one breaking change and a comment thread](/screenshots/web/contract-proposal.webp)

Ask about a field with a [comment](/guides/web/contracts-comments), or try the change:
[**Spawn mock from v7**](/guides/web/contracts-spawn) starts a mock of the proposal.

## Approve

Choose **Approve v7**. The last approval that is needed makes the proposal the next version. Until then,
**Approved** takes your approval back.

## Change the proposal

Choose **Edit this proposal**, edit it like the contract, and choose **Propose changes** again. The new proposal takes the place of the
old one and starts with your approval only: people approve exactly the document that they saw.

## Withdraw

The author, and those who manage the contract, can close a proposal with **Withdraw proposal**. It stays in the history.

## History

The tab **History** of the contract has the versions and proposals. For an earlier version you can:

- open it;
- **Compare with the current version**, which marks all changes since then;
- start a mock of it with **Spawn mock**.

## Propose from recorded traffic {#propose-from-recorded-traffic}

When the real API returns something that the contract does not describe, one recorded request can propose the change.

1. Open [app.mocklet.io](https://app.mocklet.io/), choose the tab **Contracts**, and select the workspace of the contract, or
   **Personal**, in the switcher.
2. Under **Propose a change from a recorded request**, choose the contract and a HAR file with exactly one request. The list
   has the contracts that you can change and that have no open proposal.
3. Choose **Propose changes**. If the contract needs one approval, the change becomes the next version at once. If it needs more, the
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
