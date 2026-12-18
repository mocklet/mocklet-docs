---
title: "Replay on a live site"
description: "Play a recorded template back on a live site with the extension: the page gets recorded answers, unrecorded writes are blocked, and you switch scenarios without changing the site's code."
type: guide
prerequisites: [/guides/extension/save-template]
related: [/guides/extension/environments, /reference/replay-protocol, /concepts/cross-domain]
---

# Replay on a live site

Replay answers a real page's requests from a [template](/concepts/templates), right in your browser.
A template played back this way is called a *scenario*.
The site keeps its own code and its own server: you do not change any API URL. Use it to show a
scenario that is hard to reach on a shared test environment, such as a declined card, an empty cart
or a slow backend, or to test the frontend while the backend is down.

![The replay panel on a demo shop, with a scenario running](/screenshots/extension/replay-active.webp)

## How it works

While a scenario runs on a tab:

- A read (`GET`, `HEAD`) that matches the recording gets the recorded answer. One that does not match
  goes to the real backend and is counted as **passed through**.
- A write (`POST`, `PUT`, `PATCH`, `DELETE`) that matches gets the recorded answer. A write with no
  recording is **blocked**: it never reaches the real backend.
- Recorded answers come from a mock that the extension creates when you start and deletes when you
  stop. Each recorded host gets its own mock, as in [cross-domain mode](/concepts/cross-domain).

Only the tab you started on is affected. Other tabs, and other people, keep using the real backend.

## Before you start

- [Install](/guides/extension/install) the extension and sign in.
- [Save the flow as a template](/guides/extension/save-template). Every template of your personal
  account and of your workspaces is a scenario.
- Record each scenario in one environment, such as `stage-1`. You can replay it on another one; see
  [Environment profiles](/guides/extension/environments).

## Start a scenario

1. Open the site in a tab.
2. Choose the Mocklet button in the toolbar, then **Replay on this tab**. The first time, the browser
   asks for access to the site and to `*.mocklet.io`.
3. The **Mocklet Replay** panel appears at the top of the page. Open the list and pick a scenario.
   Each row shows the template name, its workspace, the number of recorded requests and the revision.

   ![The scenario list of the replay panel](/screenshots/extension/replay-select.webp)

4. Choose ▶ (**Start mock**). The extension creates the mock and reloads the page.

The status line then reads, for example:

```text
Mock active · mk_8d21f0 · generation 1 · matched 23 · passed through 4 · blocked 0
```

The panel comes back after every page load until you close it with ×. <kbd>Esc</kbd> closes the
scenario list, then the panel. The toolbar button shows **ON** while a scenario runs.

## Reset, switch, stop

| Action | What happens |
| --- | --- |
| **Reset** | Starts the scenario from the beginning: every [sequence](/concepts/sequences) returns to its first answer, and the page reloads |
| Pick another scenario | A new mock is created for it, the old one is deleted, and the page reloads. If the switch fails, the running scenario keeps going |
| ■ (**Stop mock**) | Deletes the mock. Requests go to the real backend again |

## Blocked writes

When a write has no recording, the panel shows it, for example
`POST /orders — blocked, never reached the backend`, with the reason:

| Reason in the panel | What to do |
| --- | --- |
| Request body differs from the recording | Add the fields that change, such as a timestamp, to the template's [ignore rules](/guides/web/endpoints#make-the-mock-ignore-volatile-fields) |
| Query parameters differ from the recording | Ignore the parameters that change |
| Nothing was recorded for this method on this path | Record the request |
| Nothing was recorded for this path | Record the request, or ignore it if the page can do without |
| The `Authorization` header is present in one of the requests and missing in the other | Record while signed in the same way as when you replay |

Ignore rules are edited in the [template editor](/guides/web/templates#edit-entries) and take effect
on the next start.

## Clean start

Some flows only work from a fresh browser: a sign-up, a first-run tour, a cart kept in local storage.
A template can ask for a clean start. Before it starts, resets or switches, the panel then warns:

> This scenario starts with a clean browser: you will be signed out of this test environment in
> every tab of this site.

**Start** clears cookies, local storage, IndexedDB and service workers of the scenario's hosts.
Clean start is off by default. Turn it on for a template with the
[Management API](/reference/api/):

```sh
curl -X PATCH "https://api.mocklet.io/api/v1/templates/<template-id>" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"replay": {"clean_start": true}}'
```

`$MOCKLET_TOKEN` is a [service token](/guides/teams/service-tokens) or your session token.

## Chrome and Firefox

| | Chrome, Edge and other Chromium browsers | Firefox |
| --- | --- | --- |
| How requests are caught | The browser's debugger. Chrome shows a bar saying the extension is debugging the tab | The page's `fetch` and `XMLHttpRequest` |
| Answered from the recording | Every request of the page | Requests made with `fetch` and `XMLHttpRequest` |
| Not answered | — | Navigations, images, scripts and requests from workers: reads go to the real backend, writes are blocked |
| Site access | Optional | Required, because the scenario reloads the page |

In Chrome, choosing **Cancel** on the debugging bar stops the interception. The panel then says that
requests go to the real backend while the mock still exists: choose **Reconnect** or ■. The toolbar
button shows **!** in that state.

## Privacy

The query, `Authorization` header and JSON body of each matched request are
[redacted](/concepts/redaction) in the browser before they are sent to the mock. When the template
kept its secrets, the query and body are sent as they are so they can match the recorded values.
`Authorization` is always redacted: only whether it is present matters.

## When something goes wrong

| The panel says | What to do |
| --- | --- |
| Sign in to Mocklet in the extension popup first. | Sign in, then start again |
| The mock expired or was deleted. Requests go to the real backend. Stop, then start again. | Choose ■, then ▶ |
| Could not load scenarios. | Check your connection and that you are signed in to the right account |

How the extension and the runtime talk is described in
[Browser replay protocol](/reference/replay-protocol).
