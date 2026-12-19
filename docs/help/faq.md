---
title: "FAQ"
description: "Answers to common questions about Mocklet."
type: reference
related: [/help/troubleshooting, /concepts/glossary]
---

# FAQ

Short answers, each with a link to the page that explains it in full. If something does not work as
described, see [Troubleshooting](/help/troubleshooting).

## Getting started

### What does Mocklet do?

It turns recorded HTTP traffic, a [HAR](/concepts/glossary#har) file, into a mock API with its own
URL. Your app, tests or CI call the mock instead of the real backend and get the recorded responses.
See [How Mocklet works](/concepts/how-it-works).

### Do I need the browser extension?

No. Any HAR file works: export one from the browser's developer tools, a proxy or a test run, then
upload it in the [web app](/get-started/web) or with the [CLI](/get-started/cli). The
[extension](/get-started/extension) shortens the loop: record a flow in DevTools and continue in the
web app without saving a file. It also [replays](/guides/extension/replay) mocks on a live site.

### Which browsers does the extension support?

Chrome, and Firefox 140 or later. Edge and other Chromium browsers can install it from the Chrome Web
Store but are not tested yet. See [Install the extension](/guides/extension/install).

### Can I try it without an account?

`mocklet mock serve` runs a mock from a HAR file on your machine, without Mocklet Cloud. See
[Quick start: CLI](/get-started/cli#without-an-account).

### Can I build a mock from an OpenAPI file or a Postman collection?

No. A mock always answers from recorded traffic. You can go the other way: export a template as
OpenAPI or a Postman collection, see [Export to HAR, Postman, OpenAPI](/guides/web/export). To move from Postman
mock servers, see [From Postman](/guides/migrate/postman).

## Mocks and templates

### What is the difference between a mock and a template?

A [mock](/concepts/mocks) is running: it has a URL and an expiry time. A [template](/concepts/templates)
keeps the recording with its matching rules and revisions, and you spawn mocks from it as often as you
need. Mocks spawned from a template keep running even if the template is deleted.

### How long does a mock live?

As long as you set at creation, from one second to one year. You can extend an active mock; the new
lifetime counts from that moment. An expired mock answers `410` and cannot be brought back, so create a
new one from the same HAR or template. See [Keep a mock alive](/guides/testing/mock-lifetime).

### Why does my mock answer 404 for a request I recorded?

Mocklet matches the method, path, query, presence of `Authorization` and body exactly. Something in the
request differs from the recording, often a timestamp or a random ID. The [stats](/guides/web/stats)
show what differs, and an [ignore rule](/concepts/matching#ignore-rules) usually fixes it.

### Can a mock return different responses to the same request?

Yes. When a request was recorded several times, the mock returns the responses in the order they were
recorded, then starts over or keeps returning the last one. See
[Response sequences](/concepts/sequences).

### Can parallel tests share one mock?

Yes. Send a different `X-Mocklet-Session` header from each test, and each one gets its own position in
every sequence. See [Parallel tests on one mock](/guides/testing/parallel-sessions).

### Does it work with POST requests and GraphQL?

Yes. The request body is part of the match, so requests with different JSON bodies, such as different
GraphQL operations sent to one `/graphql` path, get their own recorded responses. Ignore rules can skip
body fields that change on every call.

### My app calls several API hosts. Do I need several mocks?

Not if you record them together. A [cross-domain mock](/concepts/cross-domain) creates one mock per
host from one recording and can rewrite links between them.

### Can I call a mock from a web page on another origin?

Yes. Mocks answer CORS preflight requests themselves and allow any origin, with credentials. See
[Runtime behaviour](/reference/runtime#cors).

### Can a mock respond slowly or fail?

Yes. Latency emulation waits about as long as the recorded response took, up to 9.5 seconds, and you
can edit a recorded response to return an error status. See
[Latency, SSL and failures](/guides/web/latency-failures).

## Privacy and security

### Who can call my mock?

Anyone who knows its URL. Mock IDs are random, but treat a mock URL like a secret link. Managing mocks
and templates needs a sign-in or a service token. See [Security](/help/security).

### Are passwords and tokens in my recordings stored?

It depends on [secret redaction](/concepts/redaction), which replaces secrets with `[REDACTED]`. The API
redacts by default; the web app and the extension keep secrets unless you turn redaction on, so that
flows which depend on them still work. Record with a test account either way.

### How do I delete my account?

Write to [support@mocklet.io](mailto:support@mocklet.io) from the address of the account. See
[Support](/help/support).

## Teams and automation

### Can my team share mocks?

Yes. Mocks and templates created in a [workspace](/concepts/workspaces) belong to it, and members get
access according to their role. See [Workspaces and invitations](/guides/teams/workspaces).

### How do I use Mocklet in CI?

Create a [service token](/guides/teams/service-tokens), put it in `MOCKLET_TOKEN`, and create mocks with
the CLI or the API in your pipeline. See [CI/CD](/integrations/ci) and the
[Playwright](/integrations/playwright) and [pytest](/integrations/pytest) plugins.

### Can an AI assistant create mocks for me?

Yes, through the [MCP server](/integrations/mcp). Add `https://mcp.mocklet.io/mcp` to Claude,
ChatGPT, Claude Code, Codex, Cursor or another MCP client and sign in with your Mocklet account. See
[Quick start: MCP](/get-started/mcp).

### Where is a HAR I upload through the MCP server kept?

A HAR the assistant uploads to the remote server is kept in Mocklet's object storage only until a
tool uses it, and is deleted within about a day either way. Once you create a mock or a template from it,
its data is kept with that mock or template, as with an upload from the web app or the CLI. See
[HAR sources](/reference/mcp#har-sources).

### Why is a HAR through the remote MCP server limited to 5 MB?

A HAR for the remote server travels through the assistant's tool calls, and a tool call must finish
within 55 seconds, so the limit keeps every call fast. 5 MB covers most recorded flows. For bigger files use the
[CLI](/integrations/cli), the [web app](/get-started/web) or the
[local MCP server](/integrations/mcp#local-server-stdio), which accept up to 100 MB.

### Does the remote MCP server work with self-hosted Mocklet?

Yes, from self-hosted 1.2.0 with the `mocklet/mcp` image 1.6.1 or later, as an optional component
that the administrator turns on. It then runs at `https://<your-domain>/mcp`. Claude (claude.ai and
Claude Desktop) and ChatGPT connect from their own cloud, so they reach only an installation that
is open to the internet; Claude Code, Codex and Cursor connect from your computer and also work inside a closed
network. See [Remote MCP server](/self-hosting/mcp). Older installations can use the
[local MCP server](/integrations/mcp#local-server-stdio) with `MOCKLET_API_URL`.

### How do I disconnect an AI assistant?

Click **Disconnect** next to it in the web app under **Settings → Connected apps**. See
[Connected apps](/guides/teams/connected-apps).

### Can I run Mocklet on my own servers?

Yes. Self-hosted Mocklet runs on a VM, Kubernetes or Nomad. If you only need calls to mocks to stay
inside your network, the hybrid runner serves the mocks of a cloud workspace locally. See
[Self-hosting](/self-hosting/).
