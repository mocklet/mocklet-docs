---
title: "Connected apps"
description: "See which AI clients can use your Mocklet account through the remote MCP server, what they may do, and revoke their access."
type: guide
prerequisites: [/integrations/mcp]
related: [/reference/api/auth, /guides/teams/service-tokens, /reference/mcp]
---

# Connected apps

When you connect Claude, ChatGPT, Claude Code or another AI client to the
[remote MCP server](/integrations/mcp#remote-server-recommended), you approve it once on a Mocklet
consent page. Each approval is a *connected app*. It keeps working until you revoke it or leave it
unused for 30 days, so check the list from time to time.

## What you approve

The consent page appears after you sign in. Before you click **Allow**, check:

- **The app name.** It comes from the client itself, so treat it as a claim, not a proof.
- **The address the browser returns to.** For Claude it is on `claude.ai`, for ChatGPT on
  `chatgpt.com`. Tools on your own computer, such as Claude Code or Codex, return to `localhost`; the
  page shows the warning **An app on this computer**. If you did not start a connection from a tool
  on this computer just now, click **Deny**.
- **What it will be able to do.** With read access the app can see your mocks, templates and
  contracts, their traffic and statistics, and download HAR and OpenAPI files. With write access it
  can also create, change, extend and delete mocks and templates. See
  [scopes](/reference/mcp#sign-in-and-scopes).
- **The workspaces.** All workspaces you belong to, including ones you join later, with your role
  in each.

The app acts as you: it sees your personal mocks and templates and every
[workspace](/concepts/workspaces) you belong to, with your role in each. A viewer in a workspace
stays a viewer through the app.

## See and disconnect connected apps

1. Open [app.mocklet.io](https://app.mocklet.io) and go to **Settings → Connected apps**.
2. The table shows each **App** with its **Access** (**Read only** or **Read and change**) and when it was **Connected** and **Last used**.
3. Click **Disconnect** next to an app you no longer use or do not recognise.

The app can no longer renew its sign-in, and its calls stop working within 5 minutes. To use it
again, connect it again from the client.

Disconnect an app when:

- you stop using it, or uninstall the client;
- you do not recognise it, or its last use does not match when you used it;
- a computer with a signed-in client is lost or shared.

## Connected apps and service tokens

Connected apps are for clients where a person signs in. Agents that run without a person, such as a
CI job, use a [service token](/guides/teams/service-tokens) in a header instead. Service tokens are
listed under **Settings → Service users**, not under **Connected apps**.

| | Connected app | Service token |
| --- | --- | --- |
| Created by | Signing in from the client | You, in **Settings → Service users** or the CLI |
| Access | Read, or read and write | Full |
| Lifetime | Until revoked; unused for 30 days, it must sign in again | Its TTL, at most one year |
| Revoke in | **Settings → Connected apps**, **Disconnect** | **Settings → Service users**, **Revoke** |

The same list is available through the API: see
[OAuth for AI clients](/reference/api/auth#connected-apps-and-revocation).
