---
title: "API contracts"
description: "OpenAPI documents that a team agrees on: versions, proposals, approvals, roles, comments, public contracts and mocks."
type: concept
prerequisites: [/concepts/how-it-works]
related: [/guides/web/contract-patches, /reference/contract-mocks, /concepts/workspaces, /concepts/drift]
---

# API contracts

A contract is an [OpenAPI](https://spec.openapis.org/oas/v3.1.0) document that people agree on before, or while, they
build the API. Mocklet keeps its versions, asks the right people to approve each change, shows which changes break
clients, and starts a mock that behaves as the document says. Contracts are at
[app.mocklet.io/contracts](https://app.mocklet.io/contracts), and in the [CLI](/reference/cli/) and the
[API](/reference/api/).

```mermaid
flowchart LR
    v1["Version 1"] --> p["Proposal<br/>a changed document"]
    p --> a["Approvals<br/>as many as the contract asks for"]
    a --> v2["Version 2"]
    v1 -.-> m1["Mock of version 1"]
    p -.-> m2["Mock of the proposal"]
```

## Where a contract comes from

| Source | What version 1 contains |
| --- | --- |
| Nothing | An empty document, to be written in the editor |
| An OpenAPI 3 document or a Postman collection | The document, written as OpenAPI in YAML |
| A [HAR](/concepts/glossary#har) | Every recorded request as an operation, with schemas inferred from the bodies. Secrets are [redacted](/concepts/redaction) first, and the recording is not kept |
| A [template](/concepts/templates) | The same, made from the current revision. Later revisions do not change the contract |

A contract that comes from a recording says what the API did, not what it means. Descriptions, required fields and
limits are yours to add.

## Versions and proposals

A version never changes. To change a contract, propose a complete new document:

- A contract has at most one **open proposal**. Another one takes its place only when it names the proposal that it
  replaces, and the approvals start again.
- A proposal belongs to the version it was made from. If the contract has a newer version by then, the proposal is
  refused with `version_conflict`, so nobody undoes the change of somebody else without noticing.
- Mocklet compares the proposal with the current version by the rules of
  [oasdiff](https://github.com/oasdiff/oasdiff) and marks it as [breaking](/concepts/glossary#breaking-change) or not.
  This informs people; it does not block anything.

| Status | Meaning |
| --- | --- |
| `draft`, `reviewed` | Open |
| `applied` | Became a version |
| `superseded` | Replaced by another proposal |
| `withdrawn` | Closed by its author or by those who manage the contract |
| `stale` | The contract got another version first |

## Approvals

Each contract has a **minimum of approvals**, 1 by default. When a proposal has that many, it becomes the next version.

- The author's own approval counts. With a minimum of 1, a change by an approver is applied when it is saved.
- Only approvals by people who are approvers at that moment count.
- Only signed-in people approve. A proposal made with a [service token](/concepts/glossary#service-token) or by an
  AI assistant starts without approvals and waits for a person.
- Lowering the minimum applies an open proposal that has enough approvals already.

## Who can do what

People get access to a contract from its [workspace](/concepts/workspaces) or by an invitation to this one contract.
A contract without a workspace is personal: only its creator and invited people see it. The highest role counts.

| Action | Creator, workspace owner | Approver | Viewer | Anybody, if public |
| --- | :---: | :---: | :---: | :---: |
| Read the contract, its versions, proposals and comments | ✓ | ✓ | ✓ | ✓ |
| Start a mock from it | ✓ | ✓ | ✓ | ✓ |
| Write, resolve and reopen comments | ✓ | ✓ | ✓ | |
| Propose and approve changes | ✓ | ✓ | | |
| Invite people, set the minimum and the visibility, delete the contract | ✓ | | | |

Workspace editors are approvers, and workspace viewers are viewers. The creator of a contract in a workspace has the
rights of the creator while they are a member of the workspace.

An **internal** contract, the default, answers `404` to everybody else, as if it did not exist. Anybody with the link
can read a **public** contract, also without an account; they do not see email addresses.

## Comments

A comment belongs to an endpoint, a field or another part of the document, and starts a thread that people answer,
resolve and reopen. When a later version no longer has that part, the thread stays in the list as **outdated**.

## Mocks from a contract

A contract can be started as a mock before anybody has written the API. It answers every operation with the examples of
the document, or with data made up from its schemas. A **strict** mock refuses requests that differ from the contract,
so a wrong client fails early; a **lenient** one answers them and counts the differences. The mock is a copy of one
version: later versions do not reach it. See [Mocks from a contract](/reference/contract-mocks).

## Changes from recorded traffic

When the real API answers in a way that the contract does not describe, one recorded request can propose the change. See
[Contract patches](/guides/web/contract-patches) for the web app, and [Contracts and drift](/concepts/drift) for finding
such differences in CI.
