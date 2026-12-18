---
title: "Quick start: AI assistants (MCP)"
description: "Connect Claude, Cursor or another MCP client to Mocklet and let the assistant create mocks for you."
type: tutorial
related: [/integrations/mcp, /reference/mcp]
---

# Quick start: AI assistants (MCP)

The Mocklet MCP server lets an AI assistant work with Mocklet for you: create a [mock](/concepts/mocks)
from a HAR file, spawn one from a [template](/concepts/templates), read its stats. It works with any
client that supports the [Model Context Protocol](https://modelcontextprotocol.io/), such as Claude
Code, Claude Desktop, Cursor, Codex, Zed and Cline.

## 1. Create a service token

The server signs in with a [service token](/guides/teams/service-tokens), not your password.

::: code-group

```text [Web app]
Settings → Automation:
1. Create Service User (for example "ai-assistant").
2. Choose Create Service Token for it and copy the token. It is shown only once.
```

```sh [CLI]
mocklet auth service-user create --name ai-assistant
mocklet auth service-token issue --service-user-id 101 --name laptop --show-token
```

:::

In the CLI, use the service user ID that `service-user create` printed. The token starts with `mst_`.
Treat it like a password: anyone who has it can manage your mocks.

## 2. Install the server

On Linux and macOS the install script downloads the server and registers it with your client:

::: code-group

```sh [Claude Code]
curl -fsSL https://gitlab.com/keystr0ke/mocklet-mcp/-/raw/main/scripts/install.sh | bash -s -- claude --token "$MOCKLET_SERVICE_TOKEN"
```

```sh [Codex]
curl -fsSL https://gitlab.com/keystr0ke/mocklet-mcp/-/raw/main/scripts/install.sh | bash -s -- codex --token "$MOCKLET_SERVICE_TOKEN"
```

```json [Docker (any client)]
{
  "mcpServers": {
    "mocklet": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "-e", "MOCKLET_SERVICE_TOKEN", "keystr0ke/mocklet-mcp"],
      "env": { "MOCKLET_SERVICE_TOKEN": "mst_..." }
    }
  }
}
```

:::

Set `MOCKLET_SERVICE_TOKEN` to your token first, or paste it in place of the variable. If the script
does not find your client's command, it prints the configuration to add by hand. The server is also
listed in the [MCP Registry](https://registry.modelcontextprotocol.io) as `io.mocklet/mcp`.
Instructions for Claude Desktop, Cursor, Zed and Windows are in the [MCP integration](/integrations/mcp).

Restart the client so it loads the server.

## 3. Ask for a mock

Download [coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har) and ask the assistant, giving the full path:

> Create a Mocklet mock from /home/me/Downloads/coffee-shop.har for one hour, then call
> GET /orders/ord_1001 on it three times and tell me what changed.

The assistant calls `mocklet_create_mock` with the file path, gets the mock URL and calls the mock.
The file is read by the MCP server on your machine, so the path must exist there.

Other things to try:

- "List my Mocklet mocks and show the stats of the newest one." (`mocklet_list_mocks`,
  `mocklet_get_mock_stats`)
- "Save coffee-shop.har as a template named coffee-shop and spawn a mock from it."
  (`mocklet_create_template`, `mocklet_spawn_mock`)
- "Why did my last request to the mock miss?" The stats include the reason for each miss.

## Next steps

- All tools and their parameters: [MCP reference](/reference/mcp).
- Client setup in detail: [MCP integration](/integrations/mcp).
- Work in a team [workspace](/concepts/workspaces): ask the assistant to list your workspaces first.
  Creating and listing mocks and templates accept a workspace ID.
