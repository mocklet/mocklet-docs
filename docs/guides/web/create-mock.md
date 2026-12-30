---
title: "Create a mock from a HAR"
description: "Upload a HAR file in the web app, choose what the mock serves, set its lifetime and options, and share the URL."
type: guide
prerequisites: [/get-started/recording-har]
related: [/guides/web/endpoints, /guides/web/latency-failures, /concepts/mocks]
---

# Create a mock from a HAR

This guide covers every step and option of creating a [mock](/concepts/mocks) in the web app. For a
five-minute first run, follow the [web quick start](/get-started/web) instead.

You need a [HAR file](/concepts/glossary#har). [Recording a good HAR](/get-started/recording-har)
explains how to get one. The examples use
[coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har).

## 1. Pick the workspace

The switcher at the top of [app.mocklet.io](https://app.mocklet.io/) shows where new mocks go:
**Personal**, or a [team workspace](/concepts/workspaces). Choose it before you upload; the mock is
created in the workspace selected at that moment.

## 2. Upload the HAR

On the **Mocks** page, choose **Create new mock**. A wizard with three steps opens. Drop the file on the page, or choose
**Choose file**.

Mocklet checks the file at once and shows how many entries are ready and how many have problems; **Details** lists the
warnings. Then choose **Continue**.

You also see **Secrets: kept** or **Secrets: redacted**. With **kept**, the mock stores
the recording as it is, tokens and cookies included. To replace secrets with `[REDACTED]`, turn on
**Settings → Privacy → Redact secrets before upload** before you upload; see [Secret redaction](/concepts/redaction).

## 3. Choose endpoints

**Choose endpoints** lists every recorded request. Each row shows
the method, the path, how many entries were recorded for it and whether it is **Valid**.

![The step Choose endpoints, with the Match tab of GET /products open](/screenshots/web/endpoint-match.webp)

Everything is selected by default. Clear the box of a row to leave that request out of the mock. The
button **Continue with 7 entries** shows how many are selected.

This step also filters requests by URL and resource type, includes or leaves out whole hosts, makes the
mock ignore fields that change on every call, and tests a request before you create anything. All of
that is in [Choose endpoints and hosts](/guides/web/endpoints).

## 4. Create the mock

Choose **Continue with N entries**. The last step, **Create the mock**, asks for:

| Option | Choices | Default |
| --- | --- | --- |
| **Lifetime** | 1 hour, 1 day, 7 days, 30 days | 1 day |
| **Emulate recorded latency** | on, off | on |
| **Fault rules** | [fault rules](/guides/testing/network-faults#web-app): errors, dropped connections, slow answers | none |
| **Rewrite URLs** | on, off | off |
| **Cross-domain mode** | on, off; shown only when the HAR has requests to more than one host | off |
| **Main domain** | one of the recorded hosts, when cross-domain mode is on | suggested |
| **HTTPS** | on, off | on |
| **Also save as a template** | on, off | off |

![The step Create the mock with its options](/screenshots/web/create-mock-options.webp)

- **Lifetime.** The mock stops answering after this time. Need another length, or more time later?
  See [Mock lifetime](/guides/testing/mock-lifetime).
- **HTTPS** decides whether the URL you get starts with `https://` or `http://`. The mock
  answers over HTTPS either way; see [Latency, SSL and failures](/guides/web/latency-failures#https).
- **Rewrite URLs** replaces links to the recorded hosts in response headers and text
  bodies with the mock's URL, so a client that follows a redirect or a `next` page link keeps talking
  to the mock. See [Rewriting links](/concepts/cross-domain#rewriting-links).
- **Emulate recorded latency** makes each response take about as long as it did when it was recorded.
- **Cross-domain mode** creates one mock per recorded host, linked together. **Main domain** is the
  host whose mock URL you get. See [Cross-domain mocks](/concepts/cross-domain).
- **Also save as a template** keeps the recording under the name you enter, so that you can start more mocks from it. See
  [Manage templates](/guides/web/templates).

Choose **Create mock**. The page of the new mock opens, with its URL at the top, for example
`https://tleaadclevztfj22.mocklet.io`. With cross-domain mode, the message **Mock created** also says how many
dependent mocks were created for the other hosts.

## 5. Call and share the mock

The mock serves the recorded paths under its own host:

```sh
curl https://tleaadclevztfj22.mocklet.io/products/1
```

Anyone with the URL can call the mock; it needs no token. Share it with your team or put it in a CI
variable. Members of the workspace also see the mock on their **Mocks** page.

## Manage mocks {#manage-mocks}

**Mocks** lists the mocks of the selected workspace with their URL, remaining lifetime and number of requests. Show the
**Active** or the **Expired** ones, search by URL or template name, in a workspace show only the mocks you created, or sort by age or expiry.

Choose a mock to open its page. It has two tabs:

- **Stats**: hits, misses and recent requests; see [Stats and unmatched requests](/guides/web/stats).
- **Settings**: the lifetime, the recorded latency, [fault rules](/guides/testing/network-faults#web-app), and
  **Delete mock…**.

**Restart** at the top starts every [response sequence](/concepts/sequences) from the first response again, and
**Extend** [gives the mock more time](/guides/testing/mock-lifetime#extend-a-running-mock).

The **⋮** menu of a row in the list has the same actions, and **Open**, which opens the mock's URL in a new tab.

::: warning Deleting cannot be undone
Mocklet asks before it deletes a mock. After that its URL answers `410 mock_gone`, and its stats are removed.
:::

## Keep the recording for later

To create more mocks from the same recording later, turn on **Also save as a template** in the last step, or choose
**Save a template only** to create no mock now. See [Manage templates](/guides/web/templates).
