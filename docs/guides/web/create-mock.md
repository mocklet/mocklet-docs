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

Open **Upload HAR** and drop the file on the page, or choose **Browse**.

Next to the buttons you see **Secrets: kept** or **Secrets: redacted**. With **kept**, the mock stores
the recording as it is, tokens and cookies included. To replace secrets with `[REDACTED]`, turn on
**Settings → Privacy → Redact secrets before upload** before you upload; see [Secret redaction](/concepts/redaction).

## 3. Choose endpoints

Mocklet checks the file and lists every recorded request on **Choose endpoints to mock**. Each row shows
the method, the path, how many entries were recorded for it and whether it is **Valid**.

![Choose endpoints to mock, with the Match tab of GET /products open](/screenshots/web/endpoint-match.webp)

Everything is selected by default. Clear the box of a row to leave that request out of the mock. The
buttons **Create Mock (7)** and **Save as Template (7)** show how many entries are selected.

This page also filters requests by URL and resource type, includes or leaves out whole hosts, makes the
mock ignore fields that change on every call, and tests a request before you create anything. All of
that is in [Choose endpoints and hosts](/guides/web/endpoints).

## 4. Create the mock

Choose **Create Mock (N)**. The dialog asks for:

| Option | Choices | Default |
| --- | --- | --- |
| **Lifetime** | 1 hour, 1 day, 7 days, 30 days | 1 day |
| **HTTPS mock URL** | on, off | on |
| **Rewrite URLs to Mock Host** | on, off | off |
| **Emulate HAR Latency** | on, off | on |
| **Network faults** | [fault rules](/guides/testing/network-faults#web-app): errors, dropped connections, slow answers | none |
| **Cross-Domain Mode** | on, off; shown only when the HAR has requests to more than one host | off |
| **Main Domain** | one of the recorded hosts, when cross-domain mode is on | suggested |

The options other than **Lifetime** are under **More options**.

![The Create Mock dialog with More options expanded](/screenshots/web/create-mock-options.webp)

- **Lifetime.** The mock stops answering after this time. Need another length, or more time later?
  See [Mock lifetime](/guides/testing/mock-lifetime).
- **HTTPS mock URL** decides whether the URL you get starts with `https://` or `http://`. The mock
  answers over HTTPS either way; see [Latency, SSL and failures](/guides/web/latency-failures#https).
- **Rewrite URLs to Mock Host** replaces links to the recorded hosts in response headers and text
  bodies with the mock's URL, so a client that follows a redirect or a `next` page link keeps talking
  to the mock. See [Rewriting links](/concepts/cross-domain#rewriting-links).
- **Emulate HAR Latency** makes each response take about as long as it did when it was recorded.
- **Cross-Domain Mode** creates one mock per recorded host, linked together. **Main Domain** is the
  host whose mock URL you get. See [Cross-domain mocks](/concepts/cross-domain).

Choose **Create Mock**. The dialog shows the URL, for example
`Mock created: https://tleaadclevztfj22.mocklet.io`. With cross-domain mode, it also shows how many
dependent mocks were created for the other hosts.

## 5. Call and share the mock

The mock serves the recorded paths under its own host:

```sh
curl https://tleaadclevztfj22.mocklet.io/products/1
```

Anyone with the URL can call the mock; it needs no token. Share it with your team or put it in a CI
variable. Members of the workspace also see the mock in **My Mocks**.

## Manage mocks in My Mocks

**My Mocks** lists the mocks of the selected workspace with their creation time, URL, remaining lifetime
and request count. Click a URL to copy it. The actions are:

| Action | What it does |
| --- | --- |
| **Open** | Opens the mock URL in a new tab |
| **Stats** | Hits, misses and recent requests; see [Stats and unmatched requests](/guides/web/stats) |
| **Restart** | Starts every [response sequence](/concepts/sequences) from the first response again |
| **Faults** | Sets [network faults](/guides/testing/network-faults#web-app) and shows which of them fired |
| **Delete** | Deletes the mock at once; its URL then answers `410 mock_gone` |

::: warning No confirmation
**Delete** acts immediately and cannot be undone.
:::

An expired mock stays in the list with the tag **Expired**.

## Keep the recording for later

To create more mocks from the same recording later, choose **Save as Template (N)** instead of, or as
well as, **Create Mock (N)**. See [Manage templates](/guides/web/templates).
