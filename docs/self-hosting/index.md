---
title: "Overview and license"
description: "Run Mocklet on your own infrastructure: requirements, license and install options."
type: guide
related: [/self-hosting/sizing, /self-hosting/compose, /self-hosting/kubernetes, /self-hosting/support-policy]
---

# Overview and license

Self-hosted Mocklet is the same server that runs Mocklet Cloud, packaged as one container image. It
runs the web UI, the API, sign-in and the mock runtime in one process, on infrastructure you control.
Mocks, recordings and request logs stay inside your network.

## Choose how to run Mocklet

| You want | Use |
| --- | --- |
| Everything inside your network, no Mocklet Cloud account | Self-hosted Mocklet |
| Recording and editing in Mocklet Cloud, but calls to mocks answered inside your network | The [hybrid runner](/self-hosting/hybrid-runner) |
| No servers to run | [Mocklet Cloud](https://mocklet.io) |

The hybrid runner is the same image in a mode that needs no database. It serves the mocks of one cloud
workspace and sends nothing about the requests it answers back to the cloud.

AI clients such as Claude, ChatGPT and Claude Code can connect to a self-hosted Mocklet through the
optional [remote MCP server](/self-hosting/mcp) (1.2.0 or later), which is off by default.

## Requirements

- **A hostname and its wildcard.** Each mock gets its own subdomain, so you need DNS records for, say,
  `mocklet.example.com` and `*.mocklet.example.com`, and a TLS certificate that covers both. See
  [DNS and wildcard TLS](/self-hosting/dns-and-tls).
- **MySQL 8.4** for the application database.
- **Storage for HAR files:** a local volume for one replica. Two or more replicas need S3-compatible
  storage or, on Kubernetes, a `ReadWriteMany` volume. See
  [HAR storage](/self-hosting/storage).
- **Redis 7+** only when you run two or more replicas.

A single replica with 1 vCPU and 1 GiB of RAM, next to MySQL with 1–2 GiB, is a starting point for a
small team. [Sizing and performance](/self-hosting/sizing) covers when and how to scale out.

## Install options

| Platform | Guide | Includes |
| --- | --- | --- |
| A single VM | [Docker Compose](/self-hosting/compose) | Mocklet, MySQL and an optional Caddy proxy that gets wildcard certificates |
| Kubernetes | [Helm chart](/self-hosting/kubernetes) | Mocklet; notes for [EKS, GKE and AKS](/self-hosting/kubernetes-providers) |
| Nomad | [Nomad jobs](/self-hosting/nomad) | Mocklet, plus example MySQL and Traefik jobs for evaluation |

Behind an existing nginx, Traefik or Caddy proxy, see [Reverse proxy](/self-hosting/reverse-proxy).
After installing, set up [sign-in](/self-hosting/sign-in) and [email](/self-hosting/email), then point
the [CLI and other clients](/self-hosting/compose#connect-clients) at your server. To bring templates over
from Mocklet Cloud, see [Move templates from Mocklet Cloud](/self-hosting/migrate-from-cloud).

The image is published as `mocklet/mocklet` on Docker Hub, mirrored to `ghcr.io/mocklet/mocklet`,
and signed with cosign. Releases are listed on the
[mocklet-self-hosted releases page](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases). See [Security hardening](/self-hosting/security) to verify it.

## License

Two licenses apply:

- **The deployment files and guides** in
  [mocklet-self-hosted](https://gitlab.com/keystr0ke/mocklet-self-hosted) (Helm chart, Compose and Nomad
  files, examples) are under the Apache License 2.0. You may change and redistribute them.
- **The server image** (`mocklet/mocklet`, including the web UI) is closed source and free to use under
  the [Mocklet Self-Hosted License](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/blob/master/EULA.md),
  which takes effect with the first release.

In short, the Self-Hosted License lets you:

- run any number of copies for your organization's internal purposes, including development, testing
  and CI of your own and your clients' software;
- build derived images that add files or settings, such as a corporate CA certificate;
- run a separate installation for each client, if you are a consultant or integrator, and charge for
  that work.

It does not let you sell or sublicense the image, offer it as a public or multi-customer service, or
distribute modified images outside your organization. The license text is what applies; this summary
is not a substitute for it. For questions about licensing, write to
[contact@mocklet.io](mailto:contact@mocklet.io).

The CLI, the MCP server and the other integrations have their own open-source licenses in their
repositories.

## Telemetry

Telemetry is off by default. The update check is on by default: once a day it sends the
version and install method, with no installation ID. [Telemetry](/self-hosting/telemetry) lists what is sent and how to turn both off.

## Updates and support

Releases are tagged `vX.Y.Z`, and the image tag drops the `v` (`mocklet/mocklet:1.3.0`). The latest
minor version gets bug and security fixes; the previous one gets security fixes for three months. See
the [Support policy](/self-hosting/support-policy).

Ask questions and report bugs in
[mocklet-self-hosted issues](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/issues). Report
vulnerabilities privately, as described in [Security](/help/security#report-a-vulnerability).
