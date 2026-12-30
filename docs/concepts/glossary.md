---
title: "Glossary"
description: "Short definitions of the terms used across the Mocklet documentation."
type: reference
related: [/concepts/how-it-works]
---

# Glossary

Short definitions of the terms used across the Mocklet documentation. Each links to the page that
explains it in full.

## Agreed version

The current version of a [contract](#contract): the first document, or the last
proposal that got its approvals. See
[API contracts](/concepts/contracts#versions-and-proposals).

## Approver

A person who may propose and approve changes of a [contract](#contract). A **viewer** reads, comments
and starts mocks. See
[Who can do what](/concepts/contracts#who-can-do-what).

## Baseline

The recording a [drift check](#drift) compares live responses with: a HAR file or the current HAR of a
template. See [Contracts and drift](/concepts/drift#drift-checks).

## Breaking change

A change to a [contract](#contract) that can break existing clients, such as a removed field or a new
required parameter. Mocklet classifies [proposals](#proposal) as `breaking` or `non_breaking`.

## Browser replay

Answering the requests of a live web page from a template, through the
[browser extension](/guides/extension/replay). Mocklet spawns a [cross-domain group](#cross-domain-group)
for it.

## Connected app

An AI client, such as Claude or ChatGPT, that you approved to use your account through the remote
MCP server. See [Connected apps](/guides/teams/connected-apps).

## Contract

An OpenAPI 3 document that people agree on, with versions that never change, proposals, approvals and comments. See
[API contracts](/concepts/contracts).

## Contract mock

A [mock](#mock) that is started from a [contract](#contract) instead of a recording. A **strict** one refuses requests that
differ from the contract with `422`, a **lenient** one answers them and counts the differences. See
[Mocks from a contract](/reference/contract-mocks).

## Cross-domain group

A parent mock and its child mocks, one per host of a HAR. See [Cross-domain mocks](/concepts/cross-domain).

## Defect

A page with everything that somebody needs to reproduce a bug: a description, mocks and HTTP calls. See
[Create a defect](/guides/web/defects-create).

## Drift

The difference between how a real API answers now and how it answered when it was recorded. See
[Contracts and drift](/concepts/drift).

## HAR

HTTP Archive: a JSON file with a list of HTTP requests and the responses to them. Browsers, the
Mocklet extension and many proxies can save one. A mock is built from a HAR or from a
[contract](#contract). See [Recording a good HAR](/get-started/recording-har).

## Hybrid runner

The Mocklet runtime running inside your network. It downloads the active mocks of one workspace from
Mocklet Cloud and serves them locally. See [Hybrid runner](/self-hosting/hybrid-runner).

## Ignore rule

A list of query parameters, headers or body fields left out of the [request key](#request-key) for one
recorded request, so that values that change on every call do not cause misses. See
[Request matching](/concepts/matching#ignore-rules).

## Latency emulation

A mock option that makes each response wait about as long as the recorded one took. See
[Latency, SSL and failures](/guides/web/latency-failures).

## Management API

The authenticated API at `api.mocklet.io` that every client uses to create and manage mocks,
templates and workspaces. See the [API reference](/reference/api/).

## MCP

Model Context Protocol, the standard that lets AI assistants call tools. The Mocklet MCP server
gives assistants tools to create and inspect mocks. See [MCP server](/integrations/mcp).

## Mock

A running copy of a HAR or a [contract](#contract) with its own URL and a lifetime. See [Mocks](/concepts/mocks).

## Mock ID

The identifier of a mock. It is also the first label of the mock's host name, as in
`https://abc123.mocklet.io`. See [Mocks](/concepts/mocks).

## Patch

The name of a [proposal](#proposal) in the API.

## Proposal

A changed document that becomes the next version of a [contract](#contract) when it has enough approvals. See
[API contracts](/concepts/contracts#versions-and-proposals).

## Redaction

Replacing tokens, cookies, passwords and personal data in a HAR with `[REDACTED]`. See
[Secret redaction](/concepts/redaction).

## Request key

What the runtime compares to decide whether a live request matches a recorded one: method, path,
query, presence of `Authorization` and a hash of the body, minus any ignored fields. See [Request matching](/concepts/matching).

## Response variant

One of several recorded responses to the same request. See [Response sequences](/concepts/sequences).

## Revision

One numbered version of a template's HAR. See [Templates and revisions](/concepts/templates#revisions).

## Role

What a member may do in a workspace: `owner`, `editor` or `viewer`. See
[Workspaces and roles](/concepts/workspaces#roles).

## Runner token

A read-only token, bound to one workspace, that a [hybrid runner](#hybrid-runner) uses to download
mocks.

## Runtime

The public server that answers requests sent to mock URLs. See the
[runtime reference](/reference/runtime).

## Sequence mode

What a mock does after the last [response variant](#response-variant): `cycle` starts again,
`stick_last` keeps the last one. See [Response sequences](/concepts/sequences).

## Service token

A token for scripts and CI that acts with your permissions. It belongs to a service user under your
account. See [Service users and tokens](/guides/teams/service-tokens).

## Session

A value of the `X-Mocklet-Session` header. Requests with the same session share their own
[sequence](#sequence-mode) counters. See [Response sequences](/concepts/sequences#sessions-one-counter-per-test).

## Spawn

Create a mock from a template's revision. See [Templates and revisions](/concepts/templates#spawning-a-mock).

## Template

A HAR that Mocklet keeps for reuse, with revisions, defaults and exports. See
[Templates and revisions](/concepts/templates).

## TTL

Time to live: how many seconds a mock answers before it expires. See [Mocks](/concepts/mocks#lifetime).

## Unmatched request

A request that reached a mock but matched no recorded request. Mocklet stores it with the reason and the
difference from the closest recorded request. See [Stats and unmatched requests](/guides/web/stats).

## Workspace

Shared space for a team: its mocks, templates and contracts are visible to all members. See
[Workspaces and roles](/concepts/workspaces).
