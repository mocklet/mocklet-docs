---
title: "Quick start: AI assistants (MCP)"
description: "Connect Claude, ChatGPT, Claude Code or another MCP client to Mocklet, sign in, and let the assistant create mocks for you."
type: tutorial
related: [/integrations/mcp, /reference/mcp, /guides/teams/connected-apps]
---

# Quick start: AI assistants (MCP)

The Mocklet MCP server lets an AI assistant work with Mocklet for you: create a [mock](/concepts/mocks)
from a [HAR](/concepts/glossary#har) file, spawn one from a [template](/concepts/templates), read its stats. It works with any
client that supports the [Model Context Protocol](https://modelcontextprotocol.io/), such as Claude,
ChatGPT, Claude Code, Codex, Cursor and VS Code.

You need a Mocklet account. [Sign up](https://app.mocklet.io) first if you have none.

## 1. Add the server

The server runs at `https://mcp.mocklet.io/mcp`. Add it to your client:

::: code-group

```text [Claude]
claude.ai/customize/connectors:
1. + Add → Add custom connector.
2. URL: https://mcp.mocklet.io/mcp → Continue.
3. Sign-in method: OAuth → Add.
4. Connect.
```

```text [ChatGPT]
chatgpt.com/plugins:
1. + → Add custom MCP server.
2. Name: Mocklet. Server URL: https://mcp.mocklet.io/mcp.
3. Authentication: OAuth → I understand and want to continue → Create as a plugin.
4. Install the plugin.
```

```sh [Claude Code]
claude mcp add --transport http mocklet https://mcp.mocklet.io/mcp
# then run /mcp in Claude Code and choose mocklet
```

```sh [Codex]
codex mcp add mocklet --url https://mcp.mocklet.io/mcp
codex mcp login mocklet
```

```json [Cursor (~/.cursor/mcp.json)]
{
  "mcpServers": {
    "mocklet": { "url": "https://mcp.mocklet.io/mcp" }
  }
}
```

:::

Other clients, team plans and the details of each step are in the
[MCP integration](/integrations/mcp#remote-server-recommended).

## 2. Sign in

The client opens a Mocklet page in your browser. Sign in with your password or Google. The next page
shows which app asks for access and the address it returns to:

- check that the app is the one you are connecting, for example Claude or ChatGPT;
- click **Allow**.

The browser returns to the client, which now lists the Mocklet tools. The app keeps access until you
disconnect it under **Settings → Connected apps** in the web app, or until it goes unused for 30 days. See
[Connected apps](/guides/teams/connected-apps).

## 3. Ask for a mock

Download [coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har). How you hand it to the
assistant depends on the client:

- **Claude, ChatGPT:** open the file in a text editor, copy its contents and paste them into the chat
  with your request.
- **Claude Code, Codex, Cursor:** give the path. The agent uploads the file with the `curl` command
  that Mocklet returns.

> Create a Mocklet mock from coffee-shop.har for one hour, then call GET /orders/ord_1001 on it three
> times and tell me what changed.

The assistant calls `mocklet_create_mock`, gets the mock URL and calls the mock. A HAR sent this way
can be up to 5 MB.

Other things to try:

- "List my Mocklet mocks and show the stats of the newest one." (`mocklet_list_mocks`,
  `mocklet_get_mock_stats`)
- "Save coffee-shop.har as a template named coffee-shop and spawn a mock from it."
  (`mocklet_create_template`, `mocklet_spawn_mock`)
- "Why did my last request to the mock miss?" The stats include the reason for each miss.

## Run the server locally instead

If your client should read HAR files straight from disk, work without the remote server, or you
need files over 5 MB, install the local server. It signs in with a
[service token](/guides/teams/service-tokens): create one under **Settings → Automation**, put it in
`MOCKLET_SERVICE_TOKEN`, then run:

```sh
curl -fsSL https://gitlab.com/keystr0ke/mocklet-mcp/-/raw/main/scripts/install.sh | bash -s -- claude --token "$MOCKLET_SERVICE_TOKEN"
```

Replace `claude` with `codex` or `agy` for Codex or Antigravity. The other options are in
[Local server](/integrations/mcp#local-server-stdio).

## Next steps

- All tools and their parameters: [MCP reference](/reference/mcp).
- Client setup in detail: [MCP integration](/integrations/mcp).
- Work in a team [workspace](/concepts/workspaces): ask the assistant to list your workspaces first.
  Creating and listing mocks and templates accept a workspace ID.
