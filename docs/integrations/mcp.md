---
title: "MCP server"
description: "Install the Mocklet MCP server and connect it to Claude Code, Claude Desktop, Cursor, Codex, Antigravity, Cline and Zed, natively or in Docker."
type: integration
related: [/get-started/mcp, /reference/mcp, /reference/api/auth]
---

# MCP server

The Mocklet MCP server lets an AI assistant create and inspect mocks for you. It speaks the
[Model Context Protocol](https://modelcontextprotocol.io/) over standard input and output: your client
starts it as a local process and calls its tools. For a guided first run see the
[MCP quick start](/get-started/mcp); for the tools and prompts see the [MCP reference](/reference/mcp).

Every setup below needs two things:

- a [service token](/reference/api/auth#service-tokens), created in the web app under
  **Settings → Automation** or with `mocklet auth service-token issue`;
- the server itself: a native binary, or the Docker image `keystr0ke/mocklet-mcp`.

The server reads two environment variables:

| Variable | Value |
| --- | --- |
| `MOCKLET_SERVICE_TOKEN` | Your service token. Required. |
| `MOCKLET_API_URL` | Only for a [self-hosted](/self-hosting/) server, for example `https://mocklet.example.com`. Defaults to Mocklet Cloud. |

Tools read [HAR](/concepts/glossary#har) files from the machine where the server runs, so ask the assistant for absolute paths
there.

With MCP server 1.5.0, you can ask your assistant to keep mock `abc123` active for 30 days
from now. It calls `mocklet_extend_mock` with `mock_id` set to `abc123` and `ttl_seconds` set
to `2592000`. This replaces the [remaining lifetime](/guides/testing/mock-lifetime).

To choose what happens after the last recorded response, ask for `sequence_mode` set to
`cycle` or `stick_last` when calling `mocklet_create_mock` or `mocklet_spawn_mock`.
See [Response sequences](/concepts/sequences).

## Install the binary

### Install script (Linux and macOS)

The script downloads the latest release for your system and registers it with Claude Code, Codex or
Antigravity:

```sh
export MOCKLET_SERVICE_TOKEN=mst_...
curl -fsSL https://gitlab.com/keystr0ke/mocklet-mcp/-/raw/main/scripts/install.sh | bash -s -- claude
```

| Argument | Meaning |
| --- | --- |
| `claude`, `codex` or `agy` | The client to register with. Required. |
| `--token TOKEN` | Service token. Defaults to `MOCKLET_SERVICE_TOKEN`. |
| `--api-url URL` | API URL. Defaults to `MOCKLET_API_URL`, then Mocklet Cloud. |

The binary goes to `~/.local/share/mocklet-mcp`; set `MOCKLET_MCP_INSTALL_DIR` to change it. If the
client's command is not on `PATH`, the script prints the configuration to add by hand.

### Manual download

Download the binary for your system from the
[releases page](https://gitlab.com/keystr0ke/mocklet-mcp/-/releases): `mocklet-mcp-linux-amd64`,
`mocklet-mcp-linux-arm64`, `mocklet-mcp-darwin-amd64`, `mocklet-mcp-darwin-arm64` or
`mocklet-mcp-windows-amd64.exe`. On Linux and macOS make it executable with `chmod +x`. Note its
absolute path: the client configurations below use it as `/absolute/path/to/mocklet-mcp`.

To build from source you need Go 1.22 or newer:

```sh
git clone https://gitlab.com/keystr0ke/mocklet-mcp.git
cd mocklet-mcp && go build -o mocklet-mcp .
```

### Docker

The image `keystr0ke/mocklet-mcp` runs on linux/amd64 and linux/arm64. Use `docker` as the command
in any client that takes a command and arguments:

```json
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

`-i` keeps standard input open, which MCP needs. In a container the server sees only the container's
files: add a volume such as `"-v", "/home/me/har:/har:ro"` to `args` and give the assistant paths
under `/har`.

### MCP Registry

The server is listed in the [MCP Registry](https://registry.modelcontextprotocol.io) as
`io.mocklet/mcp`. Clients that install from the registry can add it by that name.

## Connect your client

Restart or reload the client after changing its configuration. Clients configured with a file keep
it here:

| Client | Configuration file |
| --- | --- |
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS), `%APPDATA%\Claude\claude_desktop_config.json` (Windows) |
| Codex | `~/.codex/config.toml` |
| Antigravity | `~/.gemini/config/mcp_config.json` (older installs: `~/.gemini/antigravity-cli/mcp_config.json`) |
| Cline | `cline_mcp_settings.json` in VS Code's global storage, for example `~/Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev/settings/` on macOS |
| Zed | `~/.config/zed/settings.json` |

::: code-group

```sh [Claude Code]
claude mcp add mocklet -s user -e MOCKLET_SERVICE_TOKEN="$MOCKLET_SERVICE_TOKEN" -- /absolute/path/to/mocklet-mcp
```

```json [Claude Desktop]
{
  "mcpServers": {
    "mocklet": {
      "command": "/absolute/path/to/mocklet-mcp",
      "env": { "MOCKLET_SERVICE_TOKEN": "mst_..." }
    }
  }
}
```

```sh [Codex]
codex mcp add mocklet --env MOCKLET_SERVICE_TOKEN="$MOCKLET_SERVICE_TOKEN" -- /absolute/path/to/mocklet-mcp
```

```toml [Codex (config.toml)]
[mcp_servers.mocklet]
command = "/absolute/path/to/mocklet-mcp"
env = { MOCKLET_SERVICE_TOKEN = "mst_..." }
```

```json [Antigravity]
{
  "mcpServers": {
    "mocklet": {
      "command": "/absolute/path/to/mocklet-mcp",
      "env": { "MOCKLET_SERVICE_TOKEN": "mst_..." }
    }
  }
}
```

```json [Cline (VS Code)]
{
  "mcpServers": {
    "mocklet": {
      "command": "/absolute/path/to/mocklet-mcp",
      "env": { "MOCKLET_SERVICE_TOKEN": "mst_..." }
    }
  }
}
```

```json [Zed]
{
  "context_servers": {
    "mocklet": {
      "command": "/absolute/path/to/mocklet-mcp",
      "args": [],
      "env": { "MOCKLET_SERVICE_TOKEN": "mst_..." }
    }
  }
}
```

:::

**Cursor:** open **Settings → Features → MCP**, click **+ Add New MCP Server**, choose the type
`command`, name it `mocklet`, and enter
`MOCKLET_SERVICE_TOKEN="mst_..." /absolute/path/to/mocklet-mcp` as the command.

**Zed extension:** instead of the manual block above you can install the
[Mocklet extension for Zed](https://github.com/mocklet/mcp-zed). With the extension, put the
variables in a `settings` block instead of `env`, and leave out `command`.

Configuration files hold the token in plain text. Keep them out of shared folders and repositories,
and prefer the `$MOCKLET_SERVICE_TOKEN` form of the commands, which keeps the token out of the files
you edit by hand.

## Check the connection

Ask the assistant: "List my Mocklet workspaces." It should call `mocklet_list_workspaces` and answer
with your workspaces, or say you have none besides your personal scope.

| Symptom | Cause |
| --- | --- |
| The assistant has no Mocklet tools | The client did not start the server. Check the path, that the file is executable, and restart the client. |
| `API Error 401: …` | The token is missing, mistyped, expired or revoked. Create a new one. |
| `Failed to prepare request: …` | The HAR path does not exist where the server runs (often a Docker container without a volume). |
| `Request failed: …` | The server cannot reach the API. Check the network and `MOCKLET_API_URL`. |

The server writes its own messages, such as `Warning: MOCKLET_SERVICE_TOKEN is not set`, to
standard error; most clients show it in their MCP logs.
