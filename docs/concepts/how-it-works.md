---
title: "How Mocklet works"
description: "The path from recorded traffic to a running mock: templates, mocks, the runtime and the API."
type: concept
related: [/concepts/mocks, /concepts/templates, /concepts/matching]
---

# How Mocklet works

Mocklet turns recorded HTTP traffic into a working fake of the API that served it. You record what the
real API answered once, as a [HAR](/concepts/glossary#har) file. Mocklet then answers the same requests
the same way for as long as you need it, at its own URL.

This page shows the parts involved and how a request travels through them.

## The parts

```mermaid
flowchart LR
    rec["Recorded traffic<br/>(HAR file)"] -->|upload| api["Management API<br/>api.mocklet.io"]
    api --> tpl["Template<br/>(kept, versioned)"]
    api --> mock["Mock<br/>(running, has a TTL)"]
    tpl -->|spawn| mock
    app["Your app or test"] -->|HTTP| rt["Runtime<br/>{mock_id}.mocklet.io"]
    rt -->|looks up| mock
```

- **Recorded traffic.** A HAR file holds requests and the responses the real API gave to them. Browsers,
  the [Mocklet extension](/guides/extension/capture) and many proxies can write one. See
  [Recording a good HAR](/get-started/recording-har).
- **Management API.** The authenticated API at `api.mocklet.io` that creates, lists, changes and deletes
  everything. The web app, the extension, the CLI and the other clients all use it.
  See the [API reference](/reference/api/).
- **[Template](/concepts/templates).** A HAR you keep. It has numbered revisions, default settings and
  exports to OpenAPI and Postman. A template does not answer requests by itself.
- **[Mock](/concepts/mocks).** A running copy of a HAR with its own URL and a lifetime. You create a mock
  directly from a HAR, spawn one from a template, or start one from an [API contract](/concepts/contracts).
- **Runtime.** The public server that answers requests sent to a mock's URL.

## AI assistants

AI assistants reach Mocklet through the [MCP](/concepts/glossary#mcp) server. The remote server at `mcp.mocklet.io` calls the
same Management API on your behalf, after you sign in once and approve the assistant.

```mermaid
flowchart LR
    ai["AI client<br/>(Claude, ChatGPT, Claude Code)"] -->|"MCP over HTTPS"| mcp["Remote MCP server<br/>mcp.mocklet.io"]
    ai -.->|"sign-in and consent<br/>(once)"| auth["Authorization server<br/>auth.mocklet.io"]
    mcp -->|"checks the grant"| auth
    mcp -->|"acts as you"| api["Management API<br/>api.mocklet.io"]
    api --> mock["Mocks and templates"]
```

The assistant gets a token that works only with the MCP server, and only with the access you
approved. You can revoke it under [Connected apps](/guides/teams/connected-apps). A
[local MCP server](/integrations/mcp#local-server-stdio) runs on your machine instead and uses a
service token.

## What happens to a request

The mock ID is the first label of the runtime host name. A request to
`https://abc123.mocklet.io/api/users?page=2` goes to mock `abc123`.

1. The runtime finds the mock. An unknown ID returns `404 mock_not_found`. An expired or deleted
   mock returns `410 mock_gone`.
2. It builds a request key from the method, path, query, the presence of an `Authorization` header and
   the body. [Request matching](/concepts/matching) describes every part of the key.
3. It looks up a recorded endpoint with the same key. If there is none, it returns
   `404 endpoint_not_found` and stores the request so you can see why it missed.
4. If the HAR recorded several responses for this request, a counter picks the next one.
   See [Response sequences](/concepts/sequences).
5. It sends the recorded status, headers and body. With
   [latency emulation](/guides/web/latency-failures) on, it first waits about as long as the real API did.
6. It counts the hit or the miss in the mock's [stats](/guides/web/stats).

The runtime is public: anyone who knows a mock's URL can call it, without a token. Do not record
traffic you would not share. [Secret redaction](/concepts/redaction) helps with that.

## Ways to work with Mocklet

All clients talk to the same Management API, so a mock created in one shows up in the others.

| Client | Good for |
| --- | --- |
| [Web app](/get-started/web) | Uploading a HAR, choosing endpoints, reading stats |
| [Browser extension](/get-started/extension) | Recording traffic and replaying it on a live site |
| [CLI](/get-started/cli) | Scripts and CI pipelines |
| [MCP server](/get-started/mcp) | Letting an AI assistant create and inspect mocks, from Claude, ChatGPT or a coding agent |
| [Playwright](/integrations/playwright) and [pytest](/integrations/pytest) | Starting a mock per test run |
| [Insomnia](/integrations/insomnia) | Checking live responses for [drift](/concepts/drift) while you work |

## Where the runtime runs

By default mocks are served by Mocklet Cloud. Two other places are possible:

- **On your machine.** `mocklet mock serve <har-file>` serves a HAR file locally without contacting
  Mocklet Cloud. See the [CLI integration](/integrations/cli).
- **In your network.** A [hybrid runner](/self-hosting/hybrid-runner) pulls the active mocks of one
  workspace from Mocklet Cloud and serves them inside your network. It sends nothing about the traffic
  it serves back to the cloud.

You can also run the whole of Mocklet yourself. See [Self-hosting](/self-hosting/).
