---
title: "Overview"
description: "Every way to use Mocklet outside the web app, what each one needs, and which one fits your workflow."
type: integration
related: [/integrations/cli, /integrations/mcp, /integrations/playwright, /integrations/insomnia, /integrations/rapidapi]
---

# Integrations

The [web app](https://app.mocklet.io) and the [browser extension](/get-started/extension) cover
recording and managing [mocks](/concepts/mocks) by hand. The integrations below bring Mocklet into
terminals, pipelines, test suites and AI assistants.

## Pick one

| You want to | Use | Needs an account |
| --- | --- | --- |
| Create and manage mocks and templates from a terminal or script | [CLI](/integrations/cli) | Yes, except `mock serve` and local drift checks |
| Run the CLI without installing it, or a local mock next to other containers | [Docker](/integrations/docker) | Same as the CLI |
| Give each pipeline its own mock, or fail a build when an API changes | [CI/CD](/integrations/ci) | Yes, a service token |
| Let an AI assistant create and debug mocks | [MCP server](/integrations/mcp) | Yes: sign in from the assistant, or a service token |
| Replay a recording in Playwright tests and catch drift | [Playwright](/integrations/playwright) | No |
| Replay a recording in pytest tests and catch drift | [pytest](/integrations/pytest) | No |
| See drift while you send requests in Insomnia | [Insomnia](/integrations/insomnia) | Only for template baselines |
| Use the API through a RapidAPI subscription | [RapidAPI](/integrations/rapidapi) | A RapidAPI account instead |

## How they fit together

Most integrations are built on the [CLI](/integrations/cli):

- The Playwright and pytest plugins run `mocklet mock serve` and `mocklet drift check` locally, and
  the Insomnia plugin runs `mocklet drift check`, so a [drift](/concepts/drift) report reads the same in a test, in
  Insomnia and in a pipeline.
- The [MCP server](/integrations/mcp) and the RapidAPI listing call the
  [Management API](/reference/api/) directly.

Anything that calls the API directly needs a token (RapidAPI uses your RapidAPI key instead). Use your own sign-in on your machine
(`mocklet auth login`, or signing in from the AI assistant for the remote MCP server) and a
[service token](/reference/api/auth#service-tokens) for anything that runs unattended: CI jobs, the
local MCP server, shared scripts. See
[Service users and tokens](/guides/teams/service-tokens).

## Self-hosted servers

The CLI, the MCP server and the Insomnia plugin work with a [self-hosted](/self-hosting/) Mocklet:
set its URL in a CLI profile (`--api-base-url`), in `MOCKLET_API_URL`, or in the plugin settings. A
self-hosted installation (1.2.0 or later) can also run the
[remote MCP server](/self-hosting/mcp) at `https://<your-domain>/mcp`. The Playwright and pytest plugins need no server at all.

## Source code

Every integration is open source on GitLab:
[mocklet_cli](https://gitlab.com/keystr0ke/mocklet_cli),
[mocklet-mcp](https://gitlab.com/keystr0ke/mocklet-mcp),
[mocklet-playwright](https://gitlab.com/keystr0ke/mocklet-playwright),
[mocklet-pytest](https://gitlab.com/keystr0ke/mocklet-pytest) and
[mocklet-insomnia](https://gitlab.com/keystr0ke/mocklet-insomnia). Report bugs in the repository's
issue tracker.
