---
title: "MCP server"
description: "Connect Claude, ChatGPT, Claude Code, Codex, Cursor, VS Code and other MCP clients to Mocklet: the remote server with sign-in, or the local binary."
type: integration
related: [/get-started/mcp, /reference/mcp, /reference/api/auth, /guides/teams/connected-apps]
---

# MCP server

The Mocklet MCP server lets an AI assistant create and inspect mocks for you. It speaks the
[Model Context Protocol](https://modelcontextprotocol.io/) and calls the
[Management API](/concepts/glossary#management-api) on your behalf. For a guided first run see the
[MCP quick start](/get-started/mcp); for the tools see the [MCP reference](/reference/mcp).

You can use it in two ways:

- **Remote server (recommended).** Add the URL `https://mcp.mocklet.io/mcp` to your client and sign
  in with your Mocklet account. Nothing to install, and it works in Claude and ChatGPT on the web.
- **Local server.** Your client starts the `mocklet-mcp` binary on your machine and it signs in
  with a [service token](/guides/teams/service-tokens). It reads HAR files straight from your disk.

[Remote or local?](#remote-or-local) compares them.

## Tools by task

The server tells the agent this map when it connects, and each tool description says when to use it.
It is here so you know what to ask for. Arguments and results are in the [MCP reference](/reference/mcp).

| Task | Tools |
| --- | --- |
| Replay a recording once | `mocklet_create_mock`. `mocklet_validate_har` checks a HAR first and creates nothing |
| Repeatable tests and CI | `mocklet_create_template` once (or one from `mocklet_list_templates`), then `mocklet_spawn_mock` for each run |
| Find out why requests miss | `mocklet_get_mock_stats` (`hints` and `unmatched_top` name the cause and the fix; `summary_only: true` with `endpoints: "problems"` is the cheapest call), then for details take an `unmatched_request_id` from its `history` and call `mocklet_get_unmatched_request` |
| Make one response fail or change | `mocklet_patch_template_entry` (`status`, `headers`, `body`), then `mocklet_spawn_mock` |
| Make one response slow | `mocklet_patch_template_entry` with `time_ms`, then `mocklet_spawn_mock` with `latency_emulation: true`; or a `delay` fault rule on a running mock |
| Replace the whole recording | `mocklet_upload_template_revision` |
| Start a test run from the first response | `mocklet_restart_mock` (and `mocklet_reset_fault_counters` when the mock has fault rules) |
| Break the connection: resets, hangs, cut or slow bodies, errors on chosen calls | `fault_rules` on create or spawn, `mocklet_set_fault_rules` on a running mock. See [Network faults](/guides/testing/network-faults) |
| Keep or remove a mock | `mocklet_extend_mock`, `mocklet_delete_mock` |
| Recorded latency | `latency_emulation` on create or spawn (defaults below) |
| Run a local program against a mock | `mocklet replay --mock <base_url> -- <command>` with the [CLI](/guides/cli/replay#replay-a-cloud-mock) v0.14.0 or later: the `base_url` the tools return needs no sign-in |

Things worth knowing when an agent works with Mocklet:

- **Ignore what changes per call.** A request matches only when method, path, query, body and the
  presence of `Authorization` agree with the recording. Timestamps, nonces and request ids need
  `matching_rules`; the stats `hints` say when a missing `Authorization` header or a non-JSON body is
  the cause. See [Request matching](/concepts/matching).
- **JSON-RPC.** Responses get the live request `id` automatically, but requests with new ids still
  need `body_parameters: ["id"]` in the ignore rules of each entry, and batches `body_paths: ["[].id"]`. See
  [JSON-RPC](/concepts/matching#json-rpc).
- **Redaction.** HARs are redacted by default and the result's `redaction_report` lists what was
  replaced. When a replaced response value breaks the client and the HAR holds only test data, pass
  `redact_secrets: false`. Headers with ordinary names that carry credentials or personal data go in
  `redact_headers` (on `mocklet_create_mock`, `mocklet_create_template` and
  `mocklet_upload_template_revision`). See [Secret redaction](/concepts/redaction#more-headers).
- **Latency defaults differ.** `mocklet_create_mock` replays without recorded latency unless
  `latency_emulation: true`. A template's `default_latency_emulation` is `true` unless it was created or
  updated with `false`, and `mocklet_spawn_mock` uses it when `latency_emulation` is omitted.
- **Stats lag.** Stats are written in batches every 5 seconds, by design: a request can take up to about
  5 seconds to show up. Read them about 5 seconds after the workload ends, or poll, before asserting on
  counts.
- **One operation on a shared path.** GraphQL and JSON-RPC calls share one path. Fault rules select one
  operation with `match.body_parameters` (for example `{"operationName": "Checkout"}`) or one recorded
  entry with `match.entry_index`. See [Select one operation](/guides/testing/network-faults#select-one-operation).
- **TLS handshake faults** are not available on cloud mocks, because TLS ends at the Mocklet edge; the
  local [`mocklet` CLI](/guides/testing/network-faults#local-cli) supports them
  (`mocklet mock serve HAR --tls --fault-rules-file FILE`, `mocklet replay HAR --fault-rules-file FILE -- COMMAND`). Through the
  cloud edge, a dropped connection reaches the client as `502` (`524` after about 100 seconds), so
  test resets, hangs and cut bodies locally too: a client that handles a `502` can still mishandle a
  real reset.
- **Result size.** Everything a tool returns goes into the model's context. `mocklet_get_mock_stats`
  therefore defaults to 20 grouped history entries here (the API: 100 ungrouped),
  `summary_only: true` returns no history at all, and `endpoints: "problems"` lists only endpoints with
  misses, faults or errors (`endpoints_filter` says how many were left out, so an unlisted endpoint is
  not necessarily one nobody called). `mocklet_download_template_har` returns a whole HAR:
  agents with the file at hand should use `mocklet_validate_har` on it for entry indexes instead.

## Remote server (recommended)

Server URL:

```text
https://mcp.mocklet.io/mcp
```

The first time a client connects, it opens a Mocklet sign-in page in your browser. Sign in as usual
(password or Google), check the client name and the address it returns to, and click **Allow**. The
client then works with your account: your personal mocks and templates and the
[workspaces](/concepts/workspaces) you belong to, with your role in each. The client stays signed in
until you click **Disconnect** under **Settings → Connected apps**, or until it goes unused for 30 days. See [Connected apps](/guides/teams/connected-apps).

Clients without a browser, such as a CI job, send a [service token](#service-token-for-ci-and-headless-agents)
instead.

### Claude

On claude.ai and in Claude Desktop:

1. Open [claude.ai/customize/connectors](https://claude.ai/customize/connectors), click **+ Add**,
   then **Add custom connector**.
2. Enter `https://mcp.mocklet.io/mcp` as the URL and click **Continue**.
3. Keep the name `Mocklet`, set **Sign-in method** to **OAuth** and click **Add**.
4. Click **Connect** on the connector, sign in to Mocklet and click **Allow**.

On Team and Enterprise plans an Owner or Primary Owner adds the connector under **Organization
settings → Connectors → Add → Custom → Web**, and each member clicks **Connect** to sign in with their
own Mocklet account. See Anthropic's
[custom connector guide](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp).

The connector is available in Claude on the web, Desktop and mobile. To give Claude a HAR file, paste
its contents into the chat; see [HAR files](#har-files-with-the-remote-server).

### ChatGPT

In ChatGPT on the web, add a custom MCP server (custom app):

1. Create a new custom MCP server named `Mocklet` with the server URL `https://mcp.mocklet.io/mcp`.
2. Choose OAuth as the authentication and confirm.
3. Add it to your account. ChatGPT opens the Mocklet sign-in page: sign in and click **Allow**.

Menu names change often; OpenAI's [developer mode guide](https://developers.openai.com/api/docs/guides/developer-mode)
has the current steps.

Workspace admins in ChatGPT Business and Enterprise can restrict custom MCP servers; ask yours if the
option is missing.

The video below shows Mocklet in ChatGPT from start to finish: connecting, listing mocks, creating a
mock from an attached HAR file, starting one from a template, generating an OpenAPI document, reading
hit and miss statistics, deleting mocks and disconnecting. It has no sound; waiting for answers is
sped up.

<DemoVideo
  src="/videos/mocklet-chatgpt-walkthrough.mp4"
  poster="/videos/mocklet-chatgpt-walkthrough.webp"
  label="Mocklet in ChatGPT: connecting the app, working with mocks and templates, disconnecting"
  download="Download the video (MP4, 3 min 40 s)"
/>

::: details What the video shows

1. **Connect.** On the Mocklet plugin page, click **Connect**. ChatGPT explains what it shares with the
   app and opens the Mocklet consent page, which lists the requested access (read and write) and your
   workspaces. Click **Allow**.
2. *Show my active Mocklet mocks.* ChatGPT lists the active mocks with their URLs, expiry and hits.
3. *Create a Mocklet mock from this HAR file and give me its URL*, with
   [coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har) attached. ChatGPT returns the new mock's URL, and
   `GET /products?page=1` on it returns the recorded product list.
4. *Start a mock of my Weather API template for 2 hours.* ChatGPT starts a mock from the template.
5. *Generate an OpenAPI spec for my Coffee Shop API template.* ChatGPT returns an OpenAPI 3.0 file.
6. *How many requests has my Coffee Shop API mock served, and did any of them miss?* ChatGPT shows hits
   and misses, including `GET /coupons`, which matched no recording.
7. Questions that need no Mocklet data (a pizza recipe, a mock exam about the French Revolution, REST
   versus GraphQL): ChatGPT answers without calling Mocklet.
8. *Delete the Mocklet mocks I created in this walkthrough.* ChatGPT deletes both mocks.
9. **Disconnect.** In ChatGPT settings, open the Mocklet plugin and click **Disconnect**.

:::

### Claude Code

```sh
claude mcp add --transport http mocklet https://mcp.mocklet.io/mcp
```

Then run `/mcp` in Claude Code, choose `mocklet` and sign in in the browser window it opens. Add
`--scope user` to the first command to use the server in every project, not only the current one.

### Codex

```sh
codex mcp add mocklet --url https://mcp.mocklet.io/mcp
codex mcp login mocklet
```

`codex mcp login` opens the sign-in page in your browser. The same server in `~/.codex/config.toml`:

```toml
[mcp_servers.mocklet]
url = "https://mcp.mocklet.io/mcp"
```

Options such as signing in on a machine without a browser are in the
[Codex MCP documentation](https://developers.openai.com/codex/mcp).

### Cursor

Add the server to `~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (one project):

```json
{
  "mcpServers": {
    "mocklet": {
      "url": "https://mcp.mocklet.io/mcp"
    }
  }
}
```

Cursor offers to sign in when it connects to the server. The configuration format may change between
versions; see [Cursor's MCP documentation](https://cursor.com/docs/context/mcp).

### VS Code

Run **MCP: Add Server** from the Command Palette, choose **HTTP**, enter
`https://mcp.mocklet.io/mcp` and the ID `mocklet`. Or add it to a configuration file: the current
format is `mcpServers` in `.mcp.json` in the workspace; older versions read `servers` from
`.vscode/mcp.json`.

::: code-group

```json [.mcp.json]
{
  "mcpServers": {
    "mocklet": {
      "type": "http",
      "url": "https://mcp.mocklet.io/mcp"
    }
  }
}
```

```json [.vscode/mcp.json (older)]
{
  "servers": {
    "mocklet": {
      "type": "http",
      "url": "https://mcp.mocklet.io/mcp"
    }
  }
}
```

:::

See [MCP servers in VS Code](https://code.visualstudio.com/docs/copilot/customization/mcp-servers) for
details.

VS Code asks you to sign in the first time an agent uses the server.

### Windsurf and Cline

Both take the URL in their MCP configuration file:

::: code-group

```json [Windsurf (mcp_config.json)]
{
  "mcpServers": {
    "mocklet": {
      "serverUrl": "https://mcp.mocklet.io/mcp"
    }
  }
}
```

```json [Cline (cline_mcp_settings.json)]
{
  "mcpServers": {
    "mocklet": {
      "type": "streamableHttp",
      "url": "https://mcp.mocklet.io/mcp"
    }
  }
}
```

:::

Key names differ between versions, so check the client's own MCP documentation if the server does not
appear. If your version of the client cannot sign in with OAuth, send a service token as shown below.

### Service token for CI and headless agents

An agent that runs without a person, such as a CI job, cannot open a sign-in page. Give it a
[service token](/guides/teams/service-tokens) (it starts with `mst_`) in the `Authorization` header
instead. The remote server accepts it in place of a sign-in, with the same rights as in the
[API](/reference/api/auth#service-tokens).

::: code-group

```sh [Claude Code]
claude mcp add --transport http mocklet https://mcp.mocklet.io/mcp \
  --header "Authorization: Bearer $MOCKLET_SERVICE_TOKEN"
```

```toml [Codex (config.toml)]
[mcp_servers.mocklet]
url = "https://mcp.mocklet.io/mcp"
bearer_token_env_var = "MOCKLET_SERVICE_TOKEN"
```

```json [Cursor]
{
  "mcpServers": {
    "mocklet": {
      "url": "https://mcp.mocklet.io/mcp",
      "headers": { "Authorization": "Bearer ${env:MOCKLET_SERVICE_TOKEN}" }
    }
  }
}
```

```json [VS Code]
{
  "inputs": [
    { "type": "promptString", "id": "mocklet-token", "description": "Mocklet service token", "password": true }
  ],
  "servers": {
    "mocklet": {
      "type": "http",
      "url": "https://mcp.mocklet.io/mcp",
      "headers": { "Authorization": "Bearer ${input:mocklet-token}" }
    }
  }
}
```

:::

The Claude Code command writes the token into its configuration in plain text; prefer the forms
that read it from an environment variable or a prompt. Codex reads the variable named in
`bearer_token_env_var` when it starts. In Claude on the web a custom connector can also send the
token: choose **API key** as the **Sign-in method**. Use a short [TTL](/concepts/glossary#ttl) and a
service user of its own for each agent, so you can revoke one without touching the others.

The token goes only in the header. A token in the URL query string is refused with `400`.

### HAR files with the remote server

The remote server cannot read files from your disk. Tools that take a HAR accept it in one of these
ways (details in the [MCP reference](/reference/mcp#har-sources)):

- **In the message.** The assistant passes the HAR text as `har_content`. Fine for small files and
  the only way in ChatGPT and Claude on the web.
- **Upload link.** Agents with a shell (Claude Code, Codex, Cursor) call
  `mocklet_create_upload_url`, run the `curl` command it returns to upload the file, and pass the
  returned `upload_id` to the next tool. The link works once, for 15 minutes.

A HAR sent to the remote server can be at most 5 MB. For bigger files use the
[CLI](/integrations/cli), the [web app](/get-started/web) or the local server, which accept up to
100 MB. Uploaded files are deleted within about a day.

### Check the connection

Ask the assistant: "Who am I in Mocklet?" It should call `mocklet_whoami` and tell you how it is
signed in, whether it can make changes, and which workspaces it can reach.

| Symptom | Cause |
| --- | --- |
| The client says it cannot connect or sign in | Check the URL: it is `https://mcp.mocklet.io/mcp`, with `/mcp` at the end. A proxy or firewall in your network may block it. |
| The sign-in page says the request expired | You took more than 10 minutes. Start the connection again from the client. |
| Write tools fail with `insufficient_scope` or "This connection is read-only" | The client asked only for read access (`mocklet:read`). Disconnect it under **Settings → Connected apps** and connect again; the client should then request `mocklet:write`, which the server's `403` asks for. If it does not, use a [service token](#service-token-for-ci-and-headless-agents). |
| Tools fail after you disconnected the app | Expected. Connect again to sign in. |
| `401` with a service token | The token is mistyped, expired or revoked. Create a new one. |
| `413` or a message about 5 MB | The HAR is larger than 5 MB. Trim it or use the CLI. |
| `429` | More than 20 requests per second. The client retries after the time in `Retry-After`. |

## Local server (stdio)

The local server runs on your machine. Your client starts it as a process and talks to it over
standard input and output. It needs two things:

- a [service token](/reference/api/auth#service-tokens), created in the web app under
  **Settings → Service users** or with `mocklet auth service-token issue`;
- the server itself: a native binary, or the Docker image `mocklet/mcp` (for example `mocklet/mcp:1.6.0`).

The server reads two environment variables:

| Variable | Value |
| --- | --- |
| `MOCKLET_SERVICE_TOKEN` | Your service token. Required. |
| `MOCKLET_API_URL` | Only for a [self-hosted](/self-hosting/) server, for example `https://mocklet.example.com`. Defaults to Mocklet Cloud. |

Tools read [HAR](/concepts/glossary#har) files from the machine where the server runs, so ask the assistant for absolute paths
there.

### Install the binary

#### Install script (Linux and macOS)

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

#### Manual download

Download the binary for your system from the
[releases page](https://gitlab.com/keystr0ke/mocklet-mcp/-/releases): `mocklet-mcp-linux-amd64`,
`mocklet-mcp-linux-arm64`, `mocklet-mcp-darwin-amd64`, `mocklet-mcp-darwin-arm64` or
`mocklet-mcp-windows-amd64.exe`. On Linux and macOS make it executable with `chmod +x`. Note its
absolute path: the client configurations below use it as `/absolute/path/to/mocklet-mcp`.

To build from source you need Go 1.26 or newer:

```sh
git clone https://gitlab.com/keystr0ke/mocklet-mcp.git
cd mocklet-mcp && go build -o mocklet-mcp .
```

#### Docker

The image `mocklet/mcp` runs on linux/amd64 and linux/arm64. Use `docker` as the command
in any client that takes a command and arguments:

```json
{
  "mcpServers": {
    "mocklet": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "-e", "MOCKLET_SERVICE_TOKEN", "mocklet/mcp"],
      "env": { "MOCKLET_SERVICE_TOKEN": "mst_..." }
    }
  }
}
```

`-i` keeps standard input open, which MCP needs. In a container the server sees only the container's
files: add a volume such as `"-v", "/home/me/har:/har:ro"` to `args` and give the assistant paths
under `/har`.

#### MCP Registry

The server is listed in the [MCP Registry](https://registry.modelcontextprotocol.io) as
`io.mocklet/mcp`. Clients that install from the registry can add it by that name.

### Connect your client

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

### Check the local server

Ask the assistant: "List my Mocklet workspaces." It should call `mocklet_list_workspaces` and answer
with your workspaces, or say you have none besides your personal scope.

| Symptom | Cause |
| --- | --- |
| The assistant has no Mocklet tools | The client did not start the server. Check the path, that the file is executable, and restart the client. |
| `Mocklet API error 401 …` | The token is missing, mistyped, expired or revoked. Create a new one. |
| `Could not read the HAR file: …` | The HAR path does not exist where the server runs (often a Docker container without a volume). |
| `Could not reach the Mocklet API: …` | The server cannot reach the API. Check the network and `MOCKLET_API_URL`. |

The server writes its own messages, such as `Warning: MOCKLET_SERVICE_TOKEN is not set`, to
standard error; most clients show it in their MCP logs.

## Remote or local?

| | Remote server (Mocklet Cloud) | Local server |
| --- | --- | --- |
| Install | Nothing | Binary or Docker image |
| Sign-in | Your Mocklet account (OAuth), or a service token | A service token |
| Claude and ChatGPT on the web | Yes | No |
| HAR files | In the message or by upload link, up to 5 MB | Any path on your disk, up to 100 MB |
| Works offline or inside a closed network | No | Needs only the Mocklet API |
| Updates | Always the latest version | Update the binary yourself |

Both offer the same tools on the same account, so mocks created through one are visible through the
other. The remote column describes Mocklet Cloud. A [self-hosted](/self-hosting/) Mocklet can run
its own remote server at `https://<your-domain>/mcp`. It is an optional component that the administrator turns on; it needs
Mocklet server 1.2.0 or later and the `mocklet/mcp` image 1.6.1 or later. See
[Remote MCP server](/self-hosting/mcp).
