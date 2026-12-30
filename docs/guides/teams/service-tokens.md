---
title: "Service users and tokens"
description: "Create a service user and a service token for CI and other automation in the web app or the CLI, store it safely, rotate it and revoke it."
type: guide
related: [/reference/api/auth, /integrations/ci, /integrations/mcp, /concepts/workspaces]
---

# Service users and tokens

A [CI job](/integrations/ci), the local [MCP server](/integrations/mcp) or a shared script should not use your own sign-in.
Give it a [service token](/concepts/glossary#service-token) instead:

- A **service user** is a named identity under your account, for example `ci` or `mcp-laptop`.
- A **service token** belongs to a service user and acts on behalf of your account. It can do what
  you can do with mocks and templates, in your personal scope and in the
  [workspaces](/concepts/workspaces) you belong to, with your role there.

You can give each pipeline or tool its own token, see when each one was last used, and revoke one
without touching the others. Token details are in [Authentication](/reference/api/auth#service-tokens).

## Create a token in the web app

1. Open [app.mocklet.io](https://app.mocklet.io) and go to **Settings → Service users**.
2. Under **Create Service User**, enter a **Name** (for example `ci`) and, if you like, a
   **Description**. Click **Create Service User**.

   ![The service users in Settings, with a service user named ci](/screenshots/teams/service-user.webp)

3. In the **Service Users** table, click **Manage tokens** next to the new user.
4. Under **Tokens for ci**, enter a **Token name** (for example `main-pipeline`) and a
   **TTL (seconds)**, the token's lifetime ([TTL](/concepts/glossary#ttl)). The default, `2592000`, is 30 days; the maximum is one year.
5. Click **Create Service Token**. The box **Token (shown once)** shows the token, which starts with
   `mst_`. Click **Copy token** and store it right away, for example as a masked CI variable. It is
   not shown again after you leave or refresh the page.

   ![The tokens of the ci service user, with one active token](/screenshots/teams/service-tokens.webp)

The table lists every token of the user with its prefix, status, expiry and the time it was last
used. The prefix identifies a token without revealing it.

## Create a token with the CLI

Managing service users and tokens needs your own sign-in, not a service token. Sign in first
(see [CLI](/integrations/cli#sign-in-and-store-the-token)):

```sh
mocklet auth login --google
```

Create the service user and note its ID:

```sh
mocklet auth service-user create --name ci --description "GitLab CI pipeline"
mocklet auth service-user list
```

Issue a token for it. `--show-token` is required: it confirms that you want the one-time value
printed. With `--token-only` the CLI prints just the token, so you can pipe it straight into a secret
store without it touching the disk or the screen. For example, into a GitHub Actions secret, run
from a clone of the repository (or add `-R owner/repo`):

```sh
mocklet auth service-token issue --service-user-id 101 --name main-pipeline \
  --expires-in-seconds 7776000 --show-token --token-only | gh secret set MOCKLET_TOKEN
```

`--expires-in-seconds` accepts 1 to 31536000 (one year).

## Use the token

Tools read the token from an environment variable, so it never appears in a command line:

| Tool | Variable |
| --- | --- |
| [CLI](/integrations/cli) and [Docker](/integrations/docker) | `MOCKLET_TOKEN` |
| Local [MCP server](/integrations/mcp#local-server-stdio) | `MOCKLET_SERVICE_TOKEN` |
| Remote [MCP server](/integrations/mcp#service-token-for-ci-and-headless-agents) | `Authorization: Bearer <token>` header |
| [Insomnia](/integrations/insomnia) | **Mocklet: settings** in the collection menu |
| curl and other HTTP clients | `Authorization: Bearer <token>` header |

For a pipeline, follow [CI/CD](/integrations/ci).

## Rotate and revoke

Tokens expire at the end of their TTL. Before that, create a new token for the same service user,
update the secret where it is used, then revoke the old one. A request with an expired or revoked
token gets `401 invalid_token`.

To revoke a token:

- **Web app:** **Settings → Service users → Manage tokens**, then **Revoke** next to the token. It
  takes effect at once, without a confirmation, and the token's status changes to **Revoked**.
- **CLI:**

  ```sh
  mocklet auth service-token list --service-user-id 101
  mocklet auth service-token revoke --service-user-id 101 --token-id 9001 --yes
  ```

Revoked and expired tokens stay in the list, so you can see what existed. Revoke a token at once if
it may have leaked, for example in a job log or a commit.

## Tokens for AI agents

An AI client where you sign in yourself, such as Claude, ChatGPT or Claude Code on your laptop,
does not need a service token: connect it to the remote MCP server with OAuth and manage it under
[Connected apps](/guides/teams/connected-apps). Use a service token for agents that run without
you:

- create a separate service user for agents, for example `ai-agents`, so their tokens are easy to
  find in the list;
- give each agent or machine its own token with a short TTL, for example 7 days (`604800`) for a
  one-off task and 30 days for a scheduled job;
- send it in the `Authorization` header from an environment variable or a secret store, never in
  the server URL or a prompt;
- a service token has full access to everything you can reach, so revoke it when the task is done.

## Good practice

- One service user per system (CI, MCP, scripts), and one token per pipeline or machine.
- Short TTLs for tokens on laptops, longer ones only for CI variables you can rotate.
- Store tokens only in secret stores and masked CI variables, never in a repository, a HAR file or
  a chat.
- Check **Last used**: a token nobody uses can be revoked.
