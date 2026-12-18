---
title: "Changelog"
description: "Notable changes to Mocklet Cloud, the CLI, the extension and integrations."
type: reference
related: [/help/support]
---

# Changelog

Where each part of Mocklet publishes its releases, and the notable recent changes.

## Release pages

Mocklet Cloud and the web app are updated continuously and have no version numbers. Everything you
install has its own releases:

| Product | Releases | Install |
| --- | --- | --- |
| CLI | [GitLab releases](https://gitlab.com/keystr0ke/mocklet_cli/-/releases) | [CLI](/integrations/cli) |
| MCP server | [GitLab releases](https://gitlab.com/keystr0ke/mocklet-mcp/-/releases) | [MCP](/integrations/mcp) |
| Browser extension | [Firefox Add-ons version history](https://addons.mozilla.org/en-US/firefox/addon/mocklet/versions/) | [Install the extension](/guides/extension/install) |
| Playwright plugin | [npm](https://www.npmjs.com/package/mocklet-playwright?activeTab=versions) | [Playwright](/integrations/playwright) |
| pytest plugin | [PyPI](https://pypi.org/project/mocklet-pytest/#history) | [pytest](/integrations/pytest) |
| Insomnia plugin | [npm](https://www.npmjs.com/package/insomnia-plugin-mocklet?activeTab=versions) | [Insomnia](/integrations/insomnia) |
| Self-hosted deployment files | [GitLab releases](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases) | [Self-hosting](/self-hosting/) |

The Chrome Web Store publishes the same extension versions as Firefox Add-ons.

## December 2026

### CLI

- **0.7.0** (December 18): `mocklet mock extend` resets an active mock's [lifetime](/guides/testing/mock-lifetime).
  `mock create` and `template spawn` accept `--sequence-mode`. Local `mock serve` honors `X-Mocklet-Session`.
- **0.6.0** (December 16): `mocklet export` and `mocklet import` copy templates and their workspaces
  between Mocklet servers, for example from Mocklet Cloud to a self-hosted installation. See
  [Export and import templates](/guides/testing/export-import).
- **0.5.0** (December 14): `mocklet workspace show`, `rename`, `delete` and `leave`.
- **0.4.0** (December 14): `mocklet workspace invitation` commands to invite, resend, revoke, accept and
  decline.
- **0.3.0** (December 5): `mocklet mock serve --output json` reports when the local runtime is ready, so
  scripts and test plugins can wait for it.

### Browser extension

- **0.11.0**: **Continue in Mocklet** hands a recording to the web app, where you choose
  the endpoints and create a mock or a template. See
  [Capture traffic](/guides/extension/capture).
- **0.9.0**: [replay on a live site](/guides/extension/replay) works in Firefox.
- **0.8.0**: secret redaction is optional and off by default, so flows that depend on
  session cookies and tokens replay correctly. See [Secret redaction](/concepts/redaction).

### MCP server

- **1.5.0** (December 18): `mocklet_extend_mock` changes an active mock's lifetime.
  `mocklet_create_mock` and `mocklet_spawn_mock` accept `sequence_mode`. See [MCP tools](/reference/mcp).
- **1.3.0** (December 5): listed in the official MCP Registry as `io.mocklet/mcp`.

### Test plugins

- [Playwright](/integrations/playwright) **0.2.0** (December 18): `mockletSessionHeaders(testInfo)`
  gives each test and retry its own response sequence on a shared mock.
- [pytest](/integrations/pytest) **0.2.0** (December 18): the `mocklet_session` fixture supplies
  a session ID and headers for each test attempt.
- The [Playwright](/integrations/playwright) plugin (0.1.0, npm) and the [pytest](/integrations/pytest)
  plugin (0.1.0, PyPI) were published on December 5. Both run mocks through the Mocklet CLI.
- The [Insomnia](/integrations/insomnia) plugin 0.2.0 (npm, December 5) checks responses for drift
  with the Mocklet CLI.

### Self-hosting

- The deployment files for Docker Compose, Kubernetes and Nomad, and the guides, are published in
  [mocklet-self-hosted](https://gitlab.com/keystr0ke/mocklet-self-hosted). The server image is
  released as `mocklet/mocklet` (Docker Hub and `ghcr.io/mocklet/mocklet`), current version 1.0.1. See
  [Overview and license](/self-hosting/).
