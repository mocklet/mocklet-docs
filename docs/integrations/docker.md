---
title: "Docker"
description: "Run the mocklet CLI from its Docker image: pass a token, mount HAR files, and serve a HAR locally on a published port."
type: integration
related: [/integrations/cli, /integrations/ci, /integrations/mcp]
---

# Docker

The CLI is published as the image `keystr0ke/mocklet-cli` for linux/amd64 and linux/arm64. Use it
when you do not want to install a binary, or to run a local mock next to other containers. Tags
follow the CLI releases (`0.19.0`) plus `latest`; pin a version in anything you rerun.

```sh
docker run --rm keystr0ke/mocklet-cli:0.19.0 version
```

The image runs `mocklet` as its entrypoint, so the arguments after the image name are CLI
arguments. For the commands themselves see the [CLI reference](/reference/cli/).

## Pass a token

The container has no keyring and keeps nothing between runs, so `mocklet auth login` is no use
there. Pass a [service token](/reference/api/auth#service-tokens) in `MOCKLET_TOKEN`:

```sh
read -rs MOCKLET_TOKEN && export MOCKLET_TOKEN   # paste the token; it is not echoed or saved in history
docker run --rm -e MOCKLET_TOKEN keystr0ke/mocklet-cli:0.19.0 mock list
```

`-e MOCKLET_TOKEN` without a value copies the variable from your shell, so the token does not appear
in the command line. Without a token, commands that call the API stop with:

```text
No token resolved; run `mocklet auth login` or `mocklet auth token set --stdin`
```

## Work with files

Mount the folder that holds your [HAR](/concepts/glossary#har) files and make it the working
directory:

```sh
docker run --rm -e MOCKLET_TOKEN -v "$PWD":/work -w /work \
  keystr0ke/mocklet-cli:0.19.0 mock validate coffee-shop.har
```

```text
HAR validation passed for profile "default" (source=file, entries=7, accepted=7, endpoints=5, warnings=0)
```

The CLI runs as user `65532`, not root, with the home directory `/home/mocklet` (`HOME`) and a
writable `/tmp`. Reading files works as long as they are world-readable. The default working
directory `/` is not writable, so a command that writes a file, such as `template export har -o` or
`record`, needs an output path in a folder that user can write to: a mounted folder or `/tmp`. Add
`--user "$(id -u):$(id -g)"` to write into a mounted folder as yourself. `/home/mocklet` belongs to user
`65532`, so with `--user` also set `-e HOME=/tmp` for commands that keep files there, such as `record`
and `replay`.

## Record and replay in a container

`mocklet record` and `mocklet replay` work in the image from CLI v0.14.0. Give `record` an output path
with `-o`. This records a client that calls `http://localhost:8080` instead of the real API (a
[reverse proxy](/guides/cli/record#reverse-proxy)) into `api.har` in the current folder:

```sh
docker run --rm -p 8080:8080 -v "$PWD":/work --user "$(id -u):$(id -g)" -e HOME=/tmp \
  keystr0ke/mocklet-cli:0.19.0 record -o /work/api.har \
  --upstream https://api.example.com --listen 0.0.0.0:8080 --allow-remote
```

`--listen 0.0.0.0:8080` with `--allow-remote` lets the published port reach the recorder. Ctrl+C stops
the recording and writes the HAR.

HTTPS recording and replay use a local CA, created on first use in
`/home/mocklet/.config/mocklet/ca` (mode `0700`). A container started with `--rm` loses it, and every
run creates a new one. The reverse proxy above does not need it, since its client speaks plain HTTP.
To keep the CA and give its certificate to another container, mount a named
volume at `/home/mocklet` and export the certificate from it:

```sh
docker volume create mocklet-home
docker run --rm -v mocklet-home:/home/mocklet keystr0ke/mocklet-cli:0.19.0 record ca export > mocklet-ca.pem
```

Then run the CLI with `-v mocklet-home:/home/mocklet` every time, without `--user` (the volume belongs
to user `65532`); write its output to `/tmp` or to a mounted folder that user can write to. Mount
`mocklet-ca.pem` read-only into the container whose client must trust the recorder, for example
`-v "$PWD/mocklet-ca.pem":/etc/mocklet-ca.pem:ro` with `NODE_EXTRA_CA_CERTS=/etc/mocklet-ca.pem` for a
Node.js client. The CA key never leaves the volume. See
[Trust the recorder's certificate](/guides/cli/record#trust-the-ca).

### Record a program that ignores proxy variables {#transparent}

[`--transparent`](/guides/cli/record#record-a-program-that-ignores-proxy-variables-linux) (`record` and
`replay`) works inside a container when `mocklet` runs in the same container as the program. Install the
`mocklet` binary in the program's image, since the Mocklet image holds nothing else. The container needs:

- root, or `sudo` for a user that is not root;
- `iptables` (`apk add iptables` on Alpine);
- the `NET_ADMIN` capability;
- a writable cgroup file system, an option of Docker 28 and later.

```sh
docker run --rm --cap-add NET_ADMIN --security-opt writable-cgroups=true \
  -v "$PWD":/work -w /work my-app-with-mocklet \
  mocklet replay e2e.har --transparent -- ./my-app
```

This was tested with `node:22-alpine` on Docker Desktop. When something is missing, `mocklet` (v0.16.0 or
later) says what to add.

The names of the hosts must still resolve. Give a host without an address one outside loopback with
`--add-host api.example.com:192.0.2.1`. For a process that already runs (`--pid`), start Node.js with
`NODE_EXTRA_CA_CERTS` set to the exported certificate.

## Serve a HAR locally

`mock serve` runs the Mocklet [runtime](/concepts/glossary#runtime) inside the container, with no
account and no network access. Listen on all interfaces and publish the port:

```sh
docker run --rm -p 8080:8080 -v "$PWD":/work -w /work \
  keystr0ke/mocklet-cli:0.19.0 mock serve coffee-shop.har --listen 0.0.0.0:8080
```

In a second terminal:

```sh
curl -s http://localhost:8080/products/1
```

```json
{"id": 1, "name": "Espresso cup", "price": 12.5, "in_stock": true}
```

In Docker Compose, other services reach it by service name:

```yaml
services:
  api-mock:
    image: keystr0ke/mocklet-cli:0.19.0
    command: ["mock", "serve", "/har/coffee-shop.har", "--listen", "0.0.0.0:8080"]
    volumes:
      - ./har:/har:ro
  web:
    build: .
    environment:
      API_URL: http://api-mock:8080
```

## Not a CI job image

The image contains only the `mocklet` binary and CA certificates: no shell, no `curl`, no `jq`.
CI systems that run job scripts inside the image (GitLab CI `image:`, GitHub Actions `container:`)
need a shell, so install the binary in your usual job image instead. See [CI/CD](/integrations/ci).

## MCP server image

The [MCP server](/integrations/mcp) has its own image, `mocklet/mcp`,
configured with `MOCKLET_SERVICE_TOKEN`. You do not need it for the remote server at
`https://mcp.mocklet.io/mcp`.
