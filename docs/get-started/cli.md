---
title: "Quick start: CLI"
description: "Install the mocklet CLI, sign in and create a mock from a HAR file in your terminal."
type: tutorial
prerequisites: [/get-started/recording-har]
related: [/reference/cli/, /integrations/ci]
---

# Quick start: CLI

The `mocklet` command line tool manages mocks, templates, workspaces and service tokens from your
terminal, scripts and CI jobs. In this
tutorial you install it, sign in, create a [mock](/concepts/mocks) from a [HAR](/concepts/glossary#har) file, call it and delete it.

## 1. Install

The CLI is a single binary for Linux, macOS and Windows, on amd64 and arm64. Download the archive for
your system from the [releases page](https://gitlab.com/keystr0ke/mocklet_cli/-/releases), or:

::: code-group

```sh [Linux]
VERSION=0.19.0
curl -fsSLO "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${VERSION}/downloads/mocklet_${VERSION}_linux_amd64.tar.gz"
tar -xzf "mocklet_${VERSION}_linux_amd64.tar.gz" mocklet
sudo mv mocklet /usr/local/bin/
```

```sh [macOS]
VERSION=0.19.0
curl -fsSLO "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${VERSION}/downloads/mocklet_${VERSION}_darwin_arm64.tar.gz"
tar -xzf "mocklet_${VERSION}_darwin_arm64.tar.gz" mocklet
sudo mv mocklet /usr/local/bin/
```

```sh [Docker]
docker run --rm keystr0ke/mocklet-cli:0.19.0 version
```

:::

Replace `amd64` or `arm64` to match your machine, and `VERSION` with the latest release. Check the
install:

```sh
mocklet version
```

```text
mocklet v0.19.0
```

## 2. Sign in

::: code-group

```sh [Email]
mocklet auth login --email you@example.com --password-stdin
```

```sh [Google]
mocklet auth login --google
```

:::

With `--password-stdin` the CLI reads the password from standard input, so it does not end up in your
shell history: type it and press <kbd>Ctrl</kbd>+<kbd>D</kbd>, or pipe it from your password manager. `--google` opens a browser window and works only in an interactive terminal.

```text
logged in as you@example.com (user_id=42) for profile "default" via password, expires_at=1797639393
```

The CLI keeps the sign-in token in your system keyring (the operating system's password store). In CI, set `MOCKLET_TOKEN` to a
[service token](/guides/teams/service-tokens) instead of signing in.

## 3. Create a mock

Download the example recording [coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har), or use your own HAR file:

```sh
curl -fsSLO https://docs.mocklet.io/examples/coffee-shop.har
mocklet mock create coffee-shop.har --ttl-seconds 3600
```

```text
mock created for profile "default" (source=file): mock_id=fwauuh6nokpi33vb base_url=https://fwauuh6nokpi33vb.mocklet.io expires_at=2026-12-18T01:16:40Z
```

- `--ttl-seconds` sets the lifetime: one hour here. Without it the mock lives for a day.
- The URL is `https://` by default. Pass `--ssl-enabled=false` for `http://`.

Save the `base_url` from the output for the next steps:

```sh
MOCK=https://fwauuh6nokpi33vb.mocklet.io   # your base_url
```

In scripts, add `--output json` and read the URL with [jq](https://jqlang.org/):
`mocklet mock create coffee-shop.har --output json | jq -r .base_url`.

## 4. Call it

```sh
curl "$MOCK/products/1"
```

```json
{"id": 1, "name": "Espresso cup", "price": 12.5, "in_stock": true}
```

A request that was not recorded gets a `404`:

```sh
curl "$MOCK/products/7"
```

```json
{"code":"endpoint_not_found","message":"No matching endpoint found"}
```

## 5. Look at it

```sh
mocklet mock list
mocklet mock stats fwauuh6nokpi33vb
```

```text
MOCK_ID           STATUS  REQUESTS_TOTAL  BASE_URL
fwauuh6nokpi33vb  active  2               https://fwauuh6nokpi33vb.mocklet.io

mock stats for profile "default" (mock_id=fwauuh6nokpi33vb): endpoints=5 history=2 unmatched=1
METHOD  PATH              HITS  MISSES  AVG_LATENCY_MS
GET     /products/1       1     0       50.5
GET     /products         0     0       -
GET     /orders/ord_1001  0     0       -
GET     /products/3       0     0       -
POST    /orders           0     0       -
```

Stats are updated a few seconds after the requests.

## 6. Delete it

```sh
mocklet mock delete fwauuh6nokpi33vb --yes
```

The mock stops answering at once. Mocks you forget about expire on their own when their lifetime ends.

## Without an account

`mocklet mock serve` answers from a HAR file on your machine, without Mocklet Cloud:

```sh
mocklet mock serve coffee-shop.har --listen 127.0.0.1:8080
curl http://127.0.0.1:8080/orders/ord_1001
```

It is handy for a quick look at a recording or for tests that must not use the network.

## Next steps

- Every command and flag: [CLI reference](/reference/cli/).
- Run mocks in pipelines: [CI integration](/integrations/ci).
- Keep recordings as [templates](/concepts/templates) and spawn mocks from them with
  `mocklet template spawn`.
