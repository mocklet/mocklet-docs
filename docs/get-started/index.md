---
title: "What is Mocklet"
description: "What Mocklet is, who it is for and which entry point to start with."
type: tutorial
related: [/get-started/web, /concepts/how-it-works, /integrations/]
---

# What is Mocklet

Mocklet turns recorded HTTP traffic into a working fake of the API that served it. Record what a real
API answered once, as a [HAR](/concepts/glossary#har) file. Mocklet then serves the same answers to the
same requests, at a URL of its own, for as long as you need it.

## What you can do with it

- **Build a frontend before the backend is ready, or while it is down.** Point the app at a
  [mock](/concepts/mocks) instead of a shared staging server.
- **Run tests against stable data.** A mock answers the same way every time, so tests do not fail
  because staging data changed. Each test can get its own
  [response sequence](/concepts/sequences) with a session header.
- **Reproduce a bug.** Record the session that shows the bug and hand the mock to whoever fixes it.
- **Notice when an API changes.** Compare live responses with the recording and fail CI on
  [drift](/concepts/drift).
- **Share fake APIs with a team.** Keep recordings as [templates](/concepts/templates) in a
  [workspace](/concepts/workspaces), and spawn a fresh mock from them whenever you need one.

## What it is not

Mocklet replays what was recorded. It does not run your backend's logic: `POST /orders` with the
recorded body returns the recorded order, and the same call with a different body is a different
request. Requests that do not [match](/concepts/matching) a recorded one get a `404`. If you
need a fake that computes answers, Mocklet is not the right tool.

## Pick a starting point

| You have | Start with | Time |
| --- | --- | --- |
| A HAR file, or nothing yet | [Quick start: web app](/get-started/web), with an example file | 5 minutes |
| A web app you can open in a browser | [Quick start: browser extension](/get-started/extension) | 5 minutes |
| A terminal or a CI pipeline | [Quick start: CLI](/get-started/cli) | 5 minutes |
| An AI assistant (Claude, ChatGPT, a coding agent) | [Quick start: AI assistants (MCP)](/get-started/mcp) | 2 minutes |

Not sure? Start with the web app: it needs nothing installed.

## Where it runs

Mocklet Cloud hosts the [Management API](/reference/api/) at `api.mocklet.io`, the web app at
[app.mocklet.io](https://app.mocklet.io/) and every mock at `https://<mock-id>.mocklet.io`. You can
also run mocks inside your own network with a [hybrid runner](/self-hosting/hybrid-runner), or run all
of Mocklet on your own servers: see [Self-hosting](/self-hosting/).

## Learn more

- [How Mocklet works](/concepts/how-it-works): the parts and the path of a request.
- [Integrations](/integrations/): Playwright, pytest, Insomnia, CI and more.
- [FAQ](/help/faq) and [Troubleshooting](/help/troubleshooting).
