---
title: "CLI"
description: "Install, verify, configure and upgrade the mocklet CLI on Linux, macOS and Windows, with shell completion and token storage."
type: integration
related: [/get-started/cli, /guides/cli/record, /reference/cli/, /reference/cli/output, /integrations/docker, /integrations/ci]
---

# CLI

`mocklet` is a single binary that manages mocks, templates, workspaces and service tokens, serves a
[HAR](/concepts/glossary#har) file locally, and checks live responses for [drift](/concepts/drift).
This page covers installation and setup. For a first run see the
[CLI quick start](/get-started/cli); for every command and flag see the [CLI reference](/reference/cli/).

## Install

::: code-group

```sh [Linux and macOS]
curl -fsSL https://gitlab.com/keystr0ke/mocklet_cli/-/raw/master/install.sh | sh
```

```powershell [Windows]
$Version = "0.25.0"
$Asset = "mocklet_${Version}_windows_amd64.zip"   # or windows_arm64
Invoke-WebRequest "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v$Version/downloads/$Asset" -OutFile $Asset
Expand-Archive $Asset -DestinationPath "$env:LOCALAPPDATA\mocklet" -Force
# Add %LOCALAPPDATA%\mocklet to your PATH, then open a new terminal.
```

```sh [Docker]
docker run --rm keystr0ke/mocklet-cli:0.25.0 version
```

:::

The script downloads the latest release for your system, checks its SHA-256 and puts `mocklet` into
`~/.local/bin`. If your shell does not find `mocklet` after that, the script prints the line to add to your
shell profile. If another copy comes first on your `PATH`, it prints where that copy is.
Two environment variables change what it does:

| Variable | Default | Meaning |
| --- | --- | --- |
| `MOCKLET_INSTALL_DIR` | `~/.local/bin` | Folder for the binary |
| `MOCKLET_INSTALL_VERSION` | the latest release | Release to install, for example `0.25.0` |

```sh
curl -fsSL https://gitlab.com/keystr0ke/mocklet_cli/-/raw/master/install.sh \
  | MOCKLET_INSTALL_DIR="$HOME/bin" MOCKLET_INSTALL_VERSION=0.25.0 sh
```

Check the install:

```sh
mocklet version
```

```text
mocklet v0.25.0
```

Using Docker? See [Docker](/integrations/docker) for mounting files and passing a token.

### Download by hand

Builds for Linux and macOS (`tar.gz`) and Windows (`zip`), each on amd64 and arm64, are attached to every
release on the [releases page](https://gitlab.com/keystr0ke/mocklet_cli/-/releases). Each release also has
a `checksums.txt` with the SHA-256 of every archive, and an SBOM (`.sbom.json`) for each archive. Check the
archive before you unpack it:

```sh
VERSION=0.25.0
PLATFORM=linux_amd64   # or linux_arm64, darwin_amd64, darwin_arm64
RELEASE="https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${VERSION}/downloads"
curl -fsSLO "${RELEASE}/mocklet_${VERSION}_${PLATFORM}.tar.gz"
curl -fsSLO "${RELEASE}/checksums.txt"
sha256sum --ignore-missing -c checksums.txt
```

```text
mocklet_0.25.0_linux_amd64.tar.gz: OK
```

On macOS use `shasum -a 256 --ignore-missing -c checksums.txt`. Then install the binary:

```sh
tar -xzf "mocklet_${VERSION}_${PLATFORM}.tar.gz" mocklet
sudo install mocklet /usr/local/bin/
```

## Sign in and store the token

Most commands call the [Management API](/concepts/glossary#management-api) and need a token. The
CLI looks for one in this order:

1. the `--token` flag;
2. the `MOCKLET_TOKEN` environment variable;
3. the token saved by `mocklet auth login`;
4. the `MOCKLET_SERVICE_TOKEN` environment variable (CLI v0.13.0 or later).

`mocklet auth login` saves the token in the system keyring (macOS Keychain, Windows Credential
Manager, Secret Service on Linux). Where no keyring is available, it falls back to a file readable
only by you (mode `0600`) in the configuration folder.

On a laptop, sign in once:

```sh
mocklet auth login --google
```

In CI and containers, use a [service token](/reference/api/auth#service-tokens) in `MOCKLET_TOKEN`
instead, so nothing is written to disk. See [CI/CD](/integrations/ci).

`MOCKLET_SERVICE_TOKEN` is the variable the local [MCP server](/integrations/mcp#local-server-stdio)
reads, so one [service token](/guides/teams/service-tokens) serves an AI agent and the scripts it
writes: mocks the agent creates through MCP can be driven by `mocklet` commands in a test script, with
no separate login. It has the lowest precedence, so a personal login still wins on a laptop.
`mocklet auth whoami` reports `token_kind: service` and the token's prefix for a service token.

Commands that work without a token: `mocklet mock serve` (a local runtime) and
`mocklet drift check --baseline <file>` (a local HAR baseline).

## Control a mock's lifetime and responses

To keep an active mock for 30 days from now, use `mocklet mock extend abc123 --ttl 30d`
or `mocklet mock extend abc123 --ttl-seconds 2592000`. This replaces the
[remaining lifetime](/guides/testing/mock-lifetime), so a shorter value can bring expiry forward.

On `mocklet mock create` and `mocklet template spawn`, use `--sequence-mode cycle` to start
again after the last response or `--sequence-mode stick_last` to keep returning it.
`mocklet mock serve` matches requests like a cloud mock (body included) and takes the same
`--matching-rules-file`, `--sequence-mode` and `--latency-emulation` (CLI v0.13.0 or later), so a HAR
that works in the cloud works offline in CI. JSON-RPC responses get the live request `id`.

For [parallel tests](/guides/testing/parallel-sessions), `mocklet mock serve` gives each
valid `X-Mocklet-Session` value its own position in the sequence. Invalid IDs and new IDs
beyond 1,000 active sessions use the shared counter.

## Configuration folder

The CLI keeps [profiles](/reference/cli/#profiles) and, without a keyring, tokens in a folder:

| System | Default folder |
| --- | --- |
| Linux | `~/.config/mocklet` (or `$XDG_CONFIG_HOME/mocklet`) |
| macOS | `~/Library/Application Support/mocklet` |
| Windows | `%AppData%\mocklet` |

Set `MOCKLET_CONFIG_DIR` to use another folder, for example a temporary one in tests.

## Shell completion

`mocklet completion` prints a completion script for bash, zsh, fish or PowerShell:

::: code-group

```sh [bash]
mocklet completion bash | sudo tee /etc/bash_completion.d/mocklet > /dev/null
```

```sh [zsh]
mocklet completion zsh > "${fpath[1]}/_mocklet"
```

```sh [fish]
mocklet completion fish > ~/.config/fish/completions/mocklet.fish
```

```powershell [PowerShell]
mocklet completion powershell | Out-String | Invoke-Expression
```

:::

Open a new shell to load it.

## Self-hosted servers

By default the CLI talks to Mocklet Cloud at `https://api.mocklet.io`. For a
[self-hosted](/self-hosting/) installation, keep its URLs in a profile:

```sh
mocklet --profile selfhost --api-base-url https://mocklet.example.com \
  --auth-base-url https://mocklet.example.com auth login --google
mocklet --profile selfhost mock list
```

## Upgrade

```sh
mocklet upgrade           # replace this binary with the latest release
mocklet upgrade --check   # only look for a newer release
```

The command checks the SHA-256 of the download before it replaces the binary. The configuration folder and
the saved token are kept. Release notes are on the
[releases page](https://gitlab.com/keystr0ke/mocklet_cli/-/releases).

- **Binary in a folder owned by root**, such as `/usr/local/bin`: run `sudo mocklet upgrade`. On Windows, only
  a protected folder such as `C:\Program Files` needs a terminal opened as administrator.
- **A given release**, including an older one: `mocklet upgrade --version 0.24.0`. Releases before 0.25.0 have
  no `upgrade` command, so [install](#install) again to come back from one.
- **CLI 0.24.0 or older**: install the new release once, into the folder of the old binary. Otherwise the
  old one may stay first on your `PATH`. `command -v mocklet` prints where it is; for `/usr/local/bin`:

  ```sh
  curl -fsSL https://gitlab.com/keystr0ke/mocklet_cli/-/raw/master/install.sh \
    | sudo MOCKLET_INSTALL_DIR=/usr/local/bin sh
  ```

- **Docker**: use a newer image tag instead.
- **`HTTP 429`**: GitLab limits anonymous downloads per IP address, which you may share in an office or in
  CI. Try again in an hour.

## Next steps

- Record the traffic of any program into a HAR: [Record traffic from any app](/guides/cli/record).
- Every command and flag: [CLI reference](/reference/cli/).
- Output formats and exit codes for scripts: [Output and exit codes](/reference/cli/output).
- Run the CLI in a pipeline: [CI/CD](/integrations/ci).
